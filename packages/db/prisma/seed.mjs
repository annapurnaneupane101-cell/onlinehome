import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "../../..");

function loadRootEnv() {
  const envPath = path.join(rootDir, ".env");
  if (!fs.existsSync(envPath)) return;
  const content = fs.readFileSync(envPath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIdx = line.indexOf("=");
    if (eqIdx === -1) continue;
    const key = line.slice(0, eqIdx).trim();
    let val = line.slice(eqIdx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

loadRootEnv();

const LOCATIONS = [
  ["kalanki-kathmandu", "Kalanki, Kathmandu", "कलंकी, काठमाडौं", "Kathmandu", "काठमाडौं", "Bagmati", "बागमती", 27.6933, 85.2816, true, true, 1],
  ["baneshwor-kathmandu", "New Baneshwor, Kathmandu", "नयाँ बानेश्वर, काठमाडौं", "Kathmandu", "काठमाडौं", "Bagmati", "बागमती", 27.6889, 85.3357, true, true, 2],
  ["koteshwor-kathmandu", "Koteshwor, Kathmandu", "कोटेश्वर, काठमाडौं", "Kathmandu", "काठमाडौं", "Bagmati", "बागमती", 27.6756, 85.3459, true, true, 3],
  ["chabahil-kathmandu", "Chabahil, Kathmandu", "चाबहिल, काठमाडौं", "Kathmandu", "काठमाडौं", "Bagmati", "बागमती", 27.7172, 85.3463, true, true, 4],
  ["gongabu-kathmandu", "Gongabu, Kathmandu", "गोंगबु, काठमाडौं", "Kathmandu", "काठमाडौं", "Bagmati", "बागमती", 27.7351, 85.3144, true, true, 5],
  ["thamel-kathmandu", "Thamel, Kathmandu", "ठमेल, काठमाडौं", "Kathmandu", "काठमाडौं", "Bagmati", "बागमती", 27.7154, 85.3123, true, true, 6],
  ["putalisadak-kathmandu", "Putalisadak, Kathmandu", "पुतलीसडक, काठमाडौं", "Kathmandu", "काठमाडौं", "Bagmati", "बागमती", 27.7029, 85.3228, true, true, 7],
  ["balaju-kathmandu", "Balaju, Kathmandu", "बालाजु, काठमाडौं", "Kathmandu", "काठमाडौं", "Bagmati", "बागमती", 27.7327, 85.3016, true, true, 8],
  ["maharajgunj-kathmandu", "Maharajgunj, Kathmandu", "महाराजगञ्ज, काठमाडौं", "Kathmandu", "काठमाडौं", "Bagmati", "बागमती", 27.7364, 85.3304, true, true, 9],
  ["budhanilkantha-kathmandu", "Budhanilkantha, Kathmandu", "बूढानीलकण्ठ, काठमाडौं", "Kathmandu", "काठमाडौं", "Bagmati", "बागमती", 27.7782, 85.3621, true, true, 10],
  ["kirtipur-kathmandu", "Kirtipur, Kathmandu", "कीर्तिपुर, काठमाडौं", "Kathmandu", "काठमाडौं", "Bagmati", "बागमती", 27.6787, 85.2775, true, true, 11],
  ["swayambhu-kathmandu", "Swayambhu, Kathmandu", "स्वयम्भू, काठमाडौं", "Kathmandu", "काठमाडौं", "Bagmati", "बागमती", 27.7149, 85.2903, true, true, 12],
  ["patan-lalitpur", "Patan / Jawalakhel, Lalitpur", "पाटन / जावलाखेल, ललितपुर", "Lalitpur", "ललितपुर", "Bagmati", "बागमती", 27.6731, 85.3137, true, true, 13],
  ["satdobato-lalitpur", "Satdobato, Lalitpur", "सातदोबाटो, ललितपुर", "Lalitpur", "ललितपुर", "Bagmati", "बागमती", 27.6588, 85.3247, true, true, 14],
  ["imadol-lalitpur", "Imadol, Lalitpur", "इमाडोल, ललितपुर", "Lalitpur", "ललितपुर", "Bagmati", "बागमती", 27.6634, 85.3494, true, true, 15],
  ["bhaisepati-lalitpur", "Bhaisepati, Lalitpur", "भैंसेपाटी, ललितपुर", "Lalitpur", "ललितपुर", "Bagmati", "बागमती", 27.6512, 85.3064, true, true, 16],
  ["suryabinayak-bhaktapur", "Suryabinayak, Bhaktapur", "सूर्यविनायक, भक्तपुर", "Bhaktapur", "भक्तपुर", "Bagmati", "बागमती", 27.6644, 85.4241, true, true, 17],
  ["thimi-bhaktapur", "Madhyapur Thimi, Bhaktapur", "मध्यपुर थिमी, भक्तपुर", "Bhaktapur", "भक्तपुर", "Bagmati", "बागमती", 27.6806, 85.3879, true, true, 18],
  ["kathmandu-city", "Kathmandu", "काठमाडौं", "Kathmandu", "काठमाडौं", "Bagmati", "बागमती", 27.7172, 85.324, true, true, 19],
  ["lalitpur-city", "Lalitpur", "ललितपुर", "Lalitpur", "ललितपुर", "Bagmati", "बागमती", 27.6588, 85.3247, true, true, 20],
  ["bhaktapur-city", "Bhaktapur", "भक्तपुर", "Bhaktapur", "भक्तपुर", "Bagmati", "बागमती", 27.671, 85.4298, true, true, 21],
  ["pokhara-kaski", "Pokhara", "पोखरा", "Kaski", "कास्की", "Gandaki", "गण्डकी", 28.2096, 83.9856, false, true, 22],
  ["bharatpur-chitwan", "Chitwan / Bharatpur", "चितवन / भरतपुर", "Chitwan", "चितवन", "Bagmati", "बागमती", 27.6833, 84.4333, false, false, 23],
  ["biratnagar-morang", "Biratnagar", "विराटनगर", "Morang", "मोरङ", "Koshi", "कोशी", 26.4525, 87.2718, false, false, 24],
  ["butwal-rupandehi", "Butwal", "बुटवल", "Rupandehi", "रुपन्देही", "Lumbini", "लुम्बिनी", 27.7006, 83.4483, false, false, 25],
  ["remote-nepal", "Remote (Nepal)", "रिमोट (नेपाल)", "Remote", "रिमोट", "Nepal", "नेपाल", null, null, false, true, 99],
];

const SERVICE_CATEGORIES = [
  [
    "plumbing",
    "Plumbing & Pipe Repair",
    "प्लम्बिङ र पाइप मर्मत",
    "Leak fixing, tap/commode installation, water motor & drainage unclogging across Kathmandu Valley.",
    "काठमाडौं उपत्यकाभरि चुहावट मर्मत, धारा/कमोड जडान, पानी मोटर र ढल सफाइ सेवा।",
    "droplets",
    500,
    500,
    3500,
    1,
  ],
  [
    "electrical",
    "Electrical & Inverter Repair",
    "बिजुली र इन्भर्टर मर्मत",
    "House wiring, MCB/fuse board repair, fan/light fitting, inverter & battery backup setup.",
    "घर वायरिङ, एमसीबी/फ्युज मर्मत, पङ्खा/बत्ती जडान, इन्भर्टर र ब्याट्री ब्याकअप सेवा।",
    "zap",
    500,
    500,
    4000,
    2,
  ],
  [
    "ac-appliance",
    "AC, Fridge & Washing Machine",
    "एसी, फ्रिज र वासिङ मेसिन मर्मत",
    "AC servicing & gas refill, refrigerator cooling fix, washing machine, microwave & geyser repair.",
    "एसी सर्भिसिङ र ग्यास रिफिल, फ्रिज, वासिङ मेसिन, माइक्रोवेभ र गिजर मर्मत।",
    "wind",
    500,
    800,
    5000,
    3,
  ],
  [
    "painting",
    "Home Painting & Damp Proofing",
    "घर रङरोगन र ओस रोकथाम",
    "Interior/exterior painting, wall putty, waterproofing & damp wall treatment for Kathmandu homes.",
    "भित्री/बाहिरी रङरोगन, वाल पुट्टी, वाटरप्रुफिङ र भित्ताको ओस उपचार।",
    "paintbrush",
    500,
    2500,
    25000,
    4,
  ],
  [
    "carpentry",
    "Carpentry & Furniture Repair",
    "काठको काम र फर्निचर मर्मत",
    "Door/window lock & hinge repair, modular kitchen cabinets, beds, cupboards & parquet fixing.",
    "ढोका/झ्याल लक मर्मत, मोड्युलर किचन, खाट, दराज र पार्केटिङ सेवा।",
    "hammer",
    500,
    700,
    6000,
    5,
  ],
  [
    "cleaning",
    "Deep Home & Sofa Cleaning",
    "घर र सोफा डिप क्लिनिङ",
    "Full flat/room move-in deep cleaning, bathroom descaling, kitchen degreasing & sofa shampooing.",
    "फ्ल्याट/कोठा सर्नुअघिको डिप क्लिनिङ, बाथरुम, किचन र सोफा सफाइ सेवा।",
    "sparkles",
    500,
    1500,
    8000,
    6,
  ],
  [
    "water-tank-solar",
    "Water Tank & Solar Heater",
    "पानी ट्याङ्की र सोलार हिटर सेवा",
    "Overhead/underground water tank cleaning, solar water heater descaling & rooftop pipe insulation.",
    "छत र भूमिगत पानी ट्याङ्की सफाइ, सोलार वाटर हिटर मर्मत तथा सर्भिसिङ।",
    "sun",
    500,
    1000,
    4500,
    7,
  ],
  [
    "general-handyman",
    "General Handyman & Moving Help",
    "सामान्य मर्मत र सामान सार्ने सहयोग",
    "TV wall mounting, curtain rods, minor masonry, room shifting helpers & general home repairs.",
    "टिभी माउन्टिङ, पर्दा रड, सानो मर्मत र कोठा सार्ने सहयोगी सेवा।",
    "wrench",
    500,
    500,
    3000,
    8,
  ],
];

const WATER_TYPES_NE = [
  ["24 hour water on tap", "२४ घण्टा धाराको पानी"],
  ["Storage water", "ट्याङ्कीमा जम्मा गरिएको पानी"],
  ["Inar water", "इनारको पानी"],
];

const connectionString = process.env.DIRECT_URL || process.env.DATABASE_URL;
if (!connectionString) {
  console.error("Missing DIRECT_URL or DATABASE_URL");
  process.exit(1);
}

const client = new pg.Client({
  connectionString,
  ssl: connectionString.includes("supabase") ? { rejectUnauthorized: false } : undefined,
});

try {
  await client.connect();
  console.log("[db:seed] Connected to PostgreSQL.");

  for (const loc of LOCATIONS) {
    await client.query(
      `INSERT INTO public.locations
        (slug, name_en, name_ne, district_en, district_ne, province_en, province_ne, latitude, longitude, is_kathmandu_valley, is_popular, sort_order)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
       ON CONFLICT (slug) DO UPDATE SET
        name_en = EXCLUDED.name_en,
        name_ne = EXCLUDED.name_ne,
        district_en = EXCLUDED.district_en,
        district_ne = EXCLUDED.district_ne,
        province_en = EXCLUDED.province_en,
        province_ne = EXCLUDED.province_ne,
        latitude = EXCLUDED.latitude,
        longitude = EXCLUDED.longitude,
        is_kathmandu_valley = EXCLUDED.is_kathmandu_valley,
        is_popular = EXCLUDED.is_popular,
        sort_order = EXCLUDED.sort_order`,
      loc,
    );
  }
  console.log(`[db:seed] Upserted ${LOCATIONS.length} bilingual locations.`);

  for (const cat of SERVICE_CATEGORIES) {
    await client.query(
      `INSERT INTO public.service_categories
        (slug, name_en, name_ne, description_en, description_ne, icon_name, inspection_fee_npr, estimated_min_npr, estimated_max_npr, sort_order)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
       ON CONFLICT (slug) DO UPDATE SET
        name_en = EXCLUDED.name_en,
        name_ne = EXCLUDED.name_ne,
        description_en = EXCLUDED.description_en,
        description_ne = EXCLUDED.description_ne,
        icon_name = EXCLUDED.icon_name,
        inspection_fee_npr = EXCLUDED.inspection_fee_npr,
        estimated_min_npr = EXCLUDED.estimated_min_npr,
        estimated_max_npr = EXCLUDED.estimated_max_npr,
        sort_order = EXCLUDED.sort_order`,
      cat,
    );
  }
  console.log(`[db:seed] Upserted ${SERVICE_CATEGORIES.length} bilingual maintenance categories.`);

  for (const [name, nameNe] of WATER_TYPES_NE) {
    await client.query(
      `UPDATE public.water_types SET name_ne = $2 WHERE lower(name) = lower($1)`,
      [name, nameNe],
    );
  }

  // Seed default Kalanki vetted sample technician if none exist yet
  const { rows: existingProviders } = await client.query(`SELECT count(*)::int AS cnt FROM public.service_providers`);
  if ((existingProviders[0]?.cnt ?? 0) === 0) {
    const { rows: ktmLoc } = await client.query(`SELECT id FROM public.locations WHERE slug = 'kalanki-kathmandu' LIMIT 1`);
    const { rows: inserted } = await client.query(
      `INSERT INTO public.service_providers (full_name, phone, base_location_id, bio_en, bio_ne, experience_years, is_verified, is_active)
       VALUES ($1,$2,$3,$4,$5,$6,true,true)
       RETURNING id`,
      [
        "OnlineHome Kalanki Tech Team",
        "9851331644",
        ktmLoc[0]?.id ?? null,
        "Verified in-house technicians dispatched from OnlineHome Kalanki Office.",
        "अनलाइनहोम कलंकी अफिसबाट खटाइने प्रमाणित प्राविधिक टोली।",
        6,
      ],
    );
    const providerId = inserted[0]?.id;
    if (providerId) {
      await client.query(
        `INSERT INTO public.service_provider_categories (provider_id, category_id)
         SELECT $1, id FROM public.service_categories
         ON CONFLICT DO NOTHING`,
        [providerId],
      );
    }
    console.log("[db:seed] Seeded default Kalanki service provider.");
  }

  // Backfill user_capabilities from existing live profiles & users (strictly idempotent)
  await client.query(`
    INSERT INTO public.user_capabilities (user_id, capability)
    SELECT p.user_id, 'customer'
    FROM public.profiles p
    INNER JOIN auth.users au ON au.id = p.user_id
    ON CONFLICT (user_id, capability) DO NOTHING;

    INSERT INTO public.user_capabilities (user_id, capability)
    SELECT p.user_id, 'job_seeker'
    FROM public.profiles p
    INNER JOIN auth.users au ON au.id = p.user_id
    ON CONFLICT (user_id, capability) DO NOTHING;

    INSERT INTO public.user_capabilities (user_id, capability)
    SELECT p.user_id,
      CASE p.user_role
        WHEN 'Admin' THEN 'admin'
        WHEN 'Agent' THEN 'field_agent'
        ELSE 'customer'
      END
    FROM public.profiles p
    INNER JOIN auth.users au ON au.id = p.user_id
    ON CONFLICT (user_id, capability) DO NOTHING;

    INSERT INTO public.user_capabilities (user_id, capability)
    SELECT u.auth_user_id,
      CASE lower(coalesce(u.role, 'applicant'))
        WHEN 'admin' THEN 'admin'
        WHEN 'agent' THEN 'field_agent'
        WHEN 'employer' THEN 'employer'
        ELSE 'job_seeker'
      END
    FROM public.users u
    INNER JOIN auth.users au ON au.id = u.auth_user_id
    WHERE u.auth_user_id IS NOT NULL
    ON CONFLICT (user_id, capability) DO NOTHING;

    INSERT INTO public.user_capabilities (user_id, capability)
    SELECT u.auth_user_id, 'support_admin'
    FROM public.users u
    INNER JOIN public.support_admins sa ON lower(sa.email) = lower(u.email) AND sa.is_active = true
    INNER JOIN auth.users au ON au.id = u.auth_user_id
    WHERE u.auth_user_id IS NOT NULL
    ON CONFLICT (user_id, capability) DO NOTHING;
  `);

  const { rows: capCount } = await client.query(`SELECT count(*)::int AS cnt FROM public.user_capabilities`);
  console.log(`[db:seed] Backfilled user_capabilities (total rows: ${capCount[0]?.cnt ?? 0}).`);
} catch (err) {
  console.error("[db:seed] Seed failed:", err);
  process.exit(1);
} finally {
  await client.end();
}
