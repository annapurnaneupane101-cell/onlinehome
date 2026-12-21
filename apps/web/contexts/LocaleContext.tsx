"use client";

import React, {
  createContext,
  useContext,
  useMemo,
  useCallback,
  useState,
  useEffect,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  getDictionary,
  translate,
  type Dictionary,
  type Locale,
} from "@onlinehome/i18n";
import {
  LOCALE_COOKIE,
  WEB_DEFAULT_LOCALE,
  extractLocaleFromPath,
  withLocalePrefix,
} from "@/lib/locale";

interface LocaleContextValue {
  locale: Locale;
  dict: Dictionary;
  t: (key: string) => string;
  localizePath: (path: string) => string;
  switchLocale: (next: Locale) => void;
  applyAutoLocale: (next: Locale) => void;
}

const LocaleContext = createContext<LocaleContextValue | null>(null);

export function LocaleProvider({
  initialLocale,
  children,
}: {
  initialLocale: Locale;
  children: React.ReactNode;
}) {
  const pathname = usePathname() || "/";
  const router = useRouter();
  const [locale, setLocale] = useState<Locale>(initialLocale);

  useEffect(() => {
    setLocale(initialLocale);
  }, [initialLocale]);

  const dict = useMemo(() => getDictionary(locale), [locale]);

  const t = useCallback((key: string) => translate(locale, key), [locale]);

  const localizePath = useCallback(
    (path: string) => withLocalePrefix(path, locale),
    [locale],
  );

  const switchLocale = useCallback(
    (next: Locale) => {
      setLocale(next);
      if (typeof document !== "undefined") {
        document.cookie = `${LOCALE_COOKIE}=${next}; path=/; max-age=31536000; SameSite=Lax`;
        document.documentElement.lang = next;
      }
      const { locale: urlLocale, strippedPath } = extractLocaleFromPath(pathname);
      if (urlLocale) {
        const search = typeof window !== "undefined" ? window.location.search : "";
        router.replace(`${strippedPath}${search}`);
      }
      router.refresh();
    },
    [pathname, router],
  );

  const applyAutoLocale = useCallback((next: Locale) => {
    setLocale(next);
    if (typeof document !== "undefined") {
      document.documentElement.lang = next;
    }
  }, []);

  const value = useMemo<LocaleContextValue>(
    () => ({ locale, dict, t, localizePath, switchLocale, applyAutoLocale }),
    [applyAutoLocale, dict, locale, localizePath, switchLocale, t],
  );

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocale(): LocaleContextValue {
  const ctx = useContext(LocaleContext);
  if (!ctx) {
    const dict = getDictionary(WEB_DEFAULT_LOCALE);
    return {
      locale: WEB_DEFAULT_LOCALE,
      dict,
      t: (key: string) => translate(WEB_DEFAULT_LOCALE, key),
      localizePath: (path: string) => withLocalePrefix(path, WEB_DEFAULT_LOCALE),
      switchLocale: () => {},
      applyAutoLocale: () => {},
    };
  }
  return ctx;
}
