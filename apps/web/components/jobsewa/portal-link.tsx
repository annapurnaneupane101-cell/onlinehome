"use client";

import React, { createContext, useContext, useCallback } from "react";
import Link, { type LinkProps } from "next/link";
import { isJobSewaHost, toJobPath } from "@/lib/jobsewa/routes";
import { withLocalePrefix } from "@/lib/locale";
import { useLocale } from "@/contexts/LocaleContext";

const JobSewaDomainContext = createContext<boolean | null>(null);

export function JobSewaDomainProvider({
  isStandaloneDomain,
  children,
}: {
  isStandaloneDomain: boolean;
  children: React.ReactNode;
}) {
  return (
    <JobSewaDomainContext.Provider value={isStandaloneDomain}>
      {children}
    </JobSewaDomainContext.Provider>
  );
}

export function useIsJobSewaDomain(): boolean {
  const ctx = useContext(JobSewaDomainContext);
  if (ctx !== null) return ctx;
  if (typeof window !== "undefined") {
    return isJobSewaHost(window.location.hostname);
  }
  return false;
}

export function useJobPath(): (path: string) => string {
  const isStandalone = useIsJobSewaDomain();
  const { locale } = useLocale();
  return useCallback(
    (path: string) => {
      const domainPath = toJobPath(path, isStandalone);
      return withLocalePrefix(domainPath, locale);
    },
    [isStandalone, locale],
  );
}

type JobLinkProps = Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, keyof LinkProps> &
  LinkProps & {
    children?: React.ReactNode;
  };

/**
 * Domain- & Locale-aware Link for JobSewa:
 * Automatically emits `/{locale}/browse`, `/{locale}/hire` on `jobsewa.org`
 * and `/{locale}/jobs/browse`, `/{locale}/jobs/hire` on `onlinehome.com.np`.
 */
export function JobLink({ href, ...rest }: JobLinkProps) {
  const resolveJobPath = useJobPath();
  const resolvedHref = typeof href === "string" ? resolveJobPath(href) : href;
  return <Link href={resolvedHref} {...rest} />;
}
