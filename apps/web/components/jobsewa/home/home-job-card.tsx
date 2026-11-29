"use client";

import { JobLink as Link } from "@/components/jobsewa/portal-link";
import Image from "next/image";
import {
  MapPin,
  Building2,
  Briefcase,
  SquarePen,
  ChevronRight,
} from "lucide-react";
import { WhatsAppIcon } from "@/components/jobsewa/icons/whatsapp";
import { RsBadge } from "@/components/jobsewa/icons/rs-badge";
import { Button } from "@/components/jobsewa/ui/button";
import SaveJobButton from "@/components/jobsewa/jobs/save-job-button";
import { JobViewsBadge } from "@/components/jobsewa/jobs/job-views-badge";
import { sanitizeImageSrc } from "@/lib/jobsewa/utils";
import {
  localizeJobLocation,
  localizeJobTitle,
  localizeJobType,
} from "@/lib/jobsewa/localize-job";
import { useLocale } from "@/contexts/LocaleContext";
import type { JobCardType } from "@/actions/jobs";

interface HomeJobCardProps {
  job: JobCardType;
  badgeText?: string;
  badgeVariant?: "featured" | "allNepal";
  isSaved?: boolean;
}

/**
 * Rich homepage job card with salary badge, direct WhatsApp inquiry, and apply CTA.
 */
export function HomeJobCard({
  job,
  badgeText,
  badgeVariant,
  isSaved = false,
}: HomeJobCardProps) {
  const { locale, dict } = useLocale();
  const logoSrc = sanitizeImageSrc(job.companyLogo || job.companyBanner);
  const isInternship =
    job.jobType?.toLowerCase().includes("intern") ||
    job.title?.toLowerCase().includes("intern");
  const jobTypeLabel = localizeJobType(job.jobType, job.title, locale);
  const displayTitle = localizeJobTitle(job.title, job.titleNe, locale);
  const displayLocation = localizeJobLocation(job.location, job.locationNe, locale);

  const periodSuffix =
    job.salaryPeriod === "yearly"
      ? locale === "ne"
        ? "वर्ष"
        : "yr"
      : locale === "ne"
        ? "महिना"
        : "mo";

  const salaryText =
    job.minSalary && job.maxSalary
      ? `${locale === "ne" ? "रु." : "Rs."} ${job.minSalary.toLocaleString()} - ${job.maxSalary.toLocaleString()} / ${periodSuffix}`
      : dict.jobsPortal.negotiableMonthly;

  const whatsAppMessage = encodeURIComponent(
    `Hello Job Sewa, I am inquiring about the job vacancy: "${job.title}" at "${job.companyName || "your company"}" (Job ID: ${job.id}).`
  );

  const highlightLabel =
    badgeVariant === "featured"
      ? dict.jobsPortal.featured
      : badgeVariant === "allNepal"
        ? dict.jobsPortal.allNepal
        : badgeText ?? (job.isFeatured ? dict.jobsPortal.featured : null);

  return (
    <div className="w-full bg-white rounded-2xl border border-slate-200/90 shadow-xs hover:shadow-md hover:border-blue-300/70 transition-all p-4 sm:p-5 flex flex-col justify-between group min-w-0">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${
                isInternship
                  ? "bg-[#F3E8FF] text-[#7E22CE]"
                  : "bg-[#EAF2FF] text-[#1E40AF]"
              }`}
            >
              <Briefcase className="w-3.5 h-3.5 shrink-0" />
              {jobTypeLabel}
            </span>
            {highlightLabel && (
              <span className="bg-amber-100 text-amber-800 text-[11px] font-bold px-2.5 py-0.5 rounded-full">
                {highlightLabel}
              </span>
            )}
            <JobViewsBadge jobId={job.id} createdAt={job.createdAt} />
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <SaveJobButton jobId={job.id} initialSaved={isSaved} />
            {logoSrc ? (
              <div className="relative h-10 w-10 sm:h-11 sm:w-11 rounded-xl border border-slate-200/80 bg-white overflow-hidden shrink-0 shadow-2xs">
                <Image
                  src={logoSrc}
                  alt={job.companyName || "Company Logo"}
                  fill
                  sizes="44px"
                  className="object-cover"
                />
              </div>
            ) : (
              <div className="h-10 w-10 sm:h-11 sm:w-11 rounded-xl border border-slate-200/80 bg-slate-50 flex items-center justify-center shrink-0">
                <Building2 className="w-5 h-5 text-slate-400" />
              </div>
            )}
          </div>
        </div>

        <div className="mt-3">
          <Link
            href={`/jobs/${job.id}`}
            className="block group-hover:text-blue-700 transition-colors"
          >
            <h3 className="font-extrabold text-slate-900 text-lg sm:text-xl leading-snug line-clamp-1 tracking-tight">
              {displayTitle}
            </h3>
          </Link>
          <p className="text-slate-700 font-bold text-sm sm:text-base mt-1 line-clamp-1">
            {job.companyName || "Verified Employer"}
          </p>
        </div>

        <div className="flex items-center gap-1.5 text-slate-800 font-bold text-sm mt-2.5">
          <MapPin className="w-4 h-4 text-slate-900 fill-slate-900 shrink-0" />
          <span className="truncate">{displayLocation}</span>
        </div>

        <div className="flex items-center gap-2 mt-2 min-w-0">
          <RsBadge className="w-6 h-6 shrink-0" />
          <span className="text-[#1b7a37] font-black text-base sm:text-lg tracking-tight truncate">
            {salaryText}
          </span>
        </div>

        <div className="inline-flex items-center gap-1.5 bg-[#EAF2FF] text-[#1E3A8A] px-2.5 py-1 rounded-md text-xs font-extrabold w-fit mt-2.5">
          <svg
            className="w-3.5 h-3.5 text-[#1E3A8A] shrink-0"
            viewBox="0 0 24 24"
            fill="currentColor"
            aria-hidden="true"
          >
            <path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm-2 16l-4-4 1.41-1.41L10 14.17l6.59-6.59L18 9l-8 8z" />
          </svg>
          <span>{dict.jobsPortal.guaranteedInterview}</span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2.5 sm:gap-3 mt-4 pt-3 border-t border-slate-100 min-w-0">
        <Button
          asChild
          className="w-full min-w-0 bg-[#229544] hover:bg-[#1b7a37] text-white font-extrabold rounded-xl h-11.5 sm:h-12 px-2.5 shadow-xs transition-colors flex items-center justify-center gap-1 sm:gap-1.5 text-sm sm:text-base"
        >
          <Link href={`/jobs/${job.id}`}>
            <SquarePen className="w-4 h-4 shrink-0" />
            <span className="truncate">{dict.jobsPortal.applyForJob}</span>
            <ChevronRight className="w-4 h-4 shrink-0" />
          </Link>
        </Button>

        <a
          href={`https://wa.me/9779851331644?text=${whatsAppMessage}`}
          target="_blank"
          rel="noopener noreferrer"
          data-job-id={job.id}
          data-job-title={job.title}
          data-company-name={job.companyName || "Verified Employer"}
          data-whatsapp-source="home_job_card"
          className="w-full min-w-0 bg-white hover:bg-emerald-50/50 text-[#1b7a37] border-2 border-slate-700/80 hover:border-emerald-700 font-extrabold rounded-xl h-11.5 sm:h-12 px-2.5 shadow-xs transition-all flex items-center justify-center gap-1.5 sm:gap-2"
        >
          <div className="w-5.5 h-5.5 sm:w-6 sm:h-6 rounded-full bg-[#25D366] text-white flex items-center justify-center shrink-0 shadow-2xs">
            <WhatsAppIcon className="w-3.5 h-3.5" />
          </div>
          <span className="text-sm sm:text-base font-extrabold text-[#1b7a37] truncate">
            {dict.jobsPortal.directCall}
          </span>
        </a>
      </div>
    </div>
  );
}
