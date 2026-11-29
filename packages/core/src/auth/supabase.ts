import { createClient, type SupabaseClient, type User as SupabaseAuthUser } from "@supabase/supabase-js";
import { AppError } from "../errors";

const globalClients = globalThis as unknown as {
  onlineHomeSupabaseAdmin?: SupabaseClient;
  onlineHomeSupabaseAnon?: SupabaseClient;
};

export function getSupabaseUrl(): string {
  const url = (
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    process.env.EXPO_PUBLIC_SUPABASE_URL ||
    ""
  )
    .trim()
    .replace(/\/+$/, "");
  if (!url) {
    throw new AppError(500, "INTERNAL_ERROR", "Supabase URL is not configured.");
  }
  return url;
}

export function getSupabaseAnonKey(): string {
  const key = (
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_API_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ||
    ""
  ).trim();
  if (!key) {
    throw new AppError(500, "INTERNAL_ERROR", "Supabase anon/publishable key is not configured.");
  }
  return key;
}

/**
 * Strictly server-side Supabase Admin client using service_role / secret key.
 * NEVER falls back to anon key.
 */
export function getSupabaseAdmin(): SupabaseClient {
  if (globalClients.onlineHomeSupabaseAdmin) {
    return globalClients.onlineHomeSupabaseAdmin;
  }
  const url = getSupabaseUrl();
  const serviceKey = (
    process.env.SUPABASE_SECRET_KEY ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    ""
  ).trim();

  if (!serviceKey || serviceKey.includes("•") || serviceKey.includes("...")) {
    throw new AppError(
      500,
      "INTERNAL_ERROR",
      "SUPABASE_SERVICE_ROLE_KEY / SUPABASE_SECRET_KEY is required on the server.",
    );
  }

  const client = createClient(url, serviceKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
  globalClients.onlineHomeSupabaseAdmin = client;
  return client;
}

export function getSupabaseAnon(): SupabaseClient {
  if (globalClients.onlineHomeSupabaseAnon) {
    return globalClients.onlineHomeSupabaseAnon;
  }
  const client = createClient(getSupabaseUrl(), getSupabaseAnonKey(), {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
  globalClients.onlineHomeSupabaseAnon = client;
  return client;
}

/**
 * Validates a Supabase JWT Bearer token (used by Expo mobile apps & API clients).
 */
export async function verifySupabaseBearerToken(
  accessToken: string,
): Promise<SupabaseAuthUser | null> {
  if (!accessToken || accessToken.length < 20) return null;
  const anon = getSupabaseAnon();
  const { data, error } = await anon.auth.getUser(accessToken);
  if (error || !data?.user) {
    return null;
  }
  return data.user;
}
