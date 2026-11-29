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

const connectionString = process.env.DIRECT_URL || process.env.DATABASE_URL;
if (!connectionString) {
  console.error("Missing DIRECT_URL or DATABASE_URL in root .env");
  process.exit(1);
}

const sqlPath = path.resolve(__dirname, "../prisma/migrations/001_onlinehome_total_foundation.sql");
const sql = fs.readFileSync(sqlPath, "utf8");

const client = new pg.Client({
  connectionString,
  ssl: connectionString.includes("supabase") ? { rejectUnauthorized: false } : undefined,
});

try {
  await client.connect();
  console.log("[db:migrate:foundation] Connected to PostgreSQL.");
  await client.query("BEGIN");
  await client.query(sql);
  await client.query("COMMIT");
  console.log("[db:migrate:foundation] Applied 001_onlinehome_total_foundation.sql successfully.");

  const { rows } = await client.query(`
    SELECT table_name
    FROM information_schema.tables
    WHERE table_schema = 'public'
    ORDER BY table_name;
  `);
  console.log(`[db:migrate:foundation] Total public tables: ${rows.length}`);
} catch (err) {
  await client.query("ROLLBACK").catch(() => {});
  console.error("[db:migrate:foundation] Migration failed:", err);
  process.exit(1);
} finally {
  await client.end();
}
