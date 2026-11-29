import { createBrowserClient } from "@supabase/ssr";
import { createClient as createSupabaseJsClient, type SupabaseClient } from "@supabase/supabase-js";

export const UPLOADS_BUCKET = "job-sewa-uploads";
export const DB_BUCKET = "job-sewa-db";

/**
 * Browser-safe Supabase client using the Publishable Key (`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`).
 */
export function createSupabaseBrowserClient() {
  const supabaseUrl =
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    process.env.EXPO_PUBLIC_SUPABASE_URL ||
    "";
  const supabasePublishableKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_API_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    "";

  return createBrowserClient(supabaseUrl, supabasePublishableKey);
}

export const createClient = createSupabaseBrowserClient;

const globalSupabaseAdmin = globalThis as unknown as {
  adminClient?: SupabaseClient;
  adminClientKey?: string;
};

/**
 * Server Supabase client using `SUPABASE_SECRET_KEY` or `SUPABASE_SERVICE_ROLE_KEY`.
 * Reuses a singleton instance across server calls.
 */
export function createSupabaseAdminClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const rawSecret = (
    process.env.SUPABASE_SECRET_KEY ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    ""
  ).trim();
  const supabaseKey =
    rawSecret && !rawSecret.includes("•") && !rawSecret.includes("...")
      ? rawSecret
      : (process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
          process.env.NEXT_PUBLIC_SUPABASE_API_KEY ||
          process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)!;

  const cacheKey = `${supabaseUrl}::${supabaseKey}`;
  if (globalSupabaseAdmin.adminClient && globalSupabaseAdmin.adminClientKey === cacheKey) {
    return globalSupabaseAdmin.adminClient;
  }

  const client = createSupabaseJsClient(supabaseUrl, supabaseKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
  globalSupabaseAdmin.adminClient = client;
  globalSupabaseAdmin.adminClientKey = cacheKey;
  return client;
}

export interface SeedStorageAsset {
  key: string;
  objectPath: string;
  contentType: "image/png" | "image/jpeg";
  sourceUrl: string;
}

/**
 * Canonical manifest of all 24 brand, employer, and applicant images that are
 * automatically uploaded into the `job-sewa-uploads` bucket in Supabase Storage.
 */
export const SEED_STORAGE_ASSETS: readonly SeedStorageAsset[] = [
  {
    key: "job-sewa-icon",
    objectPath: "brand/job-sewa-icon.png",
    contentType: "image/png",
    sourceUrl:
      "https://dfmb7dp8wq.ufs.sh/f/4fIxZ5ejF6tgBwoHE6xx1GraKJNmXRe0HvspYWlIiwfLtAqo",
  },
  {
    key: "job-sewa-logo",
    objectPath: "brand/job-sewa-logo.png",
    contentType: "image/png",
    sourceUrl:
      "https://dfmb7dp8wq.ufs.sh/f/4fIxZ5ejF6tgLrGRbiwDuPbdtpOUx0SgkfFjcLTKEVJo61ql",
  },
  {
    key: "job-sewa-auth-logo",
    objectPath: "brand/job-sewa-auth-logo.png",
    contentType: "image/png",
    sourceUrl:
      "https://dfmb7dp8wq.ufs.sh/f/4fIxZ5ejF6tgLrGRbiwDuPbdtpOUx0SgkfFjcLTKEVJo61ql",
  },
  {
    key: "job-sewa-banner",
    objectPath: "brand/job-sewa-banner.png",
    contentType: "image/png",
    sourceUrl:
      "https://dfmb7dp8wq.ufs.sh/f/4fIxZ5ejF6tgFvbiSlIR2PX7z3pO8KjUG16MEcsYBCfqLStk",
  },
  {
    key: "f1soft-logo",
    objectPath: "employers/f1soft-logo.png",
    contentType: "image/png",
    sourceUrl:
      "https://dfmb7dp8wq.ufs.sh/f/4fIxZ5ejF6tg4jE4hYejF6tgVCPToIDNSqAXUczb2yk5lh7O",
  },
  {
    key: "leapfrog-logo",
    objectPath: "employers/leapfrog-logo.png",
    contentType: "image/png",
    sourceUrl:
      "https://dfmb7dp8wq.ufs.sh/f/4fIxZ5ejF6tgBeK3S7xx1GraKJNmXRe0HvspYWlIiwfLtAqo",
  },
  {
    key: "cloudfactory-logo",
    objectPath: "employers/cloudfactory-logo.png",
    contentType: "image/png",
    sourceUrl:
      "https://dfmb7dp8wq.ufs.sh/f/4fIxZ5ejF6tgYYWlVHcBLKEP4j0ZOz9uVbFHDI16iWs2GyCt",
  },
  {
    key: "daraz-logo",
    objectPath: "employers/daraz-logo.png",
    contentType: "image/png",
    sourceUrl:
      "https://dfmb7dp8wq.ufs.sh/f/4fIxZ5ejF6tgQdhK77ndU3u0D2ZpOBNLyjFhvcsKJeM4ikz8",
  },
  {
    key: "fusemachines-logo",
    objectPath: "employers/fusemachines-logo.png",
    contentType: "image/png",
    sourceUrl:
      "https://dfmb7dp8wq.ufs.sh/f/4fIxZ5ejF6tgSMmFaX9yAQNujSUeMk58YLPR4qvnf19rIWTg",
  },
  {
    key: "khalti-logo",
    objectPath: "employers/khalti-logo.png",
    contentType: "image/png",
    sourceUrl:
      "https://dfmb7dp8wq.ufs.sh/f/4fIxZ5ejF6tgApS5bvBZmVulxeNLFy7Jr6gWSDH4BvXiOICf",
  },
  {
    key: "verisk-logo",
    objectPath: "employers/verisk-logo.png",
    contentType: "image/png",
    sourceUrl:
      "https://dfmb7dp8wq.ufs.sh/f/4fIxZ5ejF6tgjKfmpnCy18iZM7IR6DaJcFQGXVEn0UmSzdep",
  },
  {
    key: "cotiviti-logo",
    objectPath: "employers/cotiviti-logo.png",
    contentType: "image/png",
    sourceUrl:
      "https://dfmb7dp8wq.ufs.sh/f/4fIxZ5ejF6tgXUjq2irEwqGjUBkI4HoYrlbLpWFS6ePuaz3t",
  },
  {
    key: "f1soft-banner",
    objectPath: "employers/f1soft-banner.jpg",
    contentType: "image/jpeg",
    sourceUrl:
      "https://dfmb7dp8wq.ufs.sh/f/4fIxZ5ejF6tg6PWg8icL4fVDZyEK0jHIG21FOTYlxk9nS3pJ",
  },
  {
    key: "leapfrog-banner",
    objectPath: "employers/leapfrog-banner.jpg",
    contentType: "image/jpeg",
    sourceUrl:
      "https://dfmb7dp8wq.ufs.sh/f/4fIxZ5ejF6tgCRZo8RLFLUPz5SkAxE9lI6oYmdGpgJ2Wirsv",
  },
  {
    key: "cloudfactory-banner",
    objectPath: "employers/cloudfactory-banner.jpg",
    contentType: "image/jpeg",
    sourceUrl:
      "https://dfmb7dp8wq.ufs.sh/f/4fIxZ5ejF6tg0sOWyamuWp8b5yALBkK94iqJzSTZOFncv2e7",
  },
  {
    key: "daraz-banner",
    objectPath: "employers/daraz-banner.jpg",
    contentType: "image/jpeg",
    sourceUrl:
      "https://dfmb7dp8wq.ufs.sh/f/4fIxZ5ejF6tgjuEaBty18iZM7IR6DaJcFQGXVEn0UmSzdepu",
  },
  {
    key: "fusemachines-banner",
    objectPath: "employers/fusemachines-banner.jpg",
    contentType: "image/jpeg",
    sourceUrl:
      "https://dfmb7dp8wq.ufs.sh/f/4fIxZ5ejF6tgqdi4hcGg3YemhP06vrjqOZJAMwkaV9ybszfN",
  },
  {
    key: "khalti-banner",
    objectPath: "employers/khalti-banner.jpg",
    contentType: "image/jpeg",
    sourceUrl:
      "https://dfmb7dp8wq.ufs.sh/f/4fIxZ5ejF6tgg5w8I3q6sCr3DY7eJqNB1A2cX9dFTEbSLUou",
  },
  {
    key: "verisk-banner",
    objectPath: "employers/verisk-banner.jpg",
    contentType: "image/jpeg",
    sourceUrl:
      "https://dfmb7dp8wq.ufs.sh/f/4fIxZ5ejF6tgRfN0RRiVd8scDuXmb7Q4hwKp2zNSfIHZU36A",
  },
  {
    key: "cotiviti-banner",
    objectPath: "employers/cotiviti-banner.jpg",
    contentType: "image/jpeg",
    sourceUrl:
      "https://dfmb7dp8wq.ufs.sh/f/4fIxZ5ejF6tgDobmzIJeAc7n9Ix6dgrs5JBWMizQaqb4GwHj",
  },
  {
    key: "aarav-sharma-avatar",
    objectPath: "avatars/aarav-sharma.png",
    contentType: "image/png",
    sourceUrl:
      "https://dfmb7dp8wq.ufs.sh/f/4fIxZ5ejF6tgSCyy87Y9yAQNujSUeMk58YLPR4qvnf19rIWT",
  },
  {
    key: "sita-gurung-avatar",
    objectPath: "avatars/sita-gurung.png",
    contentType: "image/png",
    sourceUrl:
      "https://dfmb7dp8wq.ufs.sh/f/4fIxZ5ejF6tghEeq0s9p4kj9dcqAybKlpCUDfu7QiJZLaNV3",
  },
  {
    key: "bikash-karki-avatar",
    objectPath: "avatars/bikash-karki.png",
    contentType: "image/png",
    sourceUrl:
      "https://dfmb7dp8wq.ufs.sh/f/4fIxZ5ejF6tgJf4UjliWiIte0UhQpSbczyBDs1PafHKvWgT7",
  },
  {
    key: "priya-shrestha-avatar",
    objectPath: "avatars/priya-shrestha.png",
    contentType: "image/png",
    sourceUrl:
      "https://dfmb7dp8wq.ufs.sh/f/4fIxZ5ejF6tgsdAcUl4FQ4xpXRaqL2BU3lCHoK6vJdwegMhI",
  },
] as const;

export function getActiveSupabaseUrl(): string {
  const raw =
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    process.env.EXPO_PUBLIC_SUPABASE_URL ||
    "";
  return raw.trim().replace(/\/+$/, "");
}

export function getActiveSupabaseProjectRef(): string {
  const url = getActiveSupabaseUrl();
  const match = url.match(/^https?:\/\/([a-z0-9-]+)\.supabase\.co/i);
  return match?.[1] || "unconfigured";
}

export function getSupabaseStorageUrl(objectPath: string): string {
  const cleanPath = objectPath.replace(/^\/+/, "");
  const baseUrl = getActiveSupabaseUrl();
  const g = globalThis as unknown as { storageReachable?: boolean };

  if (
    !baseUrl ||
    baseUrl.includes("[project-ref]") ||
    baseUrl.includes("rdxakmrldquclxkorabj") ||
    g.storageReachable === false
  ) {
    return `/seed-assets/${cleanPath}`;
  }
  return `${baseUrl}/storage/v1/object/public/${UPLOADS_BUCKET}/${cleanPath}`;
}

export function normalizeToActiveSupabaseStorageUrl(
  url: string | null | undefined,
): string | null {
  if (!url) return null;

  const storageMarker = `/storage/v1/object/public/${UPLOADS_BUCKET}/`;
  const markerIdx = url.indexOf(storageMarker);
  if (markerIdx !== -1) {
    const objectPath = url.slice(markerIdx + storageMarker.length);
    return getSupabaseStorageUrl(objectPath);
  }

  const matchedSeed = SEED_STORAGE_ASSETS.find((a) => a.sourceUrl === url);
  if (matchedSeed) {
    return getSupabaseStorageUrl(matchedSeed.objectPath);
  }

  return url;
}

export const BRAND_ASSETS = {
  get icon() {
    return getSupabaseStorageUrl("brand/job-sewa-icon.png");
  },
  get logo() {
    return getSupabaseStorageUrl("brand/job-sewa-logo.png");
  },
  get authLogo() {
    return getSupabaseStorageUrl("brand/job-sewa-auth-logo.png");
  },
  get banner() {
    return getSupabaseStorageUrl("brand/job-sewa-banner.png");
  },
};
