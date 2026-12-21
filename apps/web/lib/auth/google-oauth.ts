import crypto from "node:crypto";
import { getAllowedHandoffOrigins } from "@onlinehome/core";

export type OAuthPortal = "onlinehome" | "jobsewa";
export type OAuthRole = "applicant" | "employer";

export interface PortalGoogleOAuthConfig {
  portal: OAuthPortal;
  clientId: string;
  clientSecret: string;
  redirectUri: string;
}

export interface GoogleOAuthStatePayload {
  portal: OAuthPortal;
  next: string;
  role: OAuthRole;
  returnOrigin: string;
  redirectUri: string;
  rawNonce: string;
  csrfId: string;
  exp: number;
}

export const GOOGLE_OAUTH_CSRF_COOKIE = "oh_google_oauth_csrf";
const STATE_TTL_MS = 10 * 60 * 1000;

function readEnv(name: string): string {
  return (process.env[name] || "").trim();
}

function isValidHttpUrl(raw: string): boolean {
  if (!raw) return false;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function sha256Hex(raw: string): string {
  return crypto.createHash("sha256").update(raw).digest("hex");
}

export function getRequestOrigin(request: Request): string {
  const forwardedHost = request.headers
    .get("x-forwarded-host")
    ?.split(",")[0]
    ?.trim();
  const host = forwardedHost || request.headers.get("host")?.trim();
  const forwardedProto = request.headers
    .get("x-forwarded-proto")
    ?.split(",")[0]
    ?.trim();

  if (host) {
    const proto =
      forwardedProto ||
      (host.startsWith("localhost") ||
      host.startsWith("127.0.0.1") ||
      host.endsWith(".localhost:3000") ||
      host.includes(".localhost:")
        ? "http"
        : "https");
    return `${proto}://${host}`;
  }

  return new URL(request.url).origin;
}

export function sanitizeNextPath(
  raw: string | null | undefined,
  fallback: string,
): string {
  if (!raw) return fallback;
  const trimmed = raw.trim();
  if (
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.startsWith("/\\")
  ) {
    return fallback;
  }
  return trimmed;
}

/**
 * Resolves portal-specific Google OAuth credentials so OnlineHome
 * (`onlinehome.com.np`) and JobSewa (`jobsewa.org`) each present their own
 * branded domain & Google OAuth app name instead of `*.supabase.co`.
 *
 * Activation rules (prevents accidental use of stale legacy env keys):
 *  - Dedicated portal keys: `GOOGLE_ONLINEHOME_CLIENT_ID` / `_SECRET` and
 *    `GOOGLE_JOBSEWA_CLIENT_ID` / `_SECRET`
 *  - Shared active branded keys: `GOOGLE_OAUTH_CLIENT_ID` / `_SECRET`
 *  - Or explicit opt-in `GOOGLE_DIRECT_OAUTH_ENABLED=true` with
 *    `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET`.
 *
 * Returns `null` when direct branded Google OAuth is not configured yet,
 * allowing callers to fall back safely to Supabase's hosted OAuth redirect.
 */
export function resolveGoogleOAuthConfig(
  portal: OAuthPortal,
  currentOrigin: string,
): PortalGoogleOAuthConfig | null {
  const directOptIn = readEnv("GOOGLE_DIRECT_OAUTH_ENABLED").toLowerCase() === "true";
  const sharedClientId =
    readEnv("GOOGLE_OAUTH_CLIENT_ID") ||
    (directOptIn ? readEnv("GOOGLE_CLIENT_ID") : "");
  const sharedClientSecret =
    readEnv("GOOGLE_OAUTH_CLIENT_SECRET") ||
    (directOptIn ? readEnv("GOOGLE_CLIENT_SECRET") : "");

  const onlineHomeClientId = readEnv("GOOGLE_ONLINEHOME_CLIENT_ID") || sharedClientId;
  const onlineHomeClientSecret =
    readEnv("GOOGLE_ONLINEHOME_CLIENT_SECRET") || sharedClientSecret;

  const jobSewaClientId = readEnv("GOOGLE_JOBSEWA_CLIENT_ID") || onlineHomeClientId;
  const jobSewaClientSecret =
    readEnv("GOOGLE_JOBSEWA_CLIENT_SECRET") || onlineHomeClientSecret;

  const clientId = portal === "jobsewa" ? jobSewaClientId : onlineHomeClientId;
  const clientSecret =
    portal === "jobsewa" ? jobSewaClientSecret : onlineHomeClientSecret;

  if (!clientId || !clientSecret) {
    return null;
  }

  const overrideKey =
    portal === "jobsewa"
      ? "GOOGLE_JOBSEWA_REDIRECT_URI"
      : "GOOGLE_ONLINEHOME_REDIRECT_URI";
  const configuredRedirect = readEnv(overrideKey);
  const currentHostIsLocal =
    currentOrigin.startsWith("http://localhost") ||
    currentOrigin.startsWith("http://127.0.0.1") ||
    currentOrigin.includes(".localhost");

  // Only honor a cross-origin redirect override when the current origin is in
  // the SSO handoff allowlist (and never use a supabase.co callback URL here).
  let redirectUri = `${currentOrigin}/api/auth/google/callback`;
  if (
    configuredRedirect &&
    isValidHttpUrl(configuredRedirect) &&
    !configuredRedirect.includes(".supabase.co")
  ) {
    const overrideOrigin = new URL(configuredRedirect).origin.toLowerCase();
    const allowedOrigins = getAllowedHandoffOrigins();
    const canHandoffBack =
      overrideOrigin === currentOrigin.toLowerCase() ||
      (allowedOrigins.has(currentOrigin.toLowerCase()) && !currentHostIsLocal) ||
      (allowedOrigins.has(currentOrigin.toLowerCase()) &&
        readEnv("GOOGLE_ALLOW_LOCAL_CROSS_DOMAIN_CALLBACK").toLowerCase() === "true");

    if (canHandoffBack) {
      redirectUri = configuredRedirect;
    }
  }

  return {
    portal,
    clientId,
    clientSecret,
    redirectUri,
  };
}

function getSigningSecret(): string {
  const secret =
    readEnv("GOOGLE_OAUTH_STATE_SECRET") ||
    readEnv("NEXTAUTH_SECRET") ||
    readEnv("SUPABASE_JWT_SECRET") ||
    readEnv("SUPABASE_SECRET_KEY") ||
    readEnv("SUPABASE_SERVICE_ROLE_KEY");

  if (!secret) {
    throw new Error("Missing server signing secret for Google OAuth state.");
  }
  return secret;
}

export function createOAuthState(
  input: Omit<GoogleOAuthStatePayload, "exp">,
): string {
  const payload: GoogleOAuthStatePayload = {
    ...input,
    exp: Date.now() + STATE_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifyOAuthState(rawState: string | null): GoogleOAuthStatePayload | null {
  if (!rawState || !rawState.includes(".")) return null;
  const parts = rawState.split(".");
  if (parts.length !== 2) return null;

  const [encoded, providedSig] = parts;
  if (!encoded || !providedSig) return null;

  try {
    const expectedSig = crypto
      .createHmac("sha256", getSigningSecret())
      .update(encoded)
      .digest("base64url");

    const a = Buffer.from(providedSig, "utf8");
    const b = Buffer.from(expectedSig, "utf8");
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return null;
    }

    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8"),
    ) as Partial<GoogleOAuthStatePayload>;

    if (
      !parsed ||
      (parsed.portal !== "onlinehome" && parsed.portal !== "jobsewa") ||
      typeof parsed.next !== "string" ||
      typeof parsed.returnOrigin !== "string" ||
      typeof parsed.redirectUri !== "string" ||
      typeof parsed.rawNonce !== "string" ||
      typeof parsed.csrfId !== "string" ||
      typeof parsed.exp !== "number" ||
      parsed.exp < Date.now()
    ) {
      return null;
    }

    return {
      portal: parsed.portal,
      next: sanitizeNextPath(
        parsed.next,
        parsed.portal === "jobsewa" ? "/jobs" : "/",
      ),
      role: parsed.role === "employer" ? "employer" : "applicant",
      returnOrigin: parsed.returnOrigin,
      redirectUri: parsed.redirectUri,
      rawNonce: parsed.rawNonce,
      csrfId: parsed.csrfId,
      exp: parsed.exp,
    };
  } catch {
    return null;
  }
}

export function buildGoogleAuthorizeUrl(params: {
  clientId: string;
  redirectUri: string;
  state: string;
  hashedNonce: string;
}): string {
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.searchParams.set("client_id", params.clientId);
  url.searchParams.set("redirect_uri", params.redirectUri);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", "openid email profile");
  url.searchParams.set("state", params.state);
  url.searchParams.set("nonce", params.hashedNonce);
  url.searchParams.set("prompt", "select_account");
  url.searchParams.set("access_type", "online");
  return url.toString();
}
