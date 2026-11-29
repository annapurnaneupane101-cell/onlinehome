"use client";

import { JobLink as Link } from "@/components/jobsewa/portal-link";
import Image from "next/image";
import { formatDistanceToNow } from "date-fns";
import { MapPin, Clock, Briefcase, Banknote } from "lucide-react";
import type { JobCardType } from "@/actions/jobs";
import SaveJobButton from "@/components/jobsewa/jobs/save-job-button";
import { JobViewsBadge } from "@/components/jobsewa/jobs/job-views-badge";
import { sanitizeImageSrc } from "@/lib/jobsewa/utils";
import {
  localizeJobLocation,
  localizeJobTitle,
  localizeJobType,
  localizeWorkType,
} from "@/lib/jobsewa/localize-job";
import { useLocale } from "@/contexts/LocaleContext";

interface JobCardProps {
  job: JobCardType;
  isSaved?: boolean;
}

export const JobCard = ({ job, isSaved = false }: JobCardProps) => {
  const { locale, dict } = useLocale();
  const safeBanner = sanitizeImageSrc(job.companyBanner);
  const safeLogo = sanitizeImageSrc(job.companyLogo);
  const displayTitle = localizeJobTitle(job.title, job.titleNe, locale);
  const displayLocation = localizeJobLocation(
    job.location || "Remote",
    job.locationNe,
    locale
  );
  const displayJobType = localizeJobType(job.jobType, job.title, locale);
  const displayWorkType = localizeWorkType(job.workType, locale);

  const formatSalary = () => {
    if (!job.minSalary || !job.maxSalary) return dict.jobsPortal.notDisclosed;
    return `${locale === "ne" ? "रु." : job.salaryCurrency} ${job.minSalary.toLocaleString()} - ${job.maxSalary.toLocaleString()}`;
  };

  return (
    <div className="relative group flex flex-col overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm transition-all hover:border-blue-500/50 hover:shadow-md min-w-0">
      <Link
        href={`/jobs/${job.id}`}
        className="absolute inset-0 z-0"
        aria-label={displayTitle}
      />
      {/* Company Banner Strip */}
      {safeBanner && (
        <div className="relative h-24 w-full overflow-hidden bg-gray-100 border-b border-gray-100">
          <Image
            src={safeBanner}
            alt={`${job.companyName || "Company"} Banner`}
            fill
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            className="object-cover transition-transform duration-300 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent" />
          {job.jobType && (
            <span className="absolute top-2.5 right-2.5 rounded-full bg-white/95 px-2.5 py-0.5 text-xs font-medium text-gray-800 shadow-sm backdrop-blur-sm">
              {displayJobType}
            </span>
          )}
        </div>
      )}

      <div className="flex flex-1 flex-col gap-3.5 sm:gap-4 p-4 sm:p-5 min-w-0">
        {/* Header: Logo & Title */}
        <div className="flex items-start justify-between gap-3 min-w-0">
          <div className="flex gap-3 sm:gap-3.5 items-center min-w-0">
            {/* Company Logo with Fallback */}
            <div className="relative h-12 w-12 sm:h-14 sm:w-14 flex-shrink-0 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-xs">
              {safeLogo ? (
                <Image
                  src={safeLogo}
                  alt={job.companyName || "Company Logo"}
                  fill
                  sizes="56px"
                  className="object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-gray-100 font-bold text-gray-500 text-sm sm:text-base">
                  {job.companyName?.slice(0, 2).toUpperCase() || "CO"}
                </div>
              )}
            </div>

            <div className="min-w-0 flex-1">
              <h3 className="line-clamp-2 font-extrabold text-lg sm:text-xl text-slate-900 group-hover:text-blue-700 transition-colors leading-snug">
                {displayTitle}
              </h3>
              <p className="text-sm sm:text-base font-bold text-slate-600 truncate mt-0.5">
                {job.companyName}
              </p>
            </div>
          </div>

          <SaveJobButton
            jobId={job.id}
            initialSaved={isSaved}
            className="relative z-10"
          />
        </div>

        {/* Badges */}
        <div className="flex flex-wrap gap-2 text-sm text-slate-700 font-semibold">
          <div className="flex items-center gap-1.5 rounded-xl bg-slate-100 px-3 py-1.5 max-w-full">
            <MapPin className="h-4 w-4 text-blue-600 shrink-0" />
            <span className="truncate">{displayLocation}</span>
          </div>
          <div className="flex items-center gap-1.5 rounded-xl bg-slate-100 px-3 py-1.5">
            <Briefcase className="h-4 w-4 text-slate-600 shrink-0" />
            <span>{displayWorkType}</span>
          </div>
          <div className="flex items-center gap-1.5 rounded-xl bg-emerald-50 border border-emerald-200/80 text-emerald-800 font-extrabold px-3 py-1.5 max-w-full">
            <Banknote className="h-4 w-4 shrink-0 text-emerald-700" />
            <span className="truncate">{formatSalary()}</span>
          </div>
          <JobViewsBadge jobId={job.id} createdAt={job.createdAt} />
        </div>

        {/* Footer: Time Ago */}
        <div className="mt-auto flex items-center justify-between gap-2 border-t border-slate-100 pt-3.5 sm:pt-4 text-sm text-slate-600 font-semibold">
          <span className="flex items-center gap-1.5 truncate">
            <Clock className="h-4 w-4 shrink-0 text-slate-400" />
            <span className="truncate">
              {dict.jobsPortal.posted}{" "}
              {formatDistanceToNow(new Date(job.createdAt), { addSuffix: true })}
            </span>
          </span>

          <span className="font-bold text-blue-600 group-hover:underline shrink-0">
            {dict.jobsPortal.viewDetails} &rarr;
          </span>
        </div>
      </div>
    </div>
  );
};
