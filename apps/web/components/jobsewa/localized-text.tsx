"use client";

import { useLocale } from "@/contexts/LocaleContext";

/**
 * Reactive translated text node for Server Component pages so switching
 * नेपाली | EN in the navbar updates headings and CTAs immediately (0ms)
 * without waiting for a server round-trip.
 */
export function LocalizedText({ k }: { k: string }) {
  const { t } = useLocale();
  return <>{t(k)}</>;
}
