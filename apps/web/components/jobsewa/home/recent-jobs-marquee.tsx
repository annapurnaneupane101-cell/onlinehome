"use client";

import { JobLink as Link } from "@/components/jobsewa/portal-link";
import Image from "next/image";
import { Building2, MapPin, Clock, ArrowRight } from "lucide-react";
import type { CSSProperties } from "react";
import type { JobCardType } from "@/actions/jobs";
import { buildMarqueeTrack, sanitizeImageSrc } from "@/lib/jobsewa/utils";
import { localizeJobLocation, localizeJobTitle } from "@/lib/jobsewa/localize-job";
import { useLocale } from "@/contexts/LocaleContext";

interface RecentJobsMarqueeProps {
  jobs: JobCardType[];
}

export function RecentJobsMarquee({ jobs }: RecentJobsMarqueeProps) {
  const { locale, dict } = useLocale();
  if (jobs.length === 0) return null;

  const trackItems = buildMarqueeTrack(jobs, 6);

  return (
    <section
      aria-label={dict.jobsPortal.recentJobs}
      className="bg-white border-b border-slate-200/80 py-4 sm:py-5"
    >
      <div className="container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-6">
          {/* Left Sticky Header Label matching reference layout */}
          <div className="flex items-center justify-between sm:block shrink-0 sm:w-36 lg:w-40">
            <div>
              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-700 mb-0.5">
                <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                {dict.jobsPortal.liveFeed}
              </div>
              <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 leading-tight">
                {dict.jobsPortal.recentJobs}
              </h2>
            </div>
            <Link
              href="/jobs/browse"
              className="inline-flex items-center gap-1 text-xs font-bold text-[#1d63dc] hover:underline sm:mt-1.5"
            >
              {dict.jobsPortal.seeAll} <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {/* Right-to-Left Animating Marquee */}
          <div className="marquee-group relative flex-1 overflow-hidden min-w-0">
            {/* Soft Left & Right Edge Fades */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 w-8 sm:w-12 bg-gradient-to-r from-white to-transparent z-10"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 right-0 w-8 sm:w-12 bg-gradient-to-l from-white to-transparent z-10"
            />

            <div
              className="flex w-max gap-3.5 sm:gap-4 animate-marquee-rtl"
              style={{ "--marquee-duration": "42s" } as CSSProperties}
            >
              {trackItems.map((job, idx) => {
                const logoSrc = sanitizeImageSrc(job.companyLogo || job.companyBanner);
                const displayTitle = localizeJobTitle(job.title, job.titleNe, locale);
                const displayLocation = localizeJobLocation(
                  job.location,
                  job.locationNe,
                  locale
                );
                const salaryLabel =
                  job.minSalary && job.maxSalary
                    ? `${locale === "ne" ? "रु." : "Rs."} ${job.minSalary.toLocaleString()}+`
                    : dict.jobsPortal.competitivePay;

                return (
                  <Link
                    key={`${job.id}-${idx}`}
                    href={`/jobs/${job.id}`}
                    className="group/card flex items-center gap-3 rounded-xl border border-slate-200/90 bg-slate-50/50 hover:bg-white hover:border-blue-300 hover:shadow-md px-3.5 py-2.5 min-w-[265px] sm:min-w-[295px] max-w-[320px] transition-all shrink-0"
                  >
                    {logoSrc ? (
                      <div className="relative h-11 w-11 rounded-lg border border-slate-200 bg-white overflow-hidden shrink-0">
                        <Image
                          src={logoSrc}
                          alt={job.companyName || "Company"}
                          fill
                          sizes="44px"
                          className="object-cover"
                        />
                      </div>
                    ) : (
                      <div className="h-11 w-11 rounded-lg border border-slate-200 bg-blue-50 text-[#1d63dc] flex items-center justify-center shrink-0">
                        <Building2 className="w-5 h-5" />
                      </div>
                    )}

                    <div className="min-w-0 flex-1">
                      <h3 className="text-sm sm:text-base font-extrabold text-slate-900 group-hover/card:text-[#1d63dc] truncate">
                        {displayTitle}
                      </h3>
                      <p className="text-xs sm:text-sm font-bold text-slate-600 truncate">
                        {job.companyName || "Verified Employer"}
                      </p>
                      <div className="mt-1 flex items-center gap-2 text-xs font-bold text-slate-600">
                        <span className="inline-flex items-center gap-1 truncate">
                          <MapPin className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                          <span className="truncate">
                            {displayLocation.split(",")[0]}
                          </span>
                        </span>
                        <span className="text-slate-300">&bull;</span>
                        <span className="text-emerald-700 font-extrabold shrink-0">
                          {salaryLabel}
                        </span>
                      </div>
                    </div>

                    <Clock className="w-3.5 h-3.5 text-slate-300 group-hover/card:text-[#1d63dc] shrink-0 transition-colors" />
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
