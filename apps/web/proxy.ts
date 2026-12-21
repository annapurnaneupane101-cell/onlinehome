import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import {
  PORTAL_DOMAIN_HEADER,
  getExternalJobSewaOrigin,
  isJobSewaHost,
  stripJobsPrefix,
} from "@/lib/jobsewa/routes";
import {
  LOCALE_COOKIE,
  LOCALE_HEADER,
  extractLocaleFromPath,
  resolveLocaleSafe,
} from "@/lib/locale";

const REWRITE_NONCE_HEADER = "x-oh-rewrite-nonce";
const REWRITE_NONCE =
  process.env.NEXTAUTH_SECRET ||
  process.env.CRON_SECRET ||
  "oh-internal-rewrite-v1";

function setCommonHeaders(res: NextResponse) {
  res.headers.set("X-Content-Type-Options", "nosniff");
  res.headers.set("X-Frame-Options", "DENY");
  res.headers.set("X-XSS-Protection", "1; mode=block");
  res.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  return res;
}

const UNLOCALIZED_PREFIXES = [
  "/api/",
  "/_next/",
  "/icons/",
  "/payments/",
  "/seed-assets/",
  "/assets/",
  "/manifest.webmanifest",
  "/robots.txt",
  "/sitemap.xml",
  "/sw.js",
  "/favicon.ico",
  "/offline",
];

function isBypassedPath(pathname: string): boolean {
  if (UNLOCALIZED_PREFIXES.some((p) => pathname === p || pathname.startsWith(p))) {
    return true;
  }
  return /\.(js|css|png|jpg|jpeg|gif|ico|svg|woff2?|ttf|eot|webp|avif|webmanifest|json|txt|xml|map)$/i.test(
    pathname,
  );
}

export async function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const host = (req.headers.get("x-forwarded-host") || req.headers.get("host") || "")
    .toLowerCase()
    .split(":")[0];

  const isAPI = pathname.startsWith("/api/");
  const isJobSewaDomain = isJobSewaHost(host);
  const requestHeaders = new Headers(req.headers);

  // If this is an internal Next.js 16 rewrite pass already authorized & localized by proxy.ts,
  // pass through preserving its x-locale & x-portal-domain headers without re-redirecting.
  if (req.headers.get(REWRITE_NONCE_HEADER) === REWRITE_NONCE) {
    requestHeaders.delete(REWRITE_NONCE_HEADER);
    return setCommonHeaders(NextResponse.next({ request: { headers: requestHeaders } }));
  }

  // ---------- 0a. Canonical Host Redirect (onlinehome.com.np apex) ----------
  // Note: jobsewa.org apex <-> www redirect is managed by Vercel Domains so we
  // never conflict with Vercel's domain redirect setting.
  if (
    host === "www.onlinehome.com.np" &&
    !isAPI &&
    (req.method === "GET" || req.method === "HEAD")
  ) {
    return setCommonHeaders(
      NextResponse.redirect(`https://onlinehome.com.np${pathname}${search}`, 308),
    );
  }

  requestHeaders.set(PORTAL_DOMAIN_HEADER, isJobSewaDomain ? "jobsewa" : "onlinehome");

  // ---------- 0b. Bypass static assets & /api/* routes ----------
  if (isBypassedPath(pathname)) {
    const res = setCommonHeaders(NextResponse.next({ request: { headers: requestHeaders } }));
    if (pathname === "/sw.js") {
      res.headers.set("Cache-Control", "no-cache, no-store, must-revalidate");
    } else if (isAPI) {
      res.headers.set("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
    } else if (
      pathname !== "/manifest.webmanifest" &&
      pathname !== "/robots.txt" &&
      pathname !== "/sitemap.xml"
    ) {
      res.headers.set("Cache-Control", "public, max-age=31536000, immutable");
    }
    return res;
  }

  // ---------- 1. Clean Prefixless URLs + /np, /ne, /en Language Switch Redirects ----------
  const { locale: urlLocale, strippedPath } = extractLocaleFromPath(pathname);

  const isOAuthCallback =
    strippedPath === "/auth/callback" ||
    strippedPath === "/jobs/auth/callback" ||
    pathname === "/auth/callback" ||
    pathname === "/jobs/auth/callback";

  // Visiting /np, /ne, /en (or legacy /en/jobs, /ne/view-listing/303) sets NEXT_LOCALE
  // and redirects (307, no-store) to the clean short URL without a locale prefix.
  if (urlLocale && !isOAuthCallback) {
    const redirectUrl = req.nextUrl.clone();
    let cleanTarget = strippedPath;
    if (isJobSewaDomain && (cleanTarget === "/jobs" || cleanTarget.startsWith("/jobs/"))) {
      cleanTarget = stripJobsPrefix(cleanTarget);
    }
    redirectUrl.pathname = cleanTarget;
    const res = setCommonHeaders(NextResponse.redirect(redirectUrl, 307));
    res.cookies.set(LOCALE_COOKIE, urlLocale, {
      path: "/",
      sameSite: "lax",
      maxAge: 31536000,
    });
    res.headers.set("Cache-Control", "no-store, no-cache, must-revalidate");
    return res;
  }

  const cookieLocale = req.cookies.get(LOCALE_COOKIE)?.value;
  const isMistriSewaPath =
    !isJobSewaDomain &&
    (pathname === "/mistri-sewa" ||
      pathname.startsWith("/mistri-sewa/") ||
      pathname === "/services" ||
      pathname.startsWith("/services/"));

  let activeLocale = resolveLocaleSafe(cookieLocale);
  if (!cookieLocale && isMistriSewaPath) {
    const rawCountry =
      req.headers.get("x-vercel-ip-country") ||
      req.headers.get("cf-ipcountry") ||
      req.headers.get("x-country-code") ||
      "";
    const country = rawCountry.trim().toUpperCase();
    if (/^[A-Z]{2}$/.test(country) && country !== "XX") {
      // Mistri Sewa defaults to Nepali inside Nepal (NP) and English outside Nepal
      activeLocale = country === "NP" ? "ne" : "en";
    } else {
      const acceptLang = (req.headers.get("accept-language") || "").toLowerCase();
      activeLocale = acceptLang.includes("ne") ? "ne" : "en";
    }
  }
  requestHeaders.set(LOCALE_HEADER, activeLocale);

  // ---------- 2. Standalone Domain Router: jobsewa.org/* <-> /jobs/* ----------
  if (isJobSewaDomain) {
    if (pathname === "/jobs" || pathname.startsWith("/jobs/")) {
      const cleanUrl = req.nextUrl.clone();
      cleanUrl.pathname = stripJobsPrefix(pathname);
      return setCommonHeaders(NextResponse.redirect(cleanUrl, 308));
    }

    const rewriteUrl = req.nextUrl.clone();
    rewriteUrl.pathname = pathname === "/" ? "/jobs" : `/jobs${pathname}`;
    requestHeaders.set(REWRITE_NONCE_HEADER, REWRITE_NONCE);
    const res = setCommonHeaders(
      NextResponse.rewrite(rewriteUrl, { request: { headers: requestHeaders } }),
    );
    if (
      pathname.startsWith("/login") ||
      pathname.startsWith("/register") ||
      pathname.startsWith("/auth/")
    ) {
      res.headers.set("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
    }
    return res;
  }

  // ---------- 3a. Canonical Mistri Sewa Route: /services -> /mistri-sewa ----------
  if (
    !isJobSewaDomain &&
    (pathname === "/services" || pathname === "/services/") &&
    (req.method === "GET" || req.method === "HEAD")
  ) {
    const redirectUrl = req.nextUrl.clone();
    redirectUrl.pathname = "/mistri-sewa";
    return setCommonHeaders(NextResponse.redirect(redirectUrl, 308));
  }

  // ---------- 3. Auto-Cutover: onlinehome.com.np/jobs/* -> https://jobsewa.org/* ----------
  const externalOrigin = getExternalJobSewaOrigin();
  if (externalOrigin && (pathname === "/jobs" || pathname.startsWith("/jobs/"))) {
    try {
      const externalHost = new URL(externalOrigin).hostname.toLowerCase();
      if (host !== externalHost) {
        const barePath = stripJobsPrefix(pathname);
        return setCommonHeaders(
          NextResponse.redirect(`${externalOrigin}${barePath}${search}`, 308),
        );
      }
    } catch {
      // Ignore malformed NEXT_PUBLIC_JOBSEWA_URL
    }
  }

  // ---------- 4. Unified Supabase Auth Guard for /agent/* ----------
  const isAgentArea = pathname === "/agent" || pathname.startsWith("/agent/");
  const isAgentLogin = pathname === "/login/agent";

  if (isAgentArea && !isAgentLogin) {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey =
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_API_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    let isSignedIn = false;
    if (supabaseUrl && supabaseKey) {
      const supabase = createServerClient(supabaseUrl, supabaseKey, {
        cookies: {
          getAll() {
            return req.cookies.getAll();
          },
          setAll() {
            // Read-only guard check in proxy
          },
        },
      });
      const { data } = await supabase.auth.getUser().catch(() => ({ data: { user: null } }));
      isSignedIn = Boolean(data?.user);
    }

    if (!isSignedIn) {
      const loginUrl = new URL("/login/agent", req.url);
      loginUrl.searchParams.set("redirectTo", pathname + search);
      return setCommonHeaders(NextResponse.redirect(loginUrl));
    }
  }

  // ---------- 5. Serve Clean URL Directly With Active Locale Header ----------
  const res = setCommonHeaders(NextResponse.next({ request: { headers: requestHeaders } }));

  if (
    isAgentArea ||
    pathname.startsWith("/auth/") ||
    pathname.startsWith("/login") ||
    pathname.startsWith("/signup") ||
    pathname.startsWith("/jobs/login") ||
    pathname.startsWith("/jobs/register") ||
    pathname.startsWith("/jobs/auth/")
  ) {
    res.headers.set("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
    res.headers.set("Pragma", "no-cache");
    res.headers.set("Expires", "0");
  }

  return res;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
