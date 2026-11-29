"use client";

import { JobLink as Link } from "@/components/jobsewa/portal-link";
import Image from "next/image";
import { ArrowRight, Building2 } from "lucide-react";
import type { CSSProperties } from "react";
import type { HomeEmployerItem } from "@/actions/jobs";
import { buildMarqueeTrack, sanitizeImageSrc } from "@/lib/jobsewa/utils";
import { localizeJobLocation } from "@/lib/jobsewa/localize-job";
import { useLocale } from "@/contexts/LocaleContext";

interface EmployersMarqueeProps {
  employers: HomeEmployerItem[];
}

export function EmployersMarquee({ employers }: EmployersMarqueeProps) {
  const { locale, dict } = useLocale();
  if (employers.length === 0) return null;

  const trackItems = buildMarqueeTrack(employers, 8);

  return (
    <section
      id="our-employers"
      className="py-12 sm:py-16 bg-slate-50 border-t border-slate-200/80 overflow-hidden"
    >
      <div className="container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 mb-7 sm:mb-9">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
          <div>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-gray-900 tracking-tight">
              {dict.jobsPortal.ourEmployers}
            </h2>
            <p className="text-sm sm:text-base lg:text-lg text-gray-600 mt-1">
              {dict.jobsPortal.ourEmployersSub}
            </p>
          </div>

          <Link
            href="/jobs/browse"
            className="inline-flex items-center gap-1.5 text-sm sm:text-base font-bold text-[#1d63dc] hover:underline shrink-0"
          >
            {dict.jobsPortal.browseAllCompanies}{" "}
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>

      {/* Right-to-Left Infinite Marquee of Company Logo + Company Name */}
      <div className="marquee-group relative w-full overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-10 sm:w-20 bg-gradient-to-r from-slate-50 to-transparent z-10"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 w-10 sm:w-20 bg-gradient-to-l from-slate-50 to-transparent z-10"
        />

        <div
          className="flex w-max gap-4 sm:gap-5 px-4 animate-marquee-rtl"
          style={{ "--marquee-duration": "38s" } as CSSProperties}
        >
          {trackItems.map((employer, idx) => {
            const safeLogoUrl = sanitizeImageSrc(employer.logoUrl);
            return (
              <Link
                key={`${employer.id}-${idx}`}
                href={`/jobs/browse?search=${encodeURIComponent(employer.name)}`}
                className="group flex flex-col items-center justify-center gap-3 rounded-2xl border border-slate-200/90 bg-white px-5 py-5 w-[175px] sm:w-[205px] shadow-xs hover:shadow-md hover:border-blue-300 transition-all shrink-0 text-center"
              >
                <div className="relative h-16 w-16 sm:h-18 sm:w-18 rounded-xl border border-slate-100 bg-white overflow-hidden flex items-center justify-center shadow-2xs group-hover:scale-105 transition-transform">
                  {safeLogoUrl ? (
                    <Image
                      src={safeLogoUrl}
                      alt={`${employer.name} Logo`}
                      fill
                      sizes="72px"
                      className="object-contain p-1.5"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 text-[#1d63dc] font-extrabold text-lg">
                      {employer.name.slice(0, 2).toUpperCase() || (
                        <Building2 className="w-6 h-6" />
                      )}
                    </div>
                  )}
                </div>

                <div className="w-full min-w-0">
                  <h3 className="text-sm sm:text-base font-bold text-slate-900 group-hover:text-[#1d63dc] line-clamp-1 transition-colors">
                    {employer.name}
                  </h3>
                  <p className="text-xs font-medium text-slate-500 truncate mt-0.5">
                    {employer.openJobsCount > 0
                      ? `${employer.openJobsCount} ${
                          employer.openJobsCount === 1
                            ? dict.jobsPortal.openJob
                            : dict.jobsPortal.openJobs
                        }`
                      : localizeJobLocation(employer.location, null, locale)}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
