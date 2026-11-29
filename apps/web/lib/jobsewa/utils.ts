import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { isActiveJobPath } from "@/lib/jobsewa/routes";

export const JOBSEWA_BASE_PATH = (
  process.env.NEXT_PUBLIC_JOBSEWA_BASE_PATH ?? ""
).replace(/\/+$/, "");

/**
 * Prepends `JOBSEWA_BASE_PATH` to root-relative paths (`/foo`) so public assets,
 * raw `fetch("/api/...")` calls, and OAuth callbacks resolve cleanly in Next.js Multi-Zones
 * while remaining a zero-change no-op when `NEXT_PUBLIC_JOBSEWA_BASE_PATH=""` (e.g. jobsewa.org).
 */
export function withBasePath(path: string): string {
  if (!path) return JOBSEWA_BASE_PATH || "/";
  if (!path.startsWith("/") || path.startsWith("//")) return path;
  if (!JOBSEWA_BASE_PATH) return path;
  if (
    path === JOBSEWA_BASE_PATH ||
    path.startsWith(`${JOBSEWA_BASE_PATH}/`)
  ) {
    return path;
  }
  return path === "/" ? JOBSEWA_BASE_PATH : `${JOBSEWA_BASE_PATH}${path}`;
}

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const normalizePath = (url: string): string => {
  const clean = url.split("?")[0].split("#")[0];
  if (clean.length > 1 && clean.endsWith("/")) {
    return clean.slice(0, -1);
  }
  return clean;
};

export const isActiveLink = (
  pathname: string,
  href: string,
  exact = false,
): boolean => isActiveJobPath(pathname, href, exact);

/**
 * Duplicates a list enough times for a seamless 50% CSS marquee track.
 */
export function buildMarqueeTrack<T>(items: T[], minHalfCount = 8): T[] {
  if (items.length === 0) return [];
  const half: T[] = [];
  while (half.length < minHalfCount) {
    half.push(...items);
  }
  return [...half, ...half];
}

/**
 * Validates that a candidate image URL is safe for Next.js <Image src={...} />
 * (must be a root-relative "/..." path, data:image/* URI, or valid http(s) URL).
 */
export function sanitizeImageSrc(raw?: string | null): string | null {
  if (!raw || typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed === "null" || trimmed === "undefined") return null;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return withBasePath(trimmed);
  if (trimmed.startsWith("data:image/")) return trimmed;
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    try {
      new URL(trimmed);
      return trimmed;
    } catch {
      return null;
    }
  }
  return null;
}
