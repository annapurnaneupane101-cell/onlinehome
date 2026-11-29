import "server-only";
import { cookies, headers } from "next/headers";
import type { Locale } from "@onlinehome/i18n";
import {
  LOCALE_COOKIE,
  LOCALE_HEADER,
  WEB_DEFAULT_LOCALE,
  resolveLocaleSafe,
} from "./locale";

export async function getServerLocale(): Promise<Locale> {
  try {
    const h = await headers();
    const fromHeader = h.get(LOCALE_HEADER);
    if (fromHeader) return resolveLocaleSafe(fromHeader);

    const c = await cookies();
    const fromCookie = c.get(LOCALE_COOKIE)?.value;
    if (fromCookie) return resolveLocaleSafe(fromCookie);
  } catch {
    // Fallback during static generation
  }
  return WEB_DEFAULT_LOCALE;
}
