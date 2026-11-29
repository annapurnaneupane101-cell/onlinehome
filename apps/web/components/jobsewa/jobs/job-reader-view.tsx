"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { JobLink as Link } from "@/components/jobsewa/portal-link";
import {
  Plus,
  Minus,
  RotateCcw,
  Briefcase,
  Banknote,
  GraduationCap,
  Globe,
  CalendarDays,
} from "lucide-react";
import { Badge } from "@/components/jobsewa/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/jobsewa/ui/card";
import type { JobDetailsType } from "@/actions/jobs";
import { cn } from "@/lib/jobsewa/utils";
import { useLocale } from "@/contexts/LocaleContext";
import {
  localizeJobDescription,
  localizeJobType,
  localizeWorkType,
} from "@/lib/jobsewa/localize-job";

type TextSizeKey = "small" | "standard" | "large" | "xlarge";
type ContentWidthKey = "standard" | "wide";

const TEXT_SIZE_ORDER: TextSizeKey[] = [
  "small",
  "standard",
  "large",
  "xlarge",
];

const TEXT_SIZE_CONFIG: Record<
  TextSizeKey,
  {
    label: string;
    nepaliLabel: string;
    percentage: string;
    articleClass: string;
    bioClass: string;
    overviewValueClass: string;
  }
> = {
  small: {
    label: "Small",
    nepaliLabel: "सानो",
    percentage: "90%",
    articleClass:
      "text-[17px] sm:text-[18px] lg:text-[18.5px] leading-[1.75]",
    bioClass: "text-[15.5px] sm:text-[16.5px] leading-[1.7]",
    overviewValueClass: "text-[15px] sm:text-base",
  },
  standard: {
    label: "Standard",
    nepaliLabel: "सामान्य",
    percentage: "100%",
    articleClass:
      "text-[19px] sm:text-[20.5px] lg:text-[21.5px] leading-[1.85]",
    bioClass: "text-[17px] sm:text-[18px] leading-[1.75]",
    overviewValueClass: "text-[17px] sm:text-lg",
  },
  large: {
    label: "Large",
    nepaliLabel: "ठूलो",
    percentage: "115%",
    articleClass:
      "text-[22px] sm:text-[24px] lg:text-[25.5px] leading-[1.9]",
    bioClass: "text-[19px] sm:text-[20.5px] leading-[1.85]",
    overviewValueClass: "text-[19px] sm:text-xl",
  },
  xlarge: {
    label: "Extra Large",
    nepaliLabel: "धेरै ठूलो",
    percentage: "130%",
    articleClass:
      "text-[25px] sm:text-[27.5px] lg:text-[29.5px] leading-[2.0]",
    bioClass: "text-[21px] sm:text-[23px] leading-[1.9]",
    overviewValueClass: "text-[21px] sm:text-2xl",
  },
};

const TEXT_STORAGE_KEY = "job-sewa-reader-text-size";
const WIDTH_STORAGE_KEY = "job-sewa-reader-content-width";

interface JobReaderViewProps {
  job: NonNullable<JobDetailsType>;
}

export function JobReaderView({ job }: JobReaderViewProps) {
  const { locale, dict } = useLocale();
  const [textSize, setTextSize] = useState<TextSizeKey>("standard");
  const [contentWidth, setContentWidth] =
    useState<ContentWidthKey>("standard");

  // Load saved reader preferences on mount
  useEffect(() => {
    try {
      const savedSize = localStorage.getItem(TEXT_STORAGE_KEY) as TextSizeKey | null;
      if (savedSize && TEXT_SIZE_ORDER.includes(savedSize)) {
        setTextSize(savedSize);
      }
      const savedWidth = localStorage.getItem(WIDTH_STORAGE_KEY) as ContentWidthKey | null;
      if (savedWidth === "standard" || savedWidth === "wide") {
        setContentWidth(savedWidth);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  const updateTextSize = (nextSize: TextSizeKey) => {
    setTextSize(nextSize);
    try {
      localStorage.setItem(TEXT_STORAGE_KEY, nextSize);
    } catch {
      // Ignore storage errors
    }
  };

  const updateContentWidth = (nextWidth: ContentWidthKey) => {
    setContentWidth(nextWidth);
    try {
      localStorage.setItem(WIDTH_STORAGE_KEY, nextWidth);
    } catch {
      // Ignore storage errors
    }
  };

  const currentIndex = TEXT_SIZE_ORDER.indexOf(textSize);
  const canIncrease = currentIndex < TEXT_SIZE_ORDER.length - 1;
  const canDecrease = currentIndex > 0;

  const handleIncrease = () => {
    if (canIncrease) {
      updateTextSize(TEXT_SIZE_ORDER[currentIndex + 1]);
    }
  };

  const handleDecrease = () => {
    if (canDecrease) {
      updateTextSize(TEXT_SIZE_ORDER[currentIndex - 1]);
    }
  };

  const handleReset = () => {
    updateTextSize("standard");
  };

  const currentConfig = TEXT_SIZE_CONFIG[textSize];
  const previousSize = canDecrease
    ? TEXT_SIZE_CONFIG[TEXT_SIZE_ORDER[currentIndex - 1]]
    : null;
  const nextSize = canIncrease
    ? TEXT_SIZE_CONFIG[TEXT_SIZE_ORDER[currentIndex + 1]]
    : null;

  const salaryDisplay =
    job.minSalary && job.maxSalary
      ? `${locale === "ne" ? "रु." : job.salaryCurrency} ${job.minSalary.toLocaleString()} - ${job.maxSalary.toLocaleString()}`
      : dict.jobsPortal.notDisclosed;

  const localizedDescription = localizeJobDescription(
    job.description,
    job.descriptionNe,
    locale
  );

  const isWide = contentWidth === "wide";

  return (
    <div
      className={cn(
        "grid gap-6 sm:gap-8 transition-all duration-200",
        isWide ? "grid-cols-1" : "lg:grid-cols-3",
      )}
    >
      {/* Left Column: Main Job Article */}
      <div
        className={cn(
          "space-y-6 sm:space-y-8 min-w-0 transition-all duration-200",
          isWide ? "col-span-1" : "lg:col-span-2",
        )}
      >
        <section className="rounded-2xl border border-gray-100 bg-white p-4 sm:p-6 lg:p-8 shadow-xs">
          {/* Top Reader Control Bar: Combined Ukaalo [+][↺][-] & Pill (A | A⁻ | A⁺) Controls */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 pb-4 mb-6 border-b border-gray-100">
            <h2 className="text-xl lg:text-2xl font-bold text-gray-900">
              {dict.jobsPortal.aboutTheJob}
            </h2>

            <div className="flex items-center gap-2.5 sm:gap-3 flex-wrap">
              {/* Current reader text size — aligned with the size controls */}
              <span className="whitespace-nowrap text-sm font-semibold text-teal-800 bg-teal-50 border border-teal-200/80 px-2.5 py-0.5 rounded-full">
                {currentConfig.nepaliLabel} ({currentConfig.percentage})
              </span>

              {/* Segmented Pill Capsule: ( A | A⁻ | A⁺ ) */}
              <div
                className="inline-flex items-center rounded-full border border-gray-300 bg-white shadow-xs overflow-hidden divide-x divide-gray-200"
                role="group"
                aria-label="Capsule text size control"
              >
                {/* Reset / Standard: A */}
                <button
                  type="button"
                  onClick={handleReset}
                  title={`सामान्य अक्षर (A • ${TEXT_SIZE_CONFIG.standard.percentage})`}
                  aria-label="Reset to standard text size"
                  aria-pressed={textSize === "standard"}
                  className={cn(
                    "px-3 py-1.5 sm:px-3.5 sm:py-1.5 font-bold text-sm transition-all cursor-pointer flex items-center gap-1 select-none",
                    textSize === "standard"
                      ? "bg-blue-600 text-white font-extrabold"
                      : "text-gray-700 hover:bg-gray-100 hover:text-blue-600",
                  )}
                >
                  <span>A</span>
                  {textSize !== "standard" && (
                    <RotateCcw className="h-2.5 w-2.5 opacity-60" />
                  )}
                </button>

                {/* Decrease: A⁻ */}
                <button
                  type="button"
                  onClick={handleDecrease}
                  disabled={!canDecrease}
                  title={
                    previousSize
                      ? `${previousSize.nepaliLabel} अक्षर (A⁻ • ${previousSize.percentage})`
                      : "सानो अक्षर (A⁻ • न्यूनतम)"
                  }
                  aria-label="Decrease text size"
                  aria-pressed={textSize === "small"}
                  className={cn(
                    "px-3 py-1.5 sm:px-3.5 sm:py-1.5 font-bold text-sm transition-all cursor-pointer flex items-center select-none",
                    textSize === "small"
                      ? "bg-blue-600 text-white font-extrabold"
                      : "text-gray-700 hover:bg-gray-100 hover:text-blue-600",
                    !canDecrease && "opacity-35 cursor-not-allowed",
                  )}
                >
                  <span>A⁻</span>
                </button>

                {/* Increase: A⁺ */}
                <button
                  type="button"
                  onClick={handleIncrease}
                  disabled={!canIncrease}
                  title={
                    nextSize
                      ? `${nextSize.nepaliLabel} अक्षर (A⁺ • ${nextSize.percentage})`
                      : "ठूलो अक्षर (A⁺ • अधिकतम)"
                  }
                  aria-label="Increase text size"
                  aria-pressed={textSize === "large" || textSize === "xlarge"}
                  className={cn(
                    "px-3 py-1.5 sm:px-3.5 sm:py-1.5 font-bold text-sm transition-all cursor-pointer flex items-center select-none",
                    textSize === "large" || textSize === "xlarge"
                      ? "bg-blue-600 text-white font-extrabold"
                      : "text-gray-700 hover:bg-gray-100 hover:text-blue-600",
                    !canIncrease && "opacity-35 cursor-not-allowed",
                  )}
                >
                  <span>A⁺</span>
                </button>
              </div>
            </div>
          </div>

          {/* Job Description Content — scales dynamically */}
          <div
            className={cn(
              "prose prose-blue max-w-none text-gray-800 break-words overflow-hidden transition-all duration-150",
              "[&_p]:text-[1em] [&_p]:leading-[inherit] [&_li]:text-[1em] [&_li]:leading-[inherit] [&_ul]:my-3 [&_ol]:my-3",
              "[&_h1]:text-[1.38em] [&_h2]:text-[1.25em] [&_h3]:text-[1.15em] [&_h4]:text-[1.08em] [&_strong]:text-gray-950",
              currentConfig.articleClass,
            )}
            dangerouslySetInnerHTML={{ __html: localizedDescription }}
          />

          {/* Tags */}
          {job.tags && (
            <div className="pt-6 mt-6 border-t border-gray-100">
              <h3 className="text-sm font-semibold text-gray-900 mb-3 uppercase tracking-wider">
                {dict.jobsPortal.skillsAndTech}
              </h3>
              <div className="flex flex-wrap gap-2">
                {job.tags.split(",").map((tag) => (
                  <Badge
                    key={tag}
                    variant="secondary"
                    className="px-3 py-1 text-sm font-medium"
                  >
                    {tag.trim()}
                  </Badge>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Right Column: Wikipedia-style Appearance Card + Job Overview + Company Card */}
      <div
        className={cn(
          "space-y-5 sm:space-y-6",
          isWide && "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 space-y-0",
        )}
      >
        {/* Wikipedia-style Appearance Selector (Text + Width) */}
     

        {/* Job Overview Card */}
        <Card className="border-gray-200/80 shadow-xs">
          <CardHeader className="bg-gray-50/50 pb-4">
            <CardTitle className="text-base sm:text-lg font-bold">
              {dict.jobsPortal.jobOverview}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 sm:space-y-5 pt-5 sm:pt-6">
            <OverviewItem
              icon={<Banknote className="h-5 w-5 text-gray-500" />}
              label={dict.jobsPortal.salary}
              value={salaryDisplay}
              valueClassName={currentConfig.overviewValueClass}
            />

            <OverviewItem
              icon={<Briefcase className="h-5 w-5 text-gray-500" />}
              label={dict.jobsPortal.jobType}
              value={localizeJobType(job.jobType, job.title, locale)}
              valueClassName={currentConfig.overviewValueClass}
            />

            <OverviewItem
              icon={<CalendarDays className="h-5 w-5 text-gray-500" />}
              label={dict.jobsPortal.workType}
              value={localizeWorkType(job.workType, locale)}
              valueClassName={currentConfig.overviewValueClass}
            />

            <OverviewItem
              icon={<GraduationCap className="h-5 w-5 text-gray-500" />}
              label={dict.jobsPortal.experienceLevel}
              value={job.jobLevel?.replace("-", " ")}
              valueClassName={currentConfig.overviewValueClass}
            />

            <OverviewItem
              icon={<GraduationCap className="h-5 w-5 text-gray-500" />}
              label={dict.jobsPortal.education}
              value={job.minEducation?.replace("-", " ")}
              valueClassName={currentConfig.overviewValueClass}
            />
          </CardContent>
        </Card>

        {/* Company Snippet Card */}
        <Card className="overflow-hidden border-gray-200/80 shadow-xs">
          {job.companyBanner && (
            <div className="relative h-24 w-full bg-gray-100 border-b">
              <Image
                src={job.companyBanner}
                alt={job.companyName || "Company Banner"}
                fill
                sizes="320px"
                className="object-cover"
              />
            </div>
          )}
          <CardHeader className="pb-2">
            <div className="flex items-center gap-3">
              {job.companyLogo && (
                <div className="relative h-12 w-12 rounded-lg border bg-white overflow-hidden shrink-0">
                  <Image
                    src={job.companyLogo}
                    alt={job.companyName || "Company Logo"}
                    fill
                    sizes="48px"
                    className="object-cover"
                  />
                </div>
              )}
              <div>
                <CardTitle className="text-base">
                  {job.companyName || "About the Company"}
                </CardTitle>
                {job.companyLocation && (
                  <p className="text-sm text-gray-500 mt-0.5">
                    {job.companyLocation}
                  </p>
                )}
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div
              className={cn(
                "text-gray-600 line-clamp-6 prose max-w-none transition-all duration-150",
                "[&_p]:text-[1em] [&_p]:leading-[inherit]",
                currentConfig.bioClass,
              )}
              dangerouslySetInnerHTML={{
                __html: job.companyBio || "No company description available.",
              }}
            />

            {job.companyWebsite && (
              <Link
                href={job.companyWebsite}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Visit company website (opens in new tab)"
                className="flex items-center gap-2 text-sm font-medium text-blue-600 hover:underline"
              >
                <Globe className="h-4 w-4" />
                Visit Website
              </Link>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function OverviewItem({
  icon,
  label,
  value,
  valueClassName,
}: {
  icon: React.ReactNode;
  label: string;
  value: string | null | undefined;
  valueClassName?: string;
}) {
  if (!value) return null;
  return (
    <div className="flex items-start gap-3">
      <div className="mt-1">{icon}</div>
      <div>
        <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">
          {label}
        </p>
        <p
          className={cn(
            "font-semibold text-gray-900 capitalize transition-all duration-150",
            valueClassName,
          )}
        >
          {value}
        </p>
      </div>
    </div>
  );
}

