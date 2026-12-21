-- 004_mistri_sewa_uber_dispatch.sql
-- Additive, idempotent migration for Mistri Sewa ("Uber of Home Repairs across Nepal"):
-- 1. Real-time Mistri online/offline status, foreground GPS, radius, and Admin approval gate
-- 2. Uber-style booking urgency (EMERGENCY / NOW / SCHEDULED), ~150m public broadcast pin,
--    3-min Kalanki fallback alert, and live Mistri tracking pings
-- 3. InDrive/Uber Mistri offers table (`service_booking_offers`) with strict RLS

-- 1. Extend public.service_providers
ALTER TABLE public.service_providers
  ADD COLUMN IF NOT EXISTS is_online BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS current_lat DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS current_lng DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS location_updated_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS service_radius_km INTEGER NOT NULL DEFAULT 15,
  ADD COLUMN IF NOT EXISTS city TEXT,
  ADD COLUMN IF NOT EXISTS service_area TEXT,
  ADD COLUMN IF NOT EXISTS approval_status TEXT NOT NULL DEFAULT 'PENDING';

CREATE INDEX IF NOT EXISTS idx_service_providers_online_approved
  ON public.service_providers (approval_status, is_online, is_active);

-- 2. Extend public.service_bookings
ALTER TABLE public.service_bookings
  ADD COLUMN IF NOT EXISTS urgency TEXT NOT NULL DEFAULT 'NOW',
  ADD COLUMN IF NOT EXISTS broadcast_radius_km INTEGER NOT NULL DEFAULT 15,
  ADD COLUMN IF NOT EXISTS public_latitude DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS public_longitude DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS kalanki_fallback_alerted_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS accepted_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS en_route_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS arrived_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS started_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS provider_live_lat DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS provider_live_lng DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS provider_live_updated_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS provider_eta_minutes INTEGER;

CREATE INDEX IF NOT EXISTS idx_service_bookings_open_dispatch
  ON public.service_bookings (status, urgency, created_at DESC);

-- 3. Create public.service_booking_offers (Mistri quotes & ETA bids for live jobs)
CREATE TABLE IF NOT EXISTS public.service_booking_offers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL REFERENCES public.service_bookings(id) ON DELETE CASCADE,
  provider_id UUID NOT NULL REFERENCES public.service_providers(id) ON DELETE CASCADE,
  estimated_visit_npr INTEGER,
  estimated_total_npr INTEGER,
  inspect_on_site BOOLEAN NOT NULL DEFAULT true,
  eta_minutes INTEGER NOT NULL DEFAULT 30,
  distance_km DOUBLE PRECISION,
  message TEXT,
  status TEXT NOT NULL DEFAULT 'PENDING',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_service_booking_offers_booking_provider UNIQUE (booking_id, provider_id)
);

CREATE INDEX IF NOT EXISTS idx_service_booking_offers_booking
  ON public.service_booking_offers (booking_id, status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_service_booking_offers_provider
  ON public.service_booking_offers (provider_id, status, created_at DESC);

-- Strict RLS on offers table: server-only access via /api/v1/* (zero anon/authenticated PostgREST leak)
ALTER TABLE public.service_booking_offers ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.service_booking_offers FROM anon, authenticated;
