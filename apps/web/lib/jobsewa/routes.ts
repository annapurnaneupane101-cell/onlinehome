/**
 * Isomorphic JobSewa domain & route helpers.
 *
 * Works identically whether JobSewa is served at:
 *  - `onlinehome.com.np/jobs/*` (embedded portal mode, `isStandaloneDomain = false`)
 *  - `jobsewa.org/*` (standalone custom domain mode, `isStandaloneDomain = true`)
 */

export const PORTAL_DOMAIN_HEADER = "x-portal-domain";

/**
 * When deployed as a dedicated JobSewa-only instance (e.g. Vercel project for
 * `jobsewa.org`), setting `NEXT_PUBLIC_PORTAL_MODE=jobsewa` ensures even
 * `*.vercel.app` preview URLs serve ONLY JobSewa.
 */
export function isJobSewaPortalMode(): boolean {
  return (process.env.NEXT_PUBLIC_PORTAL_MODE || "").trim().toLowerCase() === "jobsewa";
}

export function isJobSewaHost(rawHost?: string | null): boolean {
  if (isJobSewaPortalMode()) return true;
  if (!rawHost) return false;
  const host = rawHost.toLowerCase().trim().split(":")[0];
  return (
    host === "jobsewa.org" ||
    host === "www.jobsewa.org" ||
    host.endsWith(".jobsewa.org") ||
    host === "jobsewa.localhost"
  );
}

/**
 * Returns the configured external JobSewa origin (e.g. `https://jobsewa.org`)
 * if `NEXT_PUBLIC_JOBSEWA_URL` points to an external domain; otherwise `null`.
 */
export function getExternalJobSewaOrigin(): string | null {
  const raw = (process.env.NEXT_PUBLIC_JOBSEWA_URL || "").trim();
  if (!raw || (!raw.startsWith("http://") && !raw.startsWith("https://"))) {
    return null;
  }
  return raw.replace(/\/+$/, "");
}

/**
 * Strips the leading `/jobs` prefix from a JobSewa path (preserving query/hash).
 * Examples:
 *  - `/jobs` -> `/`
 *  - `/jobs/` -> `/`
 *  - `/jobs?loc=ktm` -> `/?loc=ktm`
 *  - `/jobs#our-employers` -> `/#our-employers`
 *  - `/jobs/browse?page=2` -> `/browse?page=2`
 */
export function stripJobsPrefix(path: string): string {
  if (!path) return "/";
  if (path === "/jobs" || path === "/jobs/") return "/";
  if (path.startsWith("/jobs/")) return path.slice(5) || "/";
  if (path.startsWith("/jobs?") || path.startsWith("/jobs#")) {
    return `/${path.slice(5)}`;
  }
  return path;
}

/**
 * Normalizes any JobSewa route for the active domain:
 *  - On `jobsewa.org` (`isStandaloneDomain = true`): `/jobs/browse` -> `/browse`, `/jobs` -> `/`
 *  - On `onlinehome.com.np` (`isStandaloneDomain = false`): `/browse` -> `/jobs/browse`, `/` -> `/jobs`
 *
 * Non-JobSewa paths (external URLs, `/api/...`, `#hash`, `mailto:`, `tel:`) are returned untouched.
 */
export function toJobPath(path: string, isStandaloneDomain: boolean): string {
  if (!path) return isStandaloneDomain ? "/" : "/jobs";
  if (
    path.startsWith("http://") ||
    path.startsWith("https://") ||
    path.startsWith("mailto:") ||
    path.startsWith("tel:") ||
    path.startsWith("#") ||
    path.startsWith("//") ||
    path.startsWith("/api/")
  ) {
    return path;
  }

  const normalized = path.startsWith("/") ? path : `/${path}`;
  const bare = stripJobsPrefix(normalized);

  if (isStandaloneDomain) {
    return bare;
  }

  if (bare === "/") return "/jobs";
  if (bare.startsWith("/?") || bare.startsWith("/#")) {
    return `/jobs${bare.slice(1)}`;
  }
  return `/jobs${bare}`;
}

/**
 * Compares `pathname` and `href` domain-agnostically (stripping `/jobs` from both)
 * so active nav/sidebar items highlight identically on `onlinehome.com.np/jobs/*`
 * and `jobsewa.org/*`.
 */
export function isActiveJobPath(
  pathname: string,
  href: string,
  exact = false,
): boolean {
  const clean = (url: string) => {
    const noQuery = url.split("?")[0].split("#")[0];
    const bare = stripJobsPrefix(noQuery);
    if (bare.length > 1 && bare.endsWith("/")) return bare.slice(0, -1);
    return bare;
  };
  const current = clean(pathname);
  const target = clean(href);
  if (exact) return current === target;
  return current === target || current.startsWith(`${target}/`);
}
