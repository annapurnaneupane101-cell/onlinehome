import en from "./locales/en.json";
import ne from "./locales/ne.json";

export type Locale = "en" | "ne";
export const SUPPORTED_LOCALES: readonly Locale[] = ["ne", "en"] as const;
export const DEFAULT_LOCALE: Locale = "ne";

export const dictionaries = { en, ne } as const;
export type Dictionary = typeof en;

export function normalizeLocale(input?: string | null): Locale {
  if (!input) return DEFAULT_LOCALE;
  const lower = input.toLowerCase().trim();
  if (lower === "en" || lower.startsWith("en-") || lower.startsWith("en_")) {
    return "en";
  }
  if (
    lower === "ne" ||
    lower.startsWith("ne-") ||
    lower.startsWith("ne_") ||
    lower === "np" ||
    lower.startsWith("np-") ||
    lower.startsWith("np_")
  ) {
    return "ne";
  }
  return DEFAULT_LOCALE;
}

export function getDictionary(locale?: string | null): Dictionary {
  return dictionaries[normalizeLocale(locale)];
}

/**
 * Resolves a nested dot-path key (e.g. "maintenance.status.ASSIGNED") safely.
 */
export function translate(locale: Locale, key: string): string {
  const dict = dictionaries[locale] as Record<string, unknown>;
  const fallback = dictionaries.en as Record<string, unknown>;

  const resolve = (obj: Record<string, unknown>): string | null => {
    let curr: unknown = obj;
    for (const part of key.split(".")) {
      if (curr && typeof curr === "object" && part in (curr as Record<string, unknown>)) {
        curr = (curr as Record<string, unknown>)[part];
      } else {
        return null;
      }
    }
    return typeof curr === "string" ? curr : null;
  };

  return resolve(dict) ?? resolve(fallback) ?? key;
}

/**
 * Picks bilingual DB fields with automatic fallback (ne -> en -> primary).
 */
export function pickLocalized(
  enValue: string | null | undefined,
  neValue: string | null | undefined,
  locale: Locale,
): string {
  if (locale === "ne" && neValue && neValue.trim().length > 0) {
    return neValue;
  }
  return enValue ?? neValue ?? "";
}

export function formatNpr(amount: number | null | undefined, locale: Locale = "en"): string {
  if (amount === null || amount === undefined || Number.isNaN(amount)) {
    return locale === "ne" ? "आपसी सहमतिमा" : "Negotiable";
  }
  const formatted = new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
  return locale === "ne" ? `रु. ${formatted}` : `NPR ${formatted}`;
}
