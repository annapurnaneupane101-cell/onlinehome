import crypto from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { isJobSewaHost, toJobPath } from "@/lib/jobsewa/routes";
import { withBasePath } from "@/lib/jobsewa/utils";
import {
  GOOGLE_OAUTH_CSRF_COOKIE,
  buildGoogleAuthorizeUrl,
  createOAuthState,
  getRequestOrigin,
  resolveGoogleOAuthConfig,
  sanitizeNextPath,
  sha256Hex,
  type OAuthPortal,
  type OAuthRole,
} from "@/lib/auth/google-oauth";

export const dynamic = "force-dynamic";

/**
 * GET /api/auth/google/start?portal=onlinehome|jobsewa&next=/...&role=applicant|employer
 *
 * Starts portal-branded Google OAuth directly against Google using our own
 * domain's callback URL (`onlinehome.com.np` or `jobsewa.org`) so the Google
 * consent screen displays the active brand domain instead of `*.supabase.co`.
 *
 * Falls back transparently to Supabase's hosted Google OAuth flow when
 * direct Google OAuth client credentials are not yet configured in env.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const host =
    request.headers.get("x-forwarded-host") ||
    request.headers.get("host") ||
    "";
  const currentOrigin = getRequestOrigin(request);
  const isStandaloneJobSewa = isJobSewaHost(host);

  const rawPortal = (searchParams.get("portal") || "").trim().toLowerCase();
  const rawNext = searchParams.get("next");
  const inferredJobSewa =
    isStandaloneJobSewa ||
    rawPortal === "jobsewa" ||
    Boolean(rawNext && (rawNext === "/jobs" || rawNext.startsWith("/jobs/")));

  const portal: OAuthPortal =
    rawPortal === "onlinehome"
      ? "onlinehome"
      : rawPortal === "jobsewa" || inferredJobSewa
        ? "jobsewa"
        : "onlinehome";

  const role: OAuthRole =
    searchParams.get("role") === "employer" ? "employer" : "applicant";

  const defaultNext =
    portal === "jobsewa" ? toJobPath("/jobs", isStandaloneJobSewa) : "/";
  const safeNext = sanitizeNextPath(rawNext, defaultNext);

  const config = resolveGoogleOAuthConfig(portal, currentOrigin);

  if (config) {
    const rawNonce = crypto.randomBytes(32).toString("base64url");
    const csrfId = crypto.randomBytes(16).toString("base64url");
    const hashedNonce = sha256Hex(rawNonce);

    const state = createOAuthState({
      portal,
      next: safeNext,
      role,
      returnOrigin: currentOrigin,
      redirectUri: config.redirectUri,
      rawNonce,
      csrfId,
    });

    const authorizeUrl = buildGoogleAuthorizeUrl({
      clientId: config.clientId,
      redirectUri: config.redirectUri,
      state,
      hashedNonce,
    });

    const res = NextResponse.redirect(authorizeUrl, 302);
    res.headers.set("Cache-Control", "no-store, no-cache, must-revalidate");
    res.cookies.set(GOOGLE_OAUTH_CSRF_COOKIE, csrfId, {
      httpOnly: true,
      sameSite: "lax",
      secure: currentOrigin.startsWith("https://"),
      path: "/",
      maxAge: 600,
    });
    if (portal === "jobsewa") {
      res.cookies.set("rs_signup_role", role, {
        httpOnly: false,
        sameSite: "lax",
        secure: currentOrigin.startsWith("https://"),
        path: "/",
        maxAge: 600,
      });
    }
    return res;
  }

  // Fallback: Supabase hosted OAuth (keeps sign-in working before direct
  // Google Cloud Console redirect URIs and portal Client IDs are added).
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

  const fallbackCallback =
    portal === "jobsewa"
      ? `${currentOrigin}${withBasePath(toJobPath("/jobs/auth/callback", isStandaloneJobSewa))}?next=${encodeURIComponent(toJobPath(safeNext, isStandaloneJobSewa))}`
      : `${currentOrigin}/api/auth/callback?next=${encodeURIComponent(safeNext)}`;

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: fallbackCallback,
      skipBrowserRedirect: true,
      queryParams: { prompt: "select_account" },
    },
  });

  if (error || !data?.url) {
    const loginPath =
      portal === "jobsewa"
        ? withBasePath(toJobPath("/jobs/login?error=oauth_failed", isStandaloneJobSewa))
        : "/login?error=oauth_failed";
    return NextResponse.redirect(`${currentOrigin}${loginPath}`, 302);
  }

  const res = NextResponse.redirect(data.url, 302);
  res.headers.set("Cache-Control", "no-store, no-cache, must-revalidate");
  for (const { name, value, options } of pendingCookies) {
    res.cookies.set(name, value, options);
  }
  if (portal === "jobsewa") {
    res.cookies.set("rs_signup_role", role, {
      httpOnly: false,
      sameSite: "lax",
      secure: currentOrigin.startsWith("https://"),
      path: "/",
      maxAge: 600,
    });
  }
  return res;
}
