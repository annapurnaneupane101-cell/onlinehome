-- ============================================================================
-- 002_roomsewa_post_property.sql
-- Strictly additive & idempotent schema upgrades for Quick Post Property:
--   1. Lookup tables: public.property_types & public.property_facilities
--   2. Additive columns on public.listing & public.pending_listings:
--      unit_count, facilities, is_approx_location, guest_claim_token, owner_user_id
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.property_types (
  id SERIAL PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name_en TEXT NOT NULL,
  name_ne TEXT NOT NULL,
  short_hint_en TEXT,
  short_hint_ne TEXT,
  action_scope TEXT NOT NULL DEFAULT 'both',
  icon_name TEXT NOT NULL DEFAULT 'home',
  has_units BOOLEAN NOT NULL DEFAULT true,
  sort_order INTEGER NOT NULL DEFAULT 100,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.property_facilities (
  id SERIAL PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name_en TEXT NOT NULL,
  name_ne TEXT NOT NULL,
  icon_name TEXT NOT NULL DEFAULT 'checkmark-circle',
  sort_order INTEGER NOT NULL DEFAULT 100,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Additive columns on public.listing
ALTER TABLE public.listing
  ADD COLUMN IF NOT EXISTS unit_count INTEGER NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS facilities TEXT[] NOT NULL DEFAULT '{}'::TEXT[],
  ADD COLUMN IF NOT EXISTS is_approx_location BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS guest_claim_token TEXT,
  ADD COLUMN IF NOT EXISTS owner_user_id UUID;

-- Additive columns on public.pending_listings
ALTER TABLE public.pending_listings
  ADD COLUMN IF NOT EXISTS unit_count INTEGER NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS facilities TEXT[] NOT NULL DEFAULT '{}'::TEXT[],
  ADD COLUMN IF NOT EXISTS is_approx_location BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS guest_claim_token TEXT,
  ADD COLUMN IF NOT EXISTS owner_user_id UUID;

CREATE INDEX IF NOT EXISTS idx_pending_listings_owner_user_id
  ON public.pending_listings (owner_user_id);

CREATE INDEX IF NOT EXISTS idx_listing_owner_user_id
  ON public.listing (owner_user_id);

-- Seed bilingual property_types (Room, BK, BHK, Apartment, House, Flat, Hostel, Office Space, Land, Shutter)
INSERT INTO public.property_types
  (slug, name_en, name_ne, short_hint_en, short_hint_ne, action_scope, icon_name, has_units, sort_order)
VALUES
  ('room',         'Room',         'कोठा (Room)',           'Single / Multi Room',       'सिंगल / बहु कोठा',           'rent', 'bed',         true,  1),
  ('bk',           'BK',           'बिके (BK)',             'Bedroom + Kitchen',         'बेडरुम + किचन',              'rent', 'restaurant',  true,  2),
  ('bhk',          'BHK',          'बिएचके (BHK)',          'Bedroom + Hall + Kitchen',  'बेडरुम + हल + किचन',         'both', 'grid',        true,  3),
  ('apartment',    'Apartment',    'अपार्टमेन्ट',            'Residential Apartment',     'आवासीय अपार्टमेन्ट',          'both', 'business',    true,  4),
  ('house',        'House',        'घर (House)',            'Full Independent House',    'सम्पूणर् घर / बंगला',         'both', 'home',        true,  5),
  ('flat',         'Flat',         'फ्ल्याट (Flat)',         'Full Floor / Flat',         'पूरा तल्ला फ्ल्याट',          'both', 'layers',      true,  6),
  ('hostel',       'Hostel',       'होस्टेल (Hostel)',      'Hostel Bed / Room',         'होस्टेल बेड / कोठा',         'rent', 'people',      true,  7),
  ('office-space', 'Office Space', 'अफिस स्पेस',            'Office / Commercial Floor', 'अफिस / व्यावसायिक स्थान',     'both', 'briefcase',   true,  8),
  ('land',         'Land',         'जग्गा / घडेरी',         'Plot / Ghaderi',            'आवासीय / व्यावसायिक जग्गा',   'sell', 'map',         false, 9),
  ('shutter',      'Shutter / Shop', 'सटर / पसल',           'Commercial Shutter',        'व्यावसायिक सटर / पसल',        'both', 'storefront',  true,  10)
ON CONFLICT (slug) DO UPDATE SET
  name_en = EXCLUDED.name_en,
  name_ne = EXCLUDED.name_ne,
  short_hint_en = EXCLUDED.short_hint_en,
  short_hint_ne = EXCLUDED.short_hint_ne,
  action_scope = EXCLUDED.action_scope,
  icon_name = EXCLUDED.icon_name,
  has_units = EXCLUDED.has_units,
  sort_order = EXCLUDED.sort_order;

-- Seed bilingual property_facilities (matching all 10 quick-select facilities)
INSERT INTO public.property_facilities
  (slug, name_en, name_ne, icon_name, sort_order)
VALUES
  ('wifi',              'Wifi',              'वाइफाइ',            'wifi',           1),
  ('attached-bathroom', 'Attached Bathroom', 'अट्याच बाथरुम',     'water',          2),
  ('common-bathroom',   'Common Bathroom',   'साझा बाथरुम',       'rainy',          3),
  ('water-24h',         '24 Hrs Water',      '२४ घण्टा पानी',     'water-outline',  4),
  ('bike-parking',      'Bike Parking',      'बाइक पार्किङ',      'bicycle',        5),
  ('car-parking',       'Car Parking',       'कार पार्किङ',       'car',            6),
  ('bus-stop',          'Bus Stop',          'बस स्टप नजिक',      'bus',            7),
  ('furnished',         'Furnished',         'फर्निस्ड',          'bed',            8),
  ('modular-kitchen',   'Modular Kitchen',   'मोड्युलर किचन',     'restaurant',     9),
  ('pets-allowed',      'Pets Allowed',      'घरपालुवा अनुमति',   'paw',            10)
ON CONFLICT (slug) DO UPDATE SET
  name_en = EXCLUDED.name_en,
  name_ne = EXCLUDED.name_ne,
  icon_name = EXCLUDED.icon_name,
  sort_order = EXCLUDED.sort_order;

-- Public read access for lookup tables via Supabase PostgREST
ALTER TABLE public.property_types ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.property_facilities ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'property_types' AND policyname = 'Public read property_types'
  ) THEN
    CREATE POLICY "Public read property_types" ON public.property_types FOR SELECT USING (true);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'property_facilities' AND policyname = 'Public read property_facilities'
  ) THEN
    CREATE POLICY "Public read property_facilities" ON public.property_facilities FOR SELECT USING (true);
  END IF;
END $$;

GRANT SELECT ON public.property_types TO anon, authenticated;
GRANT SELECT ON public.property_facilities TO anon, authenticated;
