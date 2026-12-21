import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Image from "next/image";
import { formatDistanceToNow } from "date-fns";
import {
  MapPin,
  Clock,
  Building2,
  CheckCircle2,
  Sparkles,
} from "lucide-react";

import { getJobById } from "@/actions/jobs";
import { JobReaderView } from "@/components/jobsewa/jobs/job-reader-view";
import { JobLocationPrivacyCard } from "@/components/jobsewa/jobs/job-location-privacy-card";
import { getCurrentUser } from "@/actions/auth";
import { prisma } from "@/lib/jobsewa/prisma";
import { ApplyJobModal } from "@/components/jobsewa/jobs/apply-job-modal";
import SaveJobButton from "@/components/jobsewa/jobs/save-job-button";
import { JobViewsBadge } from "@/components/jobsewa/jobs/job-views-badge";
import { ShareJobButtons } from "@/components/jobsewa/jobs/share-job-buttons";
import { WhatsAppIcon } from "@/components/jobsewa/icons/whatsapp";
import { sanitizeImageSrc } from "@/lib/jobsewa/utils";
import { getServerLocale } from "@/lib/locale-server";
import { getDictionary } from "@onlinehome/i18n";
import {
  localizeJobLocation,
  localizeJobTitle,
} from "@/lib/jobsewa/localize-job";
import { LocalizedText } from "@/components/jobsewa/localized-text";

export const dynamic = "force-dynamic";

interface EditJobPageProps {
  params: Promise<{ jobId: string }>;
}

function formatSalarySummary(job: {
  minSalary?: number | null;
  maxSalary?: number | null;
  salaryCurrency?: string | null;
  salaryPeriod?: string | null;
}): string {
  if (job.minSalary && job.maxSalary) {
    return `${job.salaryCurrency || "NPR"} ${job.minSalary.toLocaleString()} - ${job.maxSalary.toLocaleString()} / ${job.salaryPeriod || "monthly"}`;
  }
  if (job.minSalary) {
    return `${job.salaryCurrency || "NPR"} ${job.minSalary.toLocaleString()}+ / ${job.salaryPeriod || "monthly"}`;
  }
  return "Negotiable Salary";
}

export async function generateMetadata({
  params,
}: EditJobPageProps): Promise<Metadata> {
  const { jobId: jobIdParam } = await params;
  const jobId = parseInt(jobIdParam, 10);
  if (isNaN(jobId)) {
    return { title: "Job Vacancy | Job Sewa Nepal" };
  }

  const job = await getJobById(jobId);
  if (!job) {
    return { title: "Job Vacancy Not Found | Job Sewa Nepal" };
  }

  const salaryText = formatSalarySummary(job);
  const title = `Hiring: ${job.title} at ${job.companyName} (${salaryText}) — Job Sewa Nepal`;
  const plainDesc = (job.description || "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 140);
  const description = `${job.location || "Kathmandu, Nepal"} • ${salaryText} • Apply in 15 seconds on Job Sewa (No CV needed). ${plainDesc}`;
  const customImg = sanitizeImageSrc(job.companyBanner || job.companyLogo);
  const ogImage = customImg || "/jobsewa-og.jpg";

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "article",
      images: [
        customImg
          ? { url: ogImage, alt: title }
          : { url: ogImage, width: 1200, height: 630, type: "image/jpeg", alt: title },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImage],
    },
  };
}

const JobsDetailedPage = async ({ params }: EditJobPageProps) => {
  const { jobId: jobIdParam } = await params;
  const jobId = parseInt(jobIdParam, 10);
  if (isNaN(jobId)) return notFound();

  const [job, user, locale] = await Promise.all([
    getJobById(jobId),
    getCurrentUser(),
    getServerLocale(),
  ]);
  if (!job) return notFound();
  const dict = getDictionary(locale);
  const displayTitle = localizeJobTitle(job.title, job.titleNe, locale);
  const displayLocation = localizeJobLocation(job.location, job.locationNe, locale);

  const [existingApp, savedRecord, applicantProfile, jobGeoRow] = await Promise.all([
    user
      ? prisma.jobApplication
          .findFirst({
            where: { jobId, applicantId: user.id },
            select: { id: true },
          })
          .catch(() => null)
      : Promise.resolve(null),
    user
      ? prisma.savedJob
          .findUnique({
            where: { userId_jobId: { userId: user.id, jobId } },
            select: { id: true },
          })
          .catch(() => null)
      : Promise.resolve(null),
    user
      ? prisma.applicant
          .findUnique({
            where: { id: user.id },
            select: {
              location: true,
              experience: true,
              education: true,
              resumeUrl: true,
              resumeName: true,
            },
          })
          .catch(() => null)
      : Promise.resolve(null),
    prisma.job
      .findUnique({
        where: { id: jobId },
        select: { publicLatitude: true, publicLongitude: true },
      })
      .catch(() => null),
  ]);

  const initialJobCoords =
    typeof jobGeoRow?.publicLatitude === "number" &&
    typeof jobGeoRow?.publicLongitude === "number"
      ? { lat: jobGeoRow.publicLatitude, lng: jobGeoRow.publicLongitude }
      : null;

  const hasApplied = Boolean(existingApp);
  const isSaved = Boolean(savedRecord);
  const salaryText = formatSalarySummary(job);
  const safeBanner = sanitizeImageSrc(job.companyBanner);
  const safeLogo = sanitizeImageSrc(job.companyLogo);

  const plainDescription = (job.description || `${job.title} at ${job.companyName}`)
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  const jobPostingJsonLd = {
    "@context": "https://schema.org/",
    "@type": "JobPosting",
    title: job.title,
    description: plainDescription,
    datePosted: new Date(job.createdAt).toISOString(),
    ...(job.expiresAt
      ? { validThrough: new Date(job.expiresAt).toISOString() }
      : {}),
    employmentType: (job.jobType || "FULL_TIME").toUpperCase().replace(/-/g, "_"),
    hiringOrganization: {
      "@type": "Organization",
      name: job.companyName || "Verified Employer",
    },
    jobLocation: {
      "@type": "Place",
      address: {
        "@type": "PostalAddress",
        addressLocality: job.location || "Kathmandu",
        addressCountry: "NP",
      },
    },
    ...(job.minSalary
      ? {
          baseSalary: {
            "@type": "MonetaryAmount",
            currency: "NPR",
            value: {
              "@type": "QuantitativeValue",
              minValue: job.minSalary,
              ...(job.maxSalary ? { maxValue: job.maxSalary } : {}),
              unitText: "MONTH",
            },
          },
        }
      : {}),
  };

  return (
    <div className="container mx-auto max-w-6xl pt-6 pb-20 sm:py-12 px-4 sm:px-6 lg:px-8 space-y-6 sm:space-y-8">
      {/* Structured Data for Google Jobs Nepal */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jobPostingJsonLd).replace(/</g, "\\u003c"),
        }}
      />

      {/* Company Banner Header */}
      {safeBanner && (
        <div className="relative h-36 sm:h-48 md:h-64 w-full overflow-hidden rounded-xl sm:rounded-2xl border bg-gray-100 shadow-xs">
          <Image
            src={safeBanner}
            alt={`${job.companyName || "Company"} Banner`}
            fill
            sizes="100vw"
            className="object-cover"
            priority
          />
        </div>
      )}

      {/* Header Info & Action Controls */}
      <div className="flex flex-col gap-5 sm:gap-6 md:flex-row md:items-start md:justify-between border-b pb-6 sm:pb-8">
        <div className="flex flex-col sm:flex-row sm:items-start gap-4 sm:gap-5 min-w-0">
          <div className="relative h-16 w-16 sm:h-20 sm:w-20 flex-shrink-0 overflow-hidden rounded-xl border bg-gray-50">
            {safeLogo ? (
              <Image
                src={safeLogo}
                alt={job.companyName || "Company"}
                fill
                sizes="80px"
                className="object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-gray-100 text-lg font-bold text-gray-400">
                {job.companyName?.slice(0, 2).toUpperCase()}
              </div>
            )}
          </div>

          <div className="space-y-1.5 min-w-0">
            <h1 className="text-xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-gray-950 break-words leading-tight">
              {displayTitle}
            </h1>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm sm:text-base text-gray-600">
              <span className="font-bold text-blue-600 flex items-center gap-1.5">
                <Building2 className="h-4 w-4 shrink-0" />
                {job.companyName}
              </span>
              <span className="hidden sm:inline text-gray-300">•</span>
              <span className="flex items-center gap-1.5 font-medium">
                <MapPin className="h-4 w-4 text-blue-600 shrink-0" />
                {displayLocation}
              </span>
              <span className="hidden sm:inline text-gray-300">•</span>
              <span className="flex items-center gap-1.5 font-medium text-gray-500">
                <Clock className="h-4 w-4 shrink-0" />
                <LocalizedText k="jobsPortal.posted" />{" "}
                {formatDistanceToNow(new Date(job.createdAt), {
                  addSuffix: true,
                })}
              </span>
              <span className="hidden sm:inline text-gray-300">•</span>
              <JobViewsBadge
                jobId={job.id}
                createdAt={job.createdAt}
                incrementOnMount={true}
              />
            </div>

            <div className="pt-2">
              <ShareJobButtons
                jobId={job.id}
                title={job.title}
                companyName={job.companyName || "Verified Employer"}
                location={job.location || "Kathmandu, Nepal"}
                salaryText={salaryText}
              />
            </div>
          </div>
        </div>

        {/* -- ACTION BUTTONS (Zero-Friction Quick Apply for Everyone) --- */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full md:w-auto shrink-0">
          <ApplyJobModal
            jobId={jobId}
            jobTitle={job.title}
            hasApplied={hasApplied}
            user={user}
            savedProfile={applicantProfile}
          />

          {/* Direct Call WhatsApp Button */}
          <a
            href={`https://wa.me/9779851331644?text=${encodeURIComponent(
              `Hello Job Sewa, I am inquiring about the job: ${job.title} at ${job.companyName || "the company"}`
            )}`}
            target="_blank"
            rel="noopener noreferrer"
            data-job-id={job.id}
            data-job-title={job.title}
            data-company-name={job.companyName || "Verified Employer"}
            data-whatsapp-source="job_detail_page"
            className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border-2 border-slate-700/80 hover:bg-emerald-50 text-[#1b7a37] font-bold text-xs sm:text-sm h-11 sm:h-12 shadow-xs transition-colors"
          >
            <div className="w-5 h-5 rounded-full bg-[#25D366] text-white flex items-center justify-center shrink-0">
              <WhatsAppIcon className="w-3 h-3" />
            </div>
            <span>
              <LocalizedText k="jobsPortal.directCall" />
            </span>
          </a>

          <SaveJobButton
            jobId={jobId}
            initialSaved={isSaved}
            variant="pill"
            className="h-11 sm:h-12 rounded-xl"
          />
        </div>
      </div>

      {/* Zero-Friction Quick Apply Highlight Banner for New Visitors */}
      {!user && !hasApplied && (
        <div className="bg-gradient-to-r from-emerald-50 via-sky-50 to-blue-50 border-2 border-emerald-200/90 rounded-2xl p-4 sm:p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-xs">
          <div className="flex items-start gap-3.5 sm:gap-4">
            <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-sm mt-0.5">
              <Sparkles className="w-5 h-5 sm:w-6 sm:h-6" />
            </div>
            <div className="space-y-1">
              <h3 className="font-extrabold text-slate-900 text-base sm:text-lg">
                <LocalizedText k="jobsPortal.quickApplyTitle" />
              </h3>
              <p className="text-slate-600 text-xs sm:text-sm leading-relaxed">
                <LocalizedText k="jobsPortal.quickApplyDesc" />
              </p>
            </div>
          </div>
          <div className="w-full md:w-auto shrink-0">
            <ApplyJobModal
              jobId={jobId}
              jobTitle={displayTitle}
              hasApplied={hasApplied}
              user={user}
              triggerLabel={dict.jobsPortal.quickApplyNow}
            />
          </div>
        </div>
      )}

      {hasApplied && (
        <div className="bg-emerald-50 border border-emerald-300 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 text-emerald-900">
          <div className="flex items-start sm:items-center gap-3.5">
            <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5 sm:mt-0" />
            <div className="text-sm">
              <span className="font-bold">
                <LocalizedText k="jobsPortal.appliedBannerTitle" />
              </span>{" "}
              <LocalizedText k="jobsPortal.appliedBannerDesc" />
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <a
              href="tel:9851331644"
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-white hover:bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-900 transition-colors"
            >
              <span>Call 9851331644</span>
            </a>
            <a
              href={`https://wa.me/9779851331644?text=${encodeURIComponent(
                `Namaste Job Sewa, I applied for "${job.title}". Please connect me with the Kalanki team.`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] px-3.5 py-2 text-xs font-bold text-white transition-colors"
            >
              <WhatsAppIcon className="w-3.5 h-3.5 fill-current" />
              <span>WhatsApp Office</span>
            </a>
          </div>
        </div>
      )}

      {/* Main Reader Grid with Ukaalo [+][↺][-] & Wikipedia Text Size Controls */}
      <JobReaderView job={job} />

      {/* Privacy-Protected Business Location Map (~150m Offset / Exact When Approved) */}
      <JobLocationPrivacyCard
        jobId={job.id}
        jobTitle={displayTitle}
        companyName={job.companyName || "Verified Employer"}
        locationLabel={displayLocation}
        initialCoordinates={initialJobCoords}
      />
    </div>
  );
};

export default JobsDetailedPage;
