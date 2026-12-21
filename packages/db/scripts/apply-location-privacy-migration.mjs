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

/**
 * Deterministic 120m-190m privacy offset matching @onlinehome/schemas distortCoordinatesForPrivacy().
 * Running repeatedly for the same seed always returns the exact same offset pin.
 */
function fnv1a32(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

function distortCoordinates(lat, lng, seed) {
  const h1 = fnv1a32(`angle:${seed}`);
  const h2 = fnv1a32(`dist:${seed}`);
  const angleRad = ((h1 % 36000) / 36000) * Math.PI * 2;
  const distanceMeters = 120 + (h2 % 71); // 120m .. 190m (strictly inside 100m-200m)
  const earthRadiusM = 6378137;
  const dLat = (distanceMeters * Math.cos(angleRad)) / earthRadiusM;
  const cosLat = Math.max(0.1, Math.cos((lat * Math.PI) / 180));
  const dLng = (distanceMeters * Math.sin(angleRad)) / (earthRadiusM * cosLat);
  return {
    lat: Number((lat + (dLat * 180) / Math.PI).toFixed(6)),
    lng: Number((lng + (dLng * 180) / Math.PI).toFixed(6)),
  };
}

loadRootEnv();

const connectionString = process.env.DIRECT_URL || process.env.DATABASE_URL;
if (!connectionString) {
  console.error("Missing DIRECT_URL or DATABASE_URL in root .env");
  process.exit(1);
}

const sqlPath = path.resolve(
  __dirname,
  "../prisma/migrations/003_location_privacy_and_approvals.sql",
);
const sql = fs.readFileSync(sqlPath, "utf8");

const client = new pg.Client({
  connectionString,
  ssl: connectionString.includes("supabase") ? { rejectUnauthorized: false } : undefined,
});

try {
  await client.connect();
  console.log("[db:migrate:location-privacy] Connected to PostgreSQL.");
  await client.query("BEGIN");
  await client.query(sql);

  // Idempotent backfill for existing listings:
  // ONLY touch listings that have coordinates AND do NOT yet have a row in private_exact_locations!
  const { rows: listings } = await client.query(`
    SELECT l.id, l.coordinates, l.real_address_, l.full_address
    FROM public.listing l
    LEFT JOIN public.private_exact_locations p
      ON p.entity_type = 'listing' AND p.entity_id = l.id::text
    WHERE l.coordinates IS NOT NULL
      AND p.id IS NULL
  `);

  let backfilled = 0;
  for (const row of listings) {
    let c = row.coordinates;
    if (typeof c === "string") {
      try {
        c = JSON.parse(c);
      } catch {
        continue;
      }
    }
    const lat = Number(c?.lat ?? c?.latitude);
    const lng = Number(c?.lng ?? c?.longitude);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;

    const entityId = String(row.id);
    const exactAddr = row.real_address_ || row.full_address || null;
    await client.query(
      `
        INSERT INTO public.private_exact_locations (entity_type, entity_id, latitude, longitude, exact_address)
        VALUES ('listing', $1, $2, $3, $4)
        ON CONFLICT (entity_type, entity_id) DO NOTHING
      `,
      [entityId, lat, lng, exactAddr],
    );

    const distorted = distortCoordinates(lat, lng, `listing:${entityId}`);
    await client.query(
      `UPDATE public.listing SET coordinates = $1, is_approx_location = TRUE WHERE id = $2`,
      [JSON.stringify(distorted), row.id],
    );
    backfilled += 1;
  }

  await client.query("COMMIT");
  console.log(
    `[db:migrate:location-privacy] Applied 003_location_privacy_and_approvals.sql cleanly. Backfilled & protected ${backfilled} existing listing(s).`,
  );

  const { rows: countRows } = await client.query(
    `SELECT count(*)::int AS cnt FROM public.private_exact_locations`,
  );
  console.log(
    `[db:migrate:location-privacy] private_exact_locations total rows: ${countRows[0]?.cnt ?? 0}`,
  );
} catch (err) {
  await client.query("ROLLBACK").catch(() => {});
  console.error("[db:migrate:location-privacy] Migration failed:", err);
  process.exit(1);
} finally {
  await client.end();
}
