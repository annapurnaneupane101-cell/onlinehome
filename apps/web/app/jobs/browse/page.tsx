import { JobFilters } from "@/components/jobsewa/jobs/job-filters";
import { JobCard } from "@/components/jobsewa/jobs/jobCard";
import { FreeJobNeedCard } from "@/components/jobsewa/jobs/free-job-need-card";
import {
  getAllJobs,
  getSavedJobIdsAction,
  type JobFilterParams,
} from "@/actions/jobs";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/jobsewa/ui/pagination";
import { isJobSewaDomainRequest } from "@/lib/jobsewa/routes-server";
import { toJobPath } from "@/lib/jobsewa/routes";
import { LocalizedText } from "@/components/jobsewa/localized-text";

export const dynamic = "force-dynamic";

interface PageProps {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

export default async function JobsPage({ searchParams }: PageProps) {
  const resolvedParams = await searchParams;

  // 1. Pagination Constants
  const currentPage = Number(resolvedParams.page) || 1;
  const ITEMS_PER_PAGE = 9;

  const filters: JobFilterParams = {
    search:
      typeof resolvedParams.search === "string"
        ? resolvedParams.search
        : undefined,
    category:
      typeof resolvedParams.category === "string"
        ? resolvedParams.category
        : undefined,
    location:
      typeof resolvedParams.location === "string"
        ? resolvedParams.location
        : undefined,
    jobType:
      typeof resolvedParams.jobType === "string"
        ? resolvedParams.jobType
        : undefined,
    jobLevel:
      typeof resolvedParams.jobLevel === "string"
        ? resolvedParams.jobLevel
        : undefined,
    workType:
      typeof resolvedParams.workType === "string"
        ? resolvedParams.workType
        : undefined,
    minSalary:
      typeof resolvedParams.minSalary === "string" && Number(resolvedParams.minSalary) > 0
        ? Number(resolvedParams.minSalary)
        : undefined,
    maxSalary:
      typeof resolvedParams.maxSalary === "string" && Number(resolvedParams.maxSalary) > 0
        ? Number(resolvedParams.maxSalary)
        : undefined,
    sort:
      resolvedParams.sort === "latest" ||
      resolvedParams.sort === "salary_high" ||
      resolvedParams.sort === "featured"
        ? resolvedParams.sort
        : undefined,
    page: currentPage,
    limit: ITEMS_PER_PAGE,
  };

  // 2. Fetch data directly on the server
  const [{ jobs, totalCount }, savedJobIds, isStandalone] = await Promise.all([
    getAllJobs(filters),
    getSavedJobIdsAction(),
    isJobSewaDomainRequest(),
  ]);
  const savedJobSet = new Set(savedJobIds);

  // 3. Pagination Math
  const totalPages = Math.ceil(totalCount / ITEMS_PER_PAGE);

  // 4. Calculate the 3-page Sliding Window
  let startPage = Math.max(1, currentPage - 1);
  let endPage = Math.min(totalPages, currentPage + 1);

  if (currentPage === 1) {
    endPage = Math.min(totalPages, 3);
  } else if (currentPage === totalPages) {
    startPage = Math.max(1, totalPages - 2);
  }

  const visiblePages = [];
  for (let i = startPage; i <= endPage; i++) {
    visiblePages.push(i);
  }

  // 5. Helper to preserve search filters in the URL when changing pages
  const createPageUrl = (pageNum: number) => {
    const params = new URLSearchParams();

    // Copy all existing search params
    Object.entries(resolvedParams).forEach(([key, value]) => {
      if (value && key !== "page") {
        params.set(key, String(value));
      }
    });

    params.set("page", pageNum.toString());
    return toJobPath(`/jobs/browse?${params.toString()}`, isStandalone);
  };

  return (
    <div className="container mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-1.5 sm:gap-2">
        <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold tracking-tight text-gray-900">
          <LocalizedText k="jobsPortal.browseHeading" />
        </h1>
        <p className="text-sm sm:text-base text-gray-500">
          <LocalizedText k="jobsPortal.browseSubheading" />
        </p>
      </div>

      {/* Search & Filters stay strictly English always */}
      <JobFilters />

      {/* Free Job Need Callback Form (Zero Login, Zero Fee) */}
      <FreeJobNeedCard />

      {jobs.length > 0 ? (
        <div className="grid grid-cols-1 gap-5 sm:gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {jobs.map((job) => (
            <JobCard
              key={job.id}
              job={job}
              isSaved={savedJobSet.has(job.id)}
            />
          ))}
        </div>
      ) : (
        <div className="flex h-[320px] sm:h-[400px] flex-col items-center justify-center rounded-xl border border-dashed border-gray-300 bg-gray-50 p-6 text-center">
          <h3 className="mt-4 text-base sm:text-lg font-semibold text-gray-900">
            <LocalizedText k="jobsPortal.noJobsFound" />
          </h3>
          <p className="text-sm text-gray-500 mt-1">
            <LocalizedText k="jobsPortal.noJobsFoundSub" />
          </p>
        </div>
      )}

      {/* Pagination Controls */}
      {totalPages > 0 && (
        <div className="pt-6 border-t mt-8">
          <Pagination>
            <PaginationContent>
              {/* Previous Button */}
              <PaginationItem>
                <PaginationPrevious
                  href={currentPage > 1 ? createPageUrl(currentPage - 1) : "#"}
                  className={
                    currentPage === 1 ? "pointer-events-none opacity-50" : ""
                  }
                />
              </PaginationItem>

              {/* Dynamic 3-Page Window */}
              {visiblePages.map((pageNum) => (
                <PaginationItem key={pageNum}>
                  <PaginationLink
                    href={createPageUrl(pageNum)}
                    isActive={currentPage === pageNum}
                  >
                    {pageNum}
                  </PaginationLink>
                </PaginationItem>
              ))}

              {/* Next Button */}
              <PaginationItem>
                <PaginationNext
                  href={
                    currentPage < totalPages
                      ? createPageUrl(currentPage + 1)
                      : "#"
                  }
                  className={
                    currentPage === totalPages
                      ? "pointer-events-none opacity-50"
                      : ""
                  }
                />
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        </div>
      )}
    </div>
  );
}
