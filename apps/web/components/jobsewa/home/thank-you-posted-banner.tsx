"use client";

import { useState } from "react";
import { JobLink as Link } from "@/components/jobsewa/portal-link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, Plus, Sparkles, X, Briefcase } from "lucide-react";
import { JobViewsBadge } from "@/components/jobsewa/jobs/job-views-badge";

export function ThankYouPostedBanner() {
  const searchParams = useSearchParams();
  const justPostedId = searchParams.get("justPosted");
  const postedTitle = searchParams.get("title") || "Your Job Vacancy";
  const [dismissed, setDismissed] = useState(false);

  if (!justPostedId || dismissed) return null;

  return (
    <div className="bg-gradient-to-r from-emerald-900 via-[#0d3056] to-[#1e3a8a] text-white border-b border-emerald-400/30 shadow-lg animate-in fade-in slide-in-from-top-2 duration-300">
      <div className="container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-5 sm:py-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-500 text-white shadow-md">
              <CheckCircle2 className="h-6 w-6" />
            </div>

            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/20 border border-amber-300/40 px-2.5 py-0.5 text-[11px] font-extrabold text-amber-200">
                  <Sparkles className="h-3 w-3" />
                  Live #1 on Job Sewa Homepage
                </span>
                <JobViewsBadge
                  jobId={justPostedId}
                  createdAt={new Date().toISOString()}
                  incrementOnMount={true}
                  className="bg-white/95 text-slate-900"
                />
              </div>

              <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-white">
                Thank You for Posting &ldquo;{postedTitle}&rdquo;!
              </h2>
              <p className="text-xs sm:text-base font-medium text-emerald-100 leading-relaxed">
                Appropriately trained staff will come to serve your business and
                make profit for it. Your vacancy is now live at the #1 spot below!
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Link
              href="/jobs/hire"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#d62633] hover:bg-[#bd1c2b] px-4 py-2.5 text-xs sm:text-sm font-extrabold text-white shadow-md transition-colors"
            >
              <Plus className="h-4 w-4 stroke-[3]" />
              <span>Post Another Job</span>
            </Link>

            <Link
              href="/jobs/employer-dashboard/jobs"
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 px-3.5 py-2.5 text-xs sm:text-sm font-bold text-white transition-colors"
            >
              <Briefcase className="h-4 w-4" />
              <span>My Posted Jobs</span>
            </Link>

            <button
              type="button"
              onClick={() => setDismissed(true)}
              aria-label="Close banner"
              className="rounded-lg p-1.5 text-white/70 hover:bg-white/10 hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
