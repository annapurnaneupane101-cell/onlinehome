-- 003_location_privacy_and_approvals.sql
-- Idempotent, additive schema for:
-- 1) RLS-locked private exact coordinates for homes (listing) and businesses (jobs / employers)
-- 2) Public 120m-190m distorted coordinates on jobs & employers (listing.coordinates holds distorted public coords)
-- 3) Admin per-user exact-location approval flags on public.profiles (Kalanki Office verification)

-- 1. Private exact coordinates store (RLS-locked: ZERO anon/authenticated public read policies; server-side Prisma only)
CREATE TABLE IF NOT EXISTS public.private_exact_locations (
  id BIGSERIAL PRIMARY KEY,
  entity_type VARCHAR(32) NOT NULL,
  entity_id VARCHAR(64) NOT NULL,
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL,
  exact_address TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_private_exact_locations_entity UNIQUE (entity_type, entity_id)
);

CREATE INDEX IF NOT EXISTS idx_private_exact_locations_type_id
  ON public.private_exact_locations (entity_type, entity_id);

ALTER TABLE public.private_exact_locations ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.private_exact_locations FROM anon;
REVOKE ALL ON TABLE public.private_exact_locations FROM authenticated;

-- 2. Admin exact-location approval fields on public.profiles
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS exact_location_approved BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS exact_location_approved_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS exact_location_expires_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS exact_location_approved_by TEXT,
  ADD COLUMN IF NOT EXISTS exact_location_note TEXT;

CREATE INDEX IF NOT EXISTS idx_profiles_exact_location_approved
  ON public.profiles (exact_location_approved)
  WHERE exact_location_approved = TRUE;

-- 3. Public distorted business coordinates on public.jobs and public.employers
ALTER TABLE public.jobs
  ADD COLUMN IF NOT EXISTS public_latitude DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS public_longitude DOUBLE PRECISION;

ALTER TABLE public.employers
  ADD COLUMN IF NOT EXISTS public_latitude DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS public_longitude DOUBLE PRECISION;
