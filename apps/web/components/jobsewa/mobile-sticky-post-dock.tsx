"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { Plus } from "lucide-react";
import { JobLink as Link } from "@/components/jobsewa/portal-link";
import { extractLocaleFromPath } from "@/lib/locale";

/**
 * Sticky Row 2 inside JobSewa's top sticky header on mobile (< md).
 * Shows the full-width "+ Post Jobs" CTA on all JobSewa pages except while already on /jobs/hire.
 */
export function JobSewaMobileStickyHeaderRow() {
  const pathname = usePathname() || "/";
  const { strippedPath } = extractLocaleFromPath(pathname);
  const clean =
    strippedPath.length > 1 && strippedPath.endsWith("/")
      ? strippedPath.slice(0, -1)
      : strippedPath;

  if (clean === "/hire" || clean === "/jobs/hire") {
    return null;
  }

  return (
    <div
      role="region"
      aria-label="Post Job quick action"
      className="md:hidden border-t border-white/15 bg-[#0d3056] px-3 py-2"
    >
      <Link
        href="/jobs/hire"
        className="animate-post-job w-full inline-flex items-center justify-center gap-2 min-h-[46px] px-4 py-2 rounded-xl bg-[#d62633] hover:bg-[#bd1c2b] active:scale-[0.98] text-white font-extrabold text-[15px] tracking-wide shadow-md ring-1 ring-white/25 transition-all"
      >
        <Plus className="w-5 h-5 stroke-[3] shrink-0" />
        <span>Post Job</span>
      </Link>
    </div>
  );
}
