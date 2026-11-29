import { normalizeLocale, type Locale } from "@onlinehome/i18n";

export const LOCALE_HEADER = "x-locale";
export const LOCALE_COOKIE = "NEXT_LOCALE";
export const WEB_DEFAULT_LOCALE: Locale = "en";

export function extractLocaleFromPath(pathname: string): {
  locale: Locale | null;
  strippedPath: string;
} {
  if (pathname === "/en" || pathname === "/en/") {
    return { locale: "en", strippedPath: "/" };
  }
  if (pathname.startsWith("/en/")) {
    return { locale: "en", strippedPath: pathname.slice(3) || "/" };
  }
  if (
    pathname === "/ne" ||
    pathname === "/ne/" ||
    pathname === "/np" ||
    pathname === "/np/"
  ) {
    return { locale: "ne", strippedPath: "/" };
  }
  if (pathname.startsWith("/ne/") || pathname.startsWith("/np/")) {
    return { locale: "ne", strippedPath: pathname.slice(3) || "/" };
  }
  return { locale: null, strippedPath: pathname };
}

/**
 * Normalizes internal app routes to clean, short prefixless URLs
 * (e.g. `/`, `/jobs`, `/services`, `/view-listing/303`).
 * Language preference is persisted via the `NEXT_LOCALE` cookie and
 * can also be switched anytime via `/np` or `/en`.
 */
export function withLocalePrefix(path: string, _locale?: Locale): string {
  if (!path) return "/";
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
  const queryIdx = normalized.search(/[?#]/);
  const pathPart = queryIdx === -1 ? normalized : normalized.slice(0, queryIdx);
  const suffix = queryIdx === -1 ? "" : normalized.slice(queryIdx);
  const { strippedPath } = extractLocaleFromPath(pathPart);
  return `${strippedPath}${suffix}`;
}

export function resolveLocaleSafe(input?: string | null): Locale {
  if (!input || !input.trim()) return WEB_DEFAULT_LOCALE;
  return normalizeLocale(input);
}
