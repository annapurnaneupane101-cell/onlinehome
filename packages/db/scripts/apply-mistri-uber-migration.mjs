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
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

loadRootEnv();

const connectionString = process.env.DIRECT_URL || process.env.DATABASE_URL;
if (!connectionString) {
  console.error("Missing DIRECT_URL or DATABASE_URL in root .env");
  process.exit(1);
}

const sqlPath = path.resolve(
  __dirname,
  "../prisma/migrations/004_mistri_sewa_uber_dispatch.sql",
);
const sql = fs.readFileSync(sqlPath, "utf8");

const EXTRA_NEPAL_CATEGORIES = [
  [
    "emergency-sos",
    "Emergency Breakage / SOS",
    "आकस्मिक मर्मत (इमर्जेन्सी)",
    "Urgent burst pipe, short circuit, broken door/lock, glass crack or sudden household emergency.",
    "पाइप फुट्ने, सर्ट सर्किट, ढोका/ताल्चा भाँचिने वा तत्काल घर मर्मतको आकस्मिक सेवा।",
    "alert-circle",
    0,
    500,
    5000,
    0,
  ],
  [
    "masonry-waterproofing",
    "Mason, Tiles & Seepage",
    "डकर्मी, टायल र सिपेज मर्मत",
    "Wall cracks, bathroom/kitchen tiles, roof seepage, cement plaster & waterproofing across Nepal.",
    "भित्ता चिरा, बाथरुम/किचन टायल, छत चुहिने, प्लास्टर र सिपेज मर्मत सेवा।",
    "layers",
    0,
    1000,
    15000,
    5,
  ],
];

const client = new pg.Client({
  connectionString,
  ssl: connectionString.includes("supabase") ? { rejectUnauthorized: false } : undefined,
});

try {
  await client.connect();
  console.log("[db:migrate:mistri-uber] Connected to PostgreSQL.");
  await client.query("BEGIN");
  await client.query(sql);

  // Upsert Emergency SOS + Mason/Waterproofing categories idempotently
  for (const cat of EXTRA_NEPAL_CATEGORIES) {
    await client.query(
      `
      INSERT INTO public.service_categories (
        slug, name_en, name_ne, description_en, description_ne,
        icon_name, inspection_fee_npr, estimated_min_npr, estimated_max_npr, sort_order, is_active
      )
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,true)
      ON CONFLICT (slug) DO UPDATE SET
        name_en = EXCLUDED.name_en,
        name_ne = EXCLUDED.name_ne,
        description_en = EXCLUDED.description_en,
        description_ne = EXCLUDED.description_ne,
        icon_name = EXCLUDED.icon_name,
        sort_order = EXCLUDED.sort_order,
        is_active = true
      `,
      cat,
    );
  }

  // Approve existing vetted Kalanki providers and ensure they have Kathmandu Valley coordinates
  const approvedRes = await client.query(`
    UPDATE public.service_providers
    SET
      approval_status = 'APPROVED',
      is_online = true,
      current_lat = COALESCE(current_lat, 27.6933),
      current_lng = COALESCE(current_lng, 85.2816),
      city = COALESCE(city, 'Kathmandu'),
      service_area = COALESCE(service_area, 'Kalanki, Kathmandu'),
      location_updated_at = COALESCE(location_updated_at, NOW())
    WHERE is_verified = true AND is_active = true
    RETURNING id, full_name
  `);

  // Link all approved providers to the new Emergency SOS & Masonry categories if missing
  await client.query(`
    INSERT INTO public.service_provider_categories (provider_id, category_id)
    SELECT sp.id, sc.id
    FROM public.service_providers sp
    CROSS JOIN public.service_categories sc
    WHERE sp.approval_status = 'APPROVED'
      AND sc.slug IN ('emergency-sos', 'masonry-waterproofing')
    ON CONFLICT DO NOTHING
  `);

  const { rows: catCount } = await client.query(
    `SELECT COUNT(*)::int AS total FROM public.service_categories WHERE is_active = true`,
  );
  const { rows: provCount } = await client.query(
    `SELECT COUNT(*)::int AS total FROM public.service_providers WHERE approval_status = 'APPROVED' AND is_online = true`,
  );

  await client.query("COMMIT");
  console.log(
    `[db:migrate:mistri-uber] Success! Active categories: ${catCount[0]?.total ?? 0}, Online approved Mistris: ${provCount[0]?.total ?? 0} (updated ${approvedRes.rowCount} existing providers).`,
  );
} catch (err) {
  await client.query("ROLLBACK").catch(() => null);
  console.error("[db:migrate:mistri-uber] Failed:", err);
  process.exit(1);
} finally {
  await client.end().catch(() => null);
}
