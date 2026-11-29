import crypto from "node:crypto";
import { prisma } from "@onlinehome/db";
import { AppError } from "../errors";
import { getSupabaseAdmin } from "./supabase";
import type { AuthContext } from "./identity";

const HANDOFF_TTL_MS = 30_000;

function normalizeOrigin(raw: string): string {
  try {
    const parsed = new URL(raw);
    return parsed.origin.toLowerCase();
  } catch {
    throw new AppError(400, "BAD_REQUEST", "Invalid origin URL.");
  }
}

export function getAllowedHandoffOrigins(): Set<string> {
  const defaults = [
    "https://onlinehome.com.np",
    "https://www.onlinehome.com.np",
    "https://jobsewa.org",
    "https://www.jobsewa.org",
    "http://localhost:3000",
    "http://jobsewa.localhost:3000",
    "http://127.0.0.1:3000",
    "http://localhost:8081",
    "http://127.0.0.1:8081",
    "http://localhost:8082",
    "http://localhost:19006",
  ];

  const extras = [
    process.env.NEXT_PUBLIC_SITE_URL,
    process.env.NEXT_PUBLIC_DOMAIN_URL,
    process.env.NEXT_PUBLIC_JOBSEWA_URL,
    process.env.NEXT_PUBLIC_JOBSEWA_DOMAIN_URL,
    ...(process.env.NEXT_PUBLIC_ALLOWED_ORIGINS || "").split(","),
  ]
    .map((s) => (s || "").trim())
    .filter((s) => s.startsWith("http://") || s.startsWith("https://"))
    .map((s) => {
      try {
        return new URL(s).origin.toLowerCase();
      } catch {
        return "";
      }
    })
    .filter(Boolean);

  return new Set([...defaults, ...extras]);
}

function sanitizeNextPath(rawPath?: string | null): string {
  if (!rawPath || !rawPath.startsWith("/") || rawPath.startsWith("//")) {
    return "/";
  }
  return rawPath;
}

function sha256Hex(raw: string): string {
  return crypto.createHash("sha256").update(raw).digest("hex");
}

/**
 * Generates a single-use, 30-second SHA-256-hashed token to establish a verified
 * Supabase Auth cookie session on the sister domain (onlinehome.com.np <-> jobsewa.org).
 */
export async function createCrossDomainHandoff(
  auth: AuthContext,
  sourceOriginRaw: string,
  targetOriginRaw: string,
  nextPathRaw: string,
): Promise<{ exchangeUrl: string; expiresAt: string }> {
  const allowed = getAllowedHandoffOrigins();
  const sourceOrigin = normalizeOrigin(sourceOriginRaw);
  const targetOrigin = normalizeOrigin(targetOriginRaw);

  if (!allowed.has(targetOrigin)) {
    throw new AppError(400, "BAD_REQUEST", "Target origin is not in the SSO handoff allowlist.");
  }

  const nextPath = sanitizeNextPath(nextPathRaw);
  const rawToken = crypto.randomBytes(32).toString("base64url");
  const tokenHash = sha256Hex(rawToken);
  const expiresAt = new Date(Date.now() + HANDOFF_TTL_MS);

  // Opportunistic cleanup of expired tokens
  await prisma.authHandoffToken
    .deleteMany({ where: { expiresAt: { lt: new Date() } } })
    .catch(() => null);

  await prisma.authHandoffToken.create({
    data: {
      tokenHash,
      userId: auth.authUserId,
      sourceOrigin,
      targetOrigin,
      nextPath,
      expiresAt,
    },
  });

  const url = new URL("/api/v1/auth/handoff/exchange", targetOrigin);
  url.searchParams.set("t", rawToken);
  url.searchParams.set("next", nextPath);

  return {
    exchangeUrl: url.toString(),
    expiresAt: expiresAt.toISOString(),
  };
}

/**
 * Atomically consumes a single-use handoff token and generates a fresh Supabase
 * magic-link verification hash that the receiving domain verifies server-side
 * to mint domain-scoped HttpOnly Supabase session cookies.
 */
export async function consumeCrossDomainHandoff(
  rawToken: string,
  currentOriginRaw: string,
): Promise<{ hashedOtpToken: string; email: string; nextPath: string }> {
  if (!rawToken || rawToken.length < 16) {
    throw new AppError(400, "BAD_REQUEST", "Missing or malformed SSO handoff token.");
  }

  const currentOrigin = normalizeOrigin(currentOriginRaw);
  const tokenHash = sha256Hex(rawToken);

  const consumedRows = await prisma.$queryRaw<
    Array<{ user_id: string; next_path: string }>
  >`
    UPDATE public.auth_handoff_tokens
    SET consumed_at = NOW()
    WHERE token_hash = ${tokenHash}
      AND consumed_at IS NULL
      AND expires_at > NOW()
      AND lower(target_origin) = ${currentOrigin}
    RETURNING user_id::text, next_path
  `;

  const row = consumedRows[0];
  if (!row) {
    throw new AppError(401, "UNAUTHORIZED", "SSO handoff token is invalid, expired, or already used.");
  }

  const supabaseAdmin = getSupabaseAdmin();
  const { data: userRes, error: userErr } = await supabaseAdmin.auth.admin.getUserById(row.user_id);
  if (userErr || !userRes?.user?.email) {
    throw new AppError(401, "UNAUTHORIZED", "Unable to resolve user for SSO handoff.");
  }

  const { data: linkRes, error: linkErr } = await supabaseAdmin.auth.admin.generateLink({
    type: "magiclink",
    email: userRes.user.email,
  });

  const hashedOtpToken = linkRes?.properties?.hashed_token;
  if (linkErr || !hashedOtpToken) {
    throw new AppError(500, "INTERNAL_ERROR", "Failed to mint cross-domain session link.");
  }

  return {
    hashedOtpToken,
    email: userRes.user.email,
    nextPath: sanitizeNextPath(row.next_path),
  };
}
