"use client";

import React from "react";
import Link from "next/link";
import {
  HomeIcon,
  BriefcaseIcon,
  WrenchScrewdriverIcon,
  ArrowRightIcon,
} from "@heroicons/react/24/outline";
import { useLocale } from "@/contexts/LocaleContext";
import PortalHandoffLink from "@/components/PortalHandoffLink";

export default function HomePortalSwitcher() {
  const { dict, localizePath } = useLocale();

  const scrollToProperties = () => {
    const el = document.getElementById("property-listings");
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <section
      aria-label="Choose Properties, Home Maintenance, or Jobs"
      className="pt-6 sm:pt-7 pb-6 px-3 sm:px-6 bg-gradient-to-r from-emerald-950 via-slate-900 to-[#0d3056] border-b border-white/10"
    >
      <div className="max-w-6xl mx-auto">
        <p className="text-center text-sm sm:text-base font-extrabold uppercase tracking-[0.14em] text-emerald-200/95 mb-4">
          {dict.switcher.heading}
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 sm:gap-5 max-w-6xl mx-auto items-stretch">
          {/* Card 1 — Properties */}
          <button
            type="button"
            onClick={scrollToProperties}
            className="group relative flex flex-col justify-between rounded-2xl bg-white/10 hover:bg-white/15 p-5 sm:p-6 text-left ring-2 ring-emerald-400 shadow-lg shadow-emerald-950/40 transition-all duration-200 hover:-translate-y-0.5 cursor-pointer h-full"
          >
            <div className="flex items-start justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 shadow-inner">
                  <HomeIcon className="h-7 w-7" />
                </div>
                <div className="min-w-0">
                  <span className="inline-block text-xs font-bold uppercase tracking-wider text-emerald-300">
                    {dict.brand.onlinehome}
                  </span>
                  <h2 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight leading-tight">
                    {dict.switcher.propertiesTitle}
                  </h2>
                </div>
              </div>
              <span className="inline-flex items-center rounded-full bg-emerald-400/20 px-3 py-1 text-xs font-bold text-emerald-200 shrink-0">
                {dict.switcher.propertiesBadge}
              </span>
            </div>

            <div className="my-3.5 h-1 w-full rounded-full bg-gradient-to-r from-emerald-400 via-teal-400 to-emerald-300/30" />

            <div className="flex items-center justify-between gap-2">
              <p className="text-sm sm:text-base font-semibold text-emerald-100/95">
                {dict.switcher.propertiesSubtitle}
              </p>
              <ArrowRightIcon className="h-5 w-5 text-emerald-300 shrink-0 transition-transform group-hover:translate-x-1" />
            </div>
          </button>

          {/* Card 2 — Home Maintenance */}
          <Link
            href={localizePath("/services")}
            className="group relative flex flex-col justify-between rounded-2xl bg-white/10 hover:bg-white/15 p-5 sm:p-6 text-left ring-1 ring-white/25 hover:ring-cyan-400 shadow-lg shadow-slate-950/40 transition-all duration-200 hover:-translate-y-0.5 h-full"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl bg-cyan-400/20 border border-cyan-300/40 text-cyan-300 shadow-inner">
                  <WrenchScrewdriverIcon className="h-7 w-7" />
                </div>
                <div className="min-w-0">
                  <span className="inline-block text-xs font-bold uppercase tracking-wider text-cyan-300">
                    {dict.brand.onlinehome}
                  </span>
                  <h2 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight leading-tight">
                    {dict.switcher.maintenanceTitle}
                  </h2>
                </div>
              </div>
              {dict.switcher.maintenanceBadge ? (
                <span className="inline-flex items-center rounded-full bg-cyan-400/20 px-3 py-1 text-xs font-bold text-cyan-200 shrink-0">
                  {dict.switcher.maintenanceBadge}
                </span>
              ) : null}
            </div>

            <div className="my-3.5 h-1 w-full rounded-full bg-gradient-to-r from-cyan-400 via-sky-400 to-cyan-300/30" />

            <div className="flex items-center justify-between gap-2">
              <p className="text-sm sm:text-base font-semibold text-cyan-100/95">
                {dict.switcher.maintenanceSubtitle}
              </p>
              <ArrowRightIcon className="h-5 w-5 text-cyan-300 shrink-0 transition-transform group-hover:translate-x-1" />
            </div>
          </Link>

          {/* Card 3 — JobSewa (Cross-Domain SSO Handoff enabled!) */}
          <PortalHandoffLink
            targetPath="/"
            className="group relative flex flex-col justify-between rounded-2xl bg-white/10 hover:bg-white/15 p-5 sm:p-6 text-left ring-1 ring-white/25 hover:ring-amber-400 shadow-lg shadow-slate-950/40 transition-all duration-200 hover:-translate-y-0.5 h-full"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl bg-amber-400/20 border border-amber-300/40 text-amber-300 shadow-inner">
                  <BriefcaseIcon className="h-7 w-7" />
                </div>
                <div className="min-w-0">
                  <span className="inline-block text-xs font-bold uppercase tracking-wider text-amber-300">
                    {dict.brand.jobsewa}
                  </span>
                  <h2 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight leading-tight">
                    {dict.switcher.jobsTitle}
                  </h2>
                </div>
              </div>
              <span className="inline-flex items-center rounded-full bg-amber-400/20 px-3 py-1 text-xs font-bold text-amber-200 shrink-0">
                {dict.switcher.jobsBadge}
              </span>
            </div>

            <div className="my-3.5 h-1 w-full rounded-full bg-gradient-to-r from-amber-400 via-sky-400 to-blue-400/30" />

            <div className="flex items-center justify-between gap-2">
              <p className="text-sm sm:text-base font-semibold text-blue-100/95">
                {dict.switcher.jobsSubtitle}
              </p>
              <ArrowRightIcon className="h-5 w-5 text-amber-300 shrink-0 transition-transform group-hover:translate-x-1" />
            </div>
          </PortalHandoffLink>
        </div>
      </div>
    </section>
  );
}
