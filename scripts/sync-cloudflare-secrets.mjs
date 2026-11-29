import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const webDir = path.join(rootDir, "apps/web");
const envPath = path.join(rootDir, ".env");

if (!fs.existsSync(envPath)) {
  console.error("Root .env file not found at:", envPath);
  process.exit(1);
}

const raw = fs.readFileSync(envPath, "utf8");
const secrets = {};

for (const line of raw.split(/\r?\n/)) {
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith("#")) continue;
  const eq = trimmed.indexOf("=");
  if (eq === -1) continue;
  const key = trimmed.slice(0, eq).trim();
  let val = trimmed.slice(eq + 1).trim();
  if (
    (val.startsWith('"') && val.endsWith('"')) ||
    (val.startsWith("'") && val.endsWith("'"))
  ) {
    val = val.slice(1, -1);
  }
  if (!key || !val) continue;
  // Upload all runtime variables (including NEXT_PUBLIC_* so SSR reads them too)
  secrets[key] = val;
}

// Never push localhost URLs into production Cloudflare Worker secrets
const prodDomain = (secrets.NEXT_PUBLIC_DOMAIN_URL || "https://onlinehome.com.np").replace(/\/+$/, "");
for (const urlKey of ["NEXT_PUBLIC_SITE_URL", "NEXTAUTH_URL"]) {
  if (!secrets[urlKey] || /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/i.test(secrets[urlKey])) {
    secrets[urlKey] = prodDomain;
  }
}

const keys = Object.keys(secrets);
console.log(`Uploading ${keys.length} runtime environment secrets to Cloudflare Worker "onlinehome"...`);

const res = spawnSync(
  "pnpm",
  ["--filter", "@onlinehome/web", "exec", "wrangler", "secret", "bulk"],
  {
    cwd: rootDir,
    input: JSON.stringify(secrets),
    stdio: ["pipe", "inherit", "inherit"],
    env: process.env,
  },
);

if (res.status !== 0) {
  process.exit(res.status ?? 1);
}
console.log("Cloudflare Worker secrets synced cleanly.");
