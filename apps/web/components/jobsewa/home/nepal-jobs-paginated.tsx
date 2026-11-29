"use client";

import { useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { JobCardType } from "@/actions/jobs";
import { HomeJobCard } from "@/components/jobsewa/home/home-job-card";
import { useLocale } from "@/contexts/LocaleContext";

interface NepalJobsPaginatedProps {
  jobs: JobCardType[];
  savedJobIds: number[];
}

const ITEMS_PER_PAGE = 3;

export function NepalJobsPaginated({
  jobs,
  savedJobIds,
}: NepalJobsPaginatedProps) {
  const { dict } = useLocale();
  const [currentPage, setCurrentPage] = useState(1);
  const gridTopRef = useRef<HTMLDivElement | null>(null);

  const savedJobSet = useMemo(() => new Set(savedJobIds), [savedJobIds]);
  const totalPages = Math.max(1, Math.ceil(jobs.length / ITEMS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);

  const pageJobs = useMemo(() => {
    const start = (safePage - 1) * ITEMS_PER_PAGE;
    return jobs.slice(start, start + ITEMS_PER_PAGE);
  }, [jobs, safePage]);

  const visiblePages = useMemo(() => {
    let startPage = Math.max(1, safePage - 1);
    let endPage = Math.min(totalPages, safePage + 1);
    if (safePage === 1) endPage = Math.min(totalPages, 3);
    if (safePage === totalPages) startPage = Math.max(1, totalPages - 2);

    const pages: number[] = [];
    for (let i = startPage; i <= endPage; i++) {
      pages.push(i);
    }
    return pages;
  }, [safePage, totalPages]);

  const handlePageChange = (nextPage: number) => {
    const clamped = Math.max(1, Math.min(totalPages, nextPage));
    if (clamped === safePage) return;
    setCurrentPage(clamped);
    gridTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div ref={gridTopRef} className="scroll-mt-24 space-y-6 sm:space-y-8">
      <div className="grid gap-5 sm:gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
        {pageJobs.map((job) => (
          <HomeJobCard
            key={`nepal-${job.id}`}
            job={job}
            badgeVariant="allNepal"
            isSaved={savedJobSet.has(job.id)}
          />
        ))}
      </div>

      {totalPages > 1 && (
        <nav
          aria-label="Jobs All Over Nepal pagination"
          className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-slate-200/80"
        >
          <p className="text-xs sm:text-sm font-semibold text-slate-600">
            {dict.jobsPortal.showing}{" "}
            <span className="font-extrabold text-slate-900">
              {(safePage - 1) * ITEMS_PER_PAGE + 1}&ndash;
              {Math.min(safePage * ITEMS_PER_PAGE, jobs.length)}
            </span>{" "}
            {dict.jobsPortal.of}{" "}
            <span className="font-extrabold text-slate-900">{jobs.length}</span>{" "}
            {dict.jobsPortal.openJobsCount}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-1.5">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => handlePageChange(safePage - 1)}
              aria-label="Go to previous page"
              className="inline-flex items-center gap-1 h-10 px-3 rounded-xl border border-slate-200 bg-white text-sm font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-45 disabled:pointer-events-none transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4 shrink-0" />
              <span>{dict.jobsPortal.previous}</span>
            </button>

            {visiblePages[0] > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => handlePageChange(1)}
                  className="h-10 min-w-10 px-2.5 rounded-xl border border-slate-200 bg-white text-sm font-bold text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  1
                </button>
                {visiblePages[0] > 2 && (
                  <span className="px-1 text-slate-400 font-bold select-none">
                    &hellip;
                  </span>
                )}
              </>
            )}

            {visiblePages.map((pageNum) => {
              const isActive = pageNum === safePage;
              return (
                <button
                  key={pageNum}
                  type="button"
                  onClick={() => handlePageChange(pageNum)}
                  aria-current={isActive ? "page" : undefined}
                  className={`h-10 min-w-10 px-3 rounded-xl text-sm font-extrabold transition-colors cursor-pointer ${
                    isActive
                      ? "bg-[#1d63dc] text-white shadow-sm border border-[#1d63dc]"
                      : "bg-white text-slate-700 border border-slate-200 hover:bg-blue-50 hover:text-[#1d63dc]"
                  }`}
                >
                  {pageNum}
                </button>
              );
            })}

            {visiblePages[visiblePages.length - 1] < totalPages && (
              <>
                {visiblePages[visiblePages.length - 1] < totalPages - 1 && (
                  <span className="px-1 text-slate-400 font-bold select-none">
                    &hellip;
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => handlePageChange(totalPages)}
                  className="h-10 min-w-10 px-2.5 rounded-xl border border-slate-200 bg-white text-sm font-bold text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  {totalPages}
                </button>
              </>
            )}

            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => handlePageChange(safePage + 1)}
              aria-label="Go to next page"
              className="inline-flex items-center gap-1 h-10 px-3 rounded-xl border border-slate-200 bg-white text-sm font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-45 disabled:pointer-events-none transition-colors cursor-pointer"
            >
              <span>{dict.jobsPortal.next}</span>
              <ChevronRight className="w-4 h-4 shrink-0" />
            </button>
          </div>
        </nav>
      )}
    </div>
  );
}
