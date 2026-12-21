import crypto from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import type { User as SupabaseAuthUser } from "@supabase/supabase-js";
import {
  createCrossDomainHandoff,
  enableSelfServiceCapability,
  getAllowedHandoffOrigins,
  getSupabaseAdmin,
  resolveUnifiedIdentity,
} from "@onlinehome/core";
import { isJobSewaHost, toJobPath } from "@/lib/jobsewa/routes";
import { withBasePath } from "@/lib/jobsewa/utils";
import {
  GOOGLE_OAUTH_CSRF_COOKIE,
  getRequestOrigin,
  resolveGoogleOAuthConfig,
  sha256Hex,
  verifyOAuthState,
  type OAuthPortal,
} from "@/lib/auth/google-oauth";

export const dynamic = "force-dynamic";

interface GoogleTokenResponse {
  id_token?: string;
  access_token?: string;
  error?: string;
  error_description?: string;
}

interface GoogleTokenInfo {
  aud?: string;
  iss?: string;
  sub?: string;
  email?: string;
  email_verified?: string | boolean;
  name?: string;
  picture?: string;
  nonce?: string;
  exp?: string | number;
}

function timingSafeEqualStr(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function buildLoginErrorUrl(
  origin: string,
  portal: OAuthPortal,
  errorCode: string,
): string {
  const host = (() => {
    try {
      return new URL(origin).host;
    } catch {
      return "";
    }
  })();
  const isStandalone = isJobSewaHost(host);
  if (portal === "jobsewa") {
    return `${origin}${withBasePath(toJobPath(`/jobs/login?error=${encodeURIComponent(errorCode)}`, isStandalone))}`;
  }
  return `${origin}/login?error=${encodeURIComponent(errorCode)}`;
}

async function verifyGoogleIdTokenWithGoogle(
  idToken: string,
  expectedClientId: string,
  expectedHashedNonce: string,
): Promise<GoogleTokenInfo | null> {
  const res = await fetch(
    `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`,
    { method: "GET", cache: "no-store" },
  );
  if (!res.ok) return null;

  const info = (await res.json()) as GoogleTokenInfo;
  const validIssuer =
    info.iss === "https://accounts.google.com" || info.iss === "accounts.google.com";
  const emailVerified =
    info.email_verified === true || info.email_verified === "true";
  const expMs = Number(info.exp || 0) * 1000;

  if (
    !validIssuer ||
    !emailVerified ||
    !info.email ||
    info.aud !== expectedClientId ||
    !info.nonce ||
    !timingSafeEqualStr(info.nonce, expectedHashedNonce) ||
    !Number.isFinite(expMs) ||
    expMs <= Date.now()
  ) {
    return null;
  }

  return info;
}

/**
 * GET /api/auth/google/callback
 *
 * Exchanges the Google OAuth2 authorization code directly with Google,
 * authenticates the user into Supabase Auth (`signInWithIdToken` primary,
 * verified Google tokeninfo + Supabase Admin OTP session fallback for
 * multi-brand dual Google Client IDs), syncs unified identity, and redirects
 * back to the active portal (or cross-domain via one-time SSO handoff).
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const currentOrigin = getRequestOrigin(request);
  const currentHost =
    request.headers.get("x-forwarded-host") ||
    request.headers.get("host") ||
    "";
  const fallbackPortal: OAuthPortal = isJobSewaHost(currentHost)
    ? "jobsewa"
    : "onlinehome";

  const tx = verifyOAuthState(searchParams.get("state"));
  const portal: OAuthPortal = tx?.portal || fallbackPortal;
  const allowedOrigins = getAllowedHandoffOrigins();
  const safeReturnOrigin =
    tx?.returnOrigin && allowedOrigins.has(tx.returnOrigin.toLowerCase())
      ? tx.returnOrigin
      : currentOrigin;

  const failTo = (errorCode: string) => {
    const res = NextResponse.redirect(
      buildLoginErrorUrl(safeReturnOrigin, portal, errorCode),
      302,
    );
    res.headers.set("Cache-Control", "no-store, no-cache, must-revalidate");
    res.cookies.delete({ name: GOOGLE_OAUTH_CSRF_COOKIE, path: "/" });
    return res;
  };

  const providerError = searchParams.get("error");
  if (providerError) {
    return failTo(providerError === "access_denied" ? "oauth_cancelled" : "oauth_failed");
  }

  const code = searchParams.get("code");
  if (!code || !tx) {
    return failTo("oauth_failed");
  }

  // Enforce HttpOnly CSRF cookie match whenever callback runs on the same origin.
  const isSameOrigin =
    tx.returnOrigin.toLowerCase() === currentOrigin.toLowerCase();
  if (isSameOrigin) {
    const csrfCookie = request.cookies.get(GOOGLE_OAUTH_CSRF_COOKIE)?.value || "";
    if (!csrfCookie || !timingSafeEqualStr(csrfCookie, tx.csrfId)) {
      return failTo("oauth_failed");
    }
  } else if (!allowedOrigins.has(tx.returnOrigin.toLowerCase())) {
    return failTo("oauth_failed");
  }

  const config = resolveGoogleOAuthConfig(tx.portal, currentOrigin);
  if (!config) {
    return failTo("oauth_server_error");
  }

  // 1. Exchange authorization code directly with Google's token endpoint
  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: config.clientId,
      client_secret: config.clientSecret,
      redirect_uri: tx.redirectUri,
      grant_type: "authorization_code",
    }),
    cache: "no-store",
  });

  if (!tokenRes.ok) {
    console.error("[api/auth/google/callback] Google token exchange failed:", tokenRes.status);
    return failTo("oauth_failed");
  }

  const tokenData = (await tokenRes.json()) as GoogleTokenResponse;
  const idToken = tokenData.id_token;
  if (!idToken) {
    console.error("[api/auth/google/callback] Missing id_token from Google response");
    return failTo("oauth_failed");
  }

  // 2. Establish 100% Supabase Auth session cookies
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const supabaseKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_API_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

  const pendingCookies: Array<{
    name: string;
    value: string;
    options?: CookieOptions;
  }> = [];

  const supabase = createServerClient(supabaseUrl, supabaseKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        for (const item of cookiesToSet) {
          pendingCookies.push(item);
        }
      },
    },
  });

  let authUser: SupabaseAuthUser | null = null;

  // Primary path: native Supabase signInWithIdToken (verifies Google JWT + nonce)
  const { data: idTokenData, error: idTokenError } =
    await supabase.auth.signInWithIdToken({
      provider: "google",
      token: idToken,
      nonce: tx.rawNonce,
    });

  if (!idTokenError && idTokenData?.user) {
    authUser = idTokenData.user;
  } else {
    // Dual-brand fallback: supports a second portal Google Client ID (e.g.
    // JobSewa's own Google OAuth app) even before it is added to Supabase's
    // Authorized Client IDs list, after full Google tokeninfo + nonce check.
    console.warn(
      "[api/auth/google/callback] signInWithIdToken fallback:",
      idTokenError?.message || "no user",
    );

    const verified = await verifyGoogleIdTokenWithGoogle(
      idToken,
      config.clientId,
      sha256Hex(tx.rawNonce),
    );

    if (!verified || !verified.email) {
      return failTo("oauth_failed");
    }

    const email = verified.email.trim().toLowerCase();
    const displayName = (verified.name || email.split("@")[0] || "User").trim();
    const avatarUrl = verified.picture || null;
    const supabaseAdmin = getSupabaseAdmin();

    // Ensure the Supabase Auth user exists (O(1): generateLink resolves existing
    // users directly; createUser only runs when the email is brand new).
    let linkRes = await supabaseAdmin.auth.admin.generateLink({
      type: "magiclink",
      email,
    });

    if (linkRes.error || !linkRes.data?.properties?.hashed_token) {
      const created = await supabaseAdmin.auth.admin.createUser({
        email,
        email_confirm: true,
        user_metadata: {
          full_name: displayName,
          name: displayName,
          avatar_url: avatarUrl,
          picture: avatarUrl,
          role: tx.portal === "jobsewa" ? tx.role : undefined,
        },
      });

      if (created.error && !created.error.message.toLowerCase().includes("already")) {
        console.error("[api/auth/google/callback] createUser failed:", created.error.message);
        return failTo("oauth_server_error");
      }

      linkRes = await supabaseAdmin.auth.admin.generateLink({
        type: "magiclink",
        email,
      });
    } else if (linkRes.data.user) {
      const existingMeta = (linkRes.data.user.user_metadata || {}) as Record<
        string,
        unknown
      >;
      if (!existingMeta.avatar_url && avatarUrl) {
        await supabaseAdmin.auth.admin
          .updateUserById(linkRes.data.user.id, {
            user_metadata: {
              ...existingMeta,
              full_name: existingMeta.full_name || displayName,
              name: existingMeta.name || displayName,
              avatar_url: avatarUrl,
              picture: avatarUrl,
            },
          })
          .catch(() => null);
      }
    }

    const hashedToken = linkRes.data?.properties?.hashed_token;
    if (linkRes.error || !hashedToken) {
      console.error(
        "[api/auth/google/callback] generateLink failed:",
        linkRes.error?.message,
      );
      return failTo("oauth_server_error");
    }

    const { data: otpData, error: otpErr } = await supabase.auth.verifyOtp({
      token_hash: hashedToken,
      type: "magiclink",
    });

    if (otpErr || !otpData?.user) {
      console.error("[api/auth/google/callback] verifyOtp failed:", otpErr?.message);
      return failTo("oauth_server_error");
    }

    authUser = otpData.user;
  }

  // 3. Bridge unified identity (profiles + JobSewa users + user_capabilities)
  let identity;
  try {
    identity = await resolveUnifiedIdentity(
      authUser,
      tx.portal === "jobsewa" ? { signupRoleHint: tx.role } : undefined,
    );
    if (tx.portal === "jobsewa" && tx.role === "employer" && !identity.isEmployer) {
      await enableSelfServiceCapability(identity, "employer");
    }
  } catch (syncErr) {
    console.error("[api/auth/google/callback] Identity sync failed:", syncErr);
    return failTo("oauth_server_error");
  }

  // 4. Determine final redirect (same-origin or secure cross-domain SSO handoff)
  const returnHost = (() => {
    try {
      return new URL(safeReturnOrigin).host;
    } catch {
      return currentHost;
    }
  })();
  const targetIsStandaloneJobSewa = isJobSewaHost(returnHost);
  const finalNext =
    tx.portal === "jobsewa"
      ? withBasePath(toJobPath(tx.next, targetIsStandaloneJobSewa))
      : tx.next;

  let destinationUrl = `${currentOrigin}${finalNext}`;

  if (safeReturnOrigin.toLowerCase() !== currentOrigin.toLowerCase()) {
    try {
      const handoff = await createCrossDomainHandoff(
        identity,
        currentOrigin,
        safeReturnOrigin,
        finalNext,
      );
      destinationUrl = handoff.exchangeUrl;
    } catch (handoffErr) {
      console.error("[api/auth/google/callback] Cross-domain handoff failed:", handoffErr);
      destinationUrl = `${currentOrigin}${finalNext}`;
    }
  }

  const res = NextResponse.redirect(destinationUrl, 302);
  res.headers.set("Cache-Control", "no-store, no-cache, must-revalidate");
  res.headers.set("Referrer-Policy", "no-referrer");

  for (const { name, value, options } of pendingCookies) {
    res.cookies.set(name, value, options);
  }

  // Clean up temporary OAuth cookies & stale/legacy cookies
  res.cookies.delete({ name: GOOGLE_OAUTH_CSRF_COOKIE, path: "/" });
  res.cookies.delete({ name: "rs_signup_role", path: "/" });
  for (const legacy of ["session", "rs_persona", "rs_active_user_id"]) {
    res.cookies.delete({ name: legacy, path: "/" });
  }
  const currentRef = new URL(supabaseUrl).hostname.split(".")[0];
  for (const { name } of request.cookies.getAll()) {
    if (name.startsWith("sb-") && !name.startsWith(`sb-${currentRef}-`)) {
      res.cookies.delete({ name, path: "/" });
    }
  }

  if (tx.portal === "jobsewa") {
    res.cookies.set("jobsewa_workspace_mode", tx.role, {
      path: "/",
      sameSite: "lax",
      maxAge: 30 * 24 * 60 * 60,
    });
  }

  return res;
}
