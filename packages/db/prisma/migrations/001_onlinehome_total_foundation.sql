-- ============================================================================
-- OnlineHome Total — Additive Zero-Downtime Foundation Migration (001)
-- Safe to run repeatedly (100% idempotent, zero destructive operations).
-- Target: Supabase PostgreSQL (edprxvdtxhpeoxztcmon), public schema.
-- ============================================================================

-- 1. SHARED ENTITIES ---------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.user_capabilities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  capability TEXT NOT NULL,
  granted_by UUID NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_user_capabilities_user_cap UNIQUE (user_id, capability)
);

CREATE INDEX IF NOT EXISTS idx_user_capabilities_user_id ON public.user_capabilities(user_id);
CREATE INDEX IF NOT EXISTS idx_user_capabilities_capability ON public.user_capabilities(capability);

CREATE TABLE IF NOT EXISTS public.auth_handoff_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  token_hash TEXT UNIQUE NOT NULL,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  source_origin TEXT NOT NULL,
  target_origin TEXT NOT NULL,
  next_path TEXT NOT NULL DEFAULT '/',
  expires_at TIMESTAMPTZ NOT NULL,
  consumed_at TIMESTAMPTZ NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_auth_handoff_tokens_expires_at ON public.auth_handoff_tokens(expires_at);
CREATE INDEX IF NOT EXISTS idx_auth_handoff_tokens_user_id ON public.auth_handoff_tokens(user_id);

CREATE TABLE IF NOT EXISTS public.locations (
  id SERIAL PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  name_en TEXT NOT NULL,
  name_ne TEXT NOT NULL,
  district_en TEXT NOT NULL,
  district_ne TEXT NOT NULL,
  province_en TEXT NOT NULL,
  province_ne TEXT NOT NULL,
  latitude DOUBLE PRECISION NULL,
  longitude DOUBLE PRECISION NULL,
  is_kathmandu_valley BOOLEAN NOT NULL DEFAULT false,
  is_popular BOOLEAN NOT NULL DEFAULT false,
  sort_order INT NOT NULL DEFAULT 100,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_locations_popular_sort ON public.locations(is_popular DESC, sort_order ASC);
CREATE INDEX IF NOT EXISTS idx_locations_valley ON public.locations(is_kathmandu_valley);

CREATE TABLE IF NOT EXISTS public.payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  idempotency_key TEXT UNIQUE NOT NULL,
  user_id UUID NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  vertical TEXT NOT NULL,
  purpose TEXT NOT NULL,
  reference_type TEXT NOT NULL,
  reference_id TEXT NOT NULL,
  provider TEXT NOT NULL,
  amount_npr INT NOT NULL,
  currency TEXT NOT NULL DEFAULT 'NPR',
  status TEXT NOT NULL DEFAULT 'INITIATED',
  provider_txn_uuid TEXT UNIQUE NULL,
  provider_ref_id TEXT NULL,
  receipt_url TEXT NULL,
  sender_identifier TEXT NULL,
  gateway_payload JSONB NULL,
  verified_by_user_id UUID NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  admin_note TEXT NULL,
  verified_at TIMESTAMPTZ NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_payments_user_created ON public.payments(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_payments_vertical_status ON public.payments(vertical, status);
CREATE INDEX IF NOT EXISTS idx_payments_reference ON public.payments(reference_type, reference_id);

CREATE TABLE IF NOT EXISTS public.device_push_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  app_id TEXT NOT NULL,
  platform TEXT NOT NULL,
  token TEXT UNIQUE NOT NULL,
  locale TEXT NOT NULL DEFAULT 'en',
  is_active BOOLEAN NOT NULL DEFAULT true,
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_device_push_tokens_user_active ON public.device_push_tokens(user_id, is_active);

CREATE TABLE IF NOT EXISTS public.audit_logs (
  id BIGSERIAL PRIMARY KEY,
  actor_user_id UUID NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  metadata JSONB NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_entity ON public.audit_logs(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON public.audit_logs(created_at DESC);

-- 2. HOME MAINTENANCE VERTICAL (MANAGED OFFICE-DISPATCH MODEL) ---------------

CREATE TABLE IF NOT EXISTS public.service_categories (
  id SERIAL PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  name_en TEXT NOT NULL,
  name_ne TEXT NOT NULL,
  description_en TEXT NULL,
  description_ne TEXT NULL,
  icon_name TEXT NOT NULL DEFAULT 'wrench',
  inspection_fee_npr INT NOT NULL DEFAULT 500,
  estimated_min_npr INT NULL,
  estimated_max_npr INT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  sort_order INT NOT NULL DEFAULT 100,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.service_providers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID UNIQUE NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  full_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT NULL,
  avatar_url TEXT NULL,
  base_location_id INT NULL REFERENCES public.locations(id) ON DELETE SET NULL,
  bio_en TEXT NULL,
  bio_ne TEXT NULL,
  experience_years INT NOT NULL DEFAULT 0,
  is_verified BOOLEAN NOT NULL DEFAULT true,
  is_active BOOLEAN NOT NULL DEFAULT true,
  avg_rating NUMERIC(3,2) NOT NULL DEFAULT 0,
  completed_jobs_count INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_service_providers_active ON public.service_providers(is_active, is_verified);

CREATE TABLE IF NOT EXISTS public.service_provider_categories (
  provider_id UUID NOT NULL REFERENCES public.service_providers(id) ON DELETE CASCADE,
  category_id INT NOT NULL REFERENCES public.service_categories(id) ON DELETE CASCADE,
  PRIMARY KEY (provider_id, category_id)
);

CREATE TABLE IF NOT EXISTS public.service_bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_code TEXT UNIQUE NOT NULL,
  customer_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  category_id INT NOT NULL REFERENCES public.service_categories(id) ON DELETE RESTRICT,
  location_id INT NULL REFERENCES public.locations(id) ON DELETE SET NULL,
  address_en TEXT NOT NULL,
  address_ne TEXT NULL,
  landmark TEXT NULL,
  latitude DOUBLE PRECISION NULL,
  longitude DOUBLE PRECISION NULL,
  contact_name TEXT NOT NULL,
  contact_phone TEXT NOT NULL,
  issue_title_en TEXT NOT NULL,
  issue_title_ne TEXT NULL,
  issue_description_en TEXT NOT NULL,
  issue_description_ne TEXT NULL,
  issue_photos JSONB NOT NULL DEFAULT '[]'::jsonb,
  preferred_date DATE NOT NULL,
  preferred_slot TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'REQUESTED',
  assigned_provider_id UUID NULL REFERENCES public.service_providers(id) ON DELETE SET NULL,
  assigned_by_admin_id UUID NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  assigned_at TIMESTAMPTZ NULL,
  inspection_fee_npr INT NOT NULL DEFAULT 500,
  payment_preference TEXT NOT NULL DEFAULT 'PAY_NOW',
  inspection_fee_paid BOOLEAN NOT NULL DEFAULT false,
  final_quote_npr INT NULL,
  final_paid BOOLEAN NOT NULL DEFAULT false,
  admin_notes TEXT NULL,
  cancellation_reason TEXT NULL,
  completed_at TIMESTAMPTZ NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_service_bookings_customer ON public.service_bookings(customer_user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_service_bookings_status_date ON public.service_bookings(status, preferred_date);
CREATE INDEX IF NOT EXISTS idx_service_bookings_provider ON public.service_bookings(assigned_provider_id, status);

CREATE TABLE IF NOT EXISTS public.service_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID UNIQUE NOT NULL REFERENCES public.service_bookings(id) ON DELETE CASCADE,
  customer_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  provider_id UUID NOT NULL REFERENCES public.service_providers(id) ON DELETE CASCADE,
  rating SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment_en TEXT NULL,
  comment_ne TEXT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_service_reviews_provider ON public.service_reviews(provider_id, created_at DESC);

-- 3. ADDITIVE BILINGUAL & LOCATION COLUMNS ON EXISTING LIVE TABLES -----------

ALTER TABLE public.listing
  ADD COLUMN IF NOT EXISTS post_title_ne TEXT NULL,
  ADD COLUMN IF NOT EXISTS description_ne TEXT NULL,
  ADD COLUMN IF NOT EXISTS address_ne TEXT NULL,
  ADD COLUMN IF NOT EXISTS location_id INT NULL REFERENCES public.locations(id) ON DELETE SET NULL;

ALTER TABLE public.pending_listings
  ADD COLUMN IF NOT EXISTS post_title_ne TEXT NULL,
  ADD COLUMN IF NOT EXISTS description_ne TEXT NULL,
  ADD COLUMN IF NOT EXISTS address_ne TEXT NULL,
  ADD COLUMN IF NOT EXISTS location_id INT NULL REFERENCES public.locations(id) ON DELETE SET NULL;

ALTER TABLE public.water_types
  ADD COLUMN IF NOT EXISTS name_ne TEXT NULL;

ALTER TABLE public.jobs
  ADD COLUMN IF NOT EXISTS title_ne TEXT NULL,
  ADD COLUMN IF NOT EXISTS description_ne TEXT NULL,
  ADD COLUMN IF NOT EXISTS location_ne TEXT NULL,
  ADD COLUMN IF NOT EXISTS location_id INT NULL REFERENCES public.locations(id) ON DELETE SET NULL;

ALTER TABLE public.roomsewa_vacancies
  ADD COLUMN IF NOT EXISTS title_ne TEXT NULL,
  ADD COLUMN IF NOT EXISTS description_ne TEXT NULL;

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS preferred_locale TEXT NOT NULL DEFAULT 'en';

CREATE INDEX IF NOT EXISTS idx_listing_location_id ON public.listing(location_id);
CREATE INDEX IF NOT EXISTS idx_jobs_location_id ON public.jobs(location_id);
