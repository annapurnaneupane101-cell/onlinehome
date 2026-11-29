import "server-only";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import {
  PORTAL_DOMAIN_HEADER,
  getExternalJobSewaOrigin,
  isJobSewaHost,
  toJobPath,
} from "@/lib/jobsewa/routes";
import { withLocalePrefix } from "@/lib/locale";
import { getServerLocale } from "@/lib/locale-server";

/**
 * Detects on the server whether the current request arrived via `jobsewa.org`
 * (or `jobsewa.localhost`).
 */
export async function isJobSewaDomainRequest(): Promise<boolean> {
  try {
    const h = await headers();
    if (h.get(PORTAL_DOMAIN_HEADER) === "jobsewa") return true;
    const host = h.get("x-forwarded-host") || h.get("host");
    return isJobSewaHost(host);
  } catch {
    return false;
  }
}

/**
 * Converts a JobSewa path into the clean domain-appropriate href on the server.
 */
export async function getJobHref(path: string): Promise<string> {
  const [isStandalone, locale] = await Promise.all([
    isJobSewaDomainRequest(),
    getServerLocale(),
  ]);
  return withLocalePrefix(toJobPath(path, isStandalone), locale);
}

/**
 * Domain-aware server `redirect()` for JobSewa pages and Server Actions.
 */
export async function jobRedirect(path: string): Promise<never> {
  const target = await getJobHref(path);
  redirect(target);
}

/**
 * Resolves the canonical origin for JobSewa links in emails, push notifications, and SEO.
 */
export function getJobSewaCanonicalOrigin(): string {
  const external = getExternalJobSewaOrigin();
  if (external) return external;
  const siteUrl = (
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.NEXT_PUBLIC_DOMAIN_URL ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "")
  ).replace(/\/+$/, "");
  return siteUrl || "https://onlinehome.com.np";
}
