"use client";

import { useEffect, useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Building2, UserCheck, Sparkles, ArrowRight } from "lucide-react";
import { setVisitorModeCookieAction, switchUserRoleAction } from "@/actions/auth";
import { useJobPath } from "@/components/jobsewa/portal-link";

interface RoleOnboardingGateProps {
  initialVisitorMode?: string | null;
  isLoggedIn?: boolean;
}

const ONE_WEEK_MS = 7 * 24 * 60 * 60 * 1000;
const PROMPT_TIMESTAMP_KEY = "jobsewa_role_prompt_ts_v2";

export function RoleOnboardingGate({
  initialVisitorMode,
  isLoggedIn = false,
}: RoleOnboardingGateProps) {
  const router = useRouter();
  const jp = useJobPath();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    // Only auto-show on the homepage ("/")
    if (pathname !== "/") {
      setOpen(false);
      return;
    }

    if (typeof window === "undefined") return;

    const lastPromptRaw = window.localStorage.getItem(PROMPT_TIMESTAMP_KEY);
    const lastPromptTs = lastPromptRaw ? Number(lastPromptRaw) : 0;
    const now = Date.now();

    // Show if never chosen or if 7 days (1 week) have passed since last choice
    if (!lastPromptTs || now - lastPromptTs >= ONE_WEEK_MS || !initialVisitorMode) {
      setOpen(true);
    }
  }, [initialVisitorMode, pathname]);

  if (!open) return null;

  const recordWeeklyTimestamp = (mode: "employer" | "employee") => {
    if (typeof window !== "undefined") {
      window.localStorage.setItem("jobsewa_visitor_mode", mode);
      window.localStorage.setItem(PROMPT_TIMESTAMP_KEY, String(Date.now()));
      document.cookie = `jobsewa_visitor_mode=${mode}; path=/; max-age=604800; samesite=lax`;
    }
  };

  const handleSelectEmployer = () => {
    recordWeeklyTimestamp("employer");
    setOpen(false);
    startTransition(async () => {
      if (isLoggedIn) {
        await switchUserRoleAction("employer");
      } else {
        await setVisitorModeCookieAction("employer");
      }
      router.push(jp("/jobs/hire"));
      router.refresh();
    });
  };

  const handleSelectEmployee = () => {
    recordWeeklyTimestamp("employee");
    setOpen(false);
    startTransition(async () => {
      if (isLoggedIn) {
        await switchUserRoleAction("applicant");
      } else {
        await setVisitorModeCookieAction("employee");
      }
      router.refresh();
    });
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/75 p-3 sm:p-4 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl">
        {/* Compact Graceful Header */}
        <div className="bg-gradient-to-r from-[#0d3056] via-[#134074] to-[#1d4ed8] px-4 py-5 text-center text-white sm:px-6 sm:py-6">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-blue-100">
            <Sparkles className="h-3 w-3 text-amber-300" />
            Welcome to Job Sewa
          </span>
          <h2 className="mt-2 text-xl font-extrabold tracking-tight sm:text-2xl">
            Are You an Employer or Employee?
          </h2>
          <p className="mt-1 text-xs text-blue-100 sm:text-sm">
            Choose your role to continue — you can switch anytime in 1 tap.
          </p>
        </div>

        {/* Side-by-Side 2 Columns on BOTH Mobile and Desktop */}
        <div className="grid grid-cols-2 gap-2.5 p-3.5 sm:gap-4 sm:p-6">
          {/* Column 1: Employer */}
          <button
            type="button"
            disabled={isPending}
            onClick={handleSelectEmployer}
            className="group flex flex-col justify-between rounded-2xl border-2 border-rose-100 bg-rose-50/40 p-3.5 sm:p-5 text-center transition-all hover:border-[#d32f2f] hover:bg-rose-50 hover:shadow-lg focus:outline-none cursor-pointer"
          >
            <div className="flex flex-col items-center">
              <div className="flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-2xl bg-[#d32f2f] text-white shadow-md transition-transform group-hover:scale-105">
                <Building2 className="h-6 w-6 sm:h-7 sm:w-7" />
              </div>
              <span className="mt-2 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                Free Job Post
              </span>
              <h3 className="mt-2 text-base sm:text-xl font-extrabold text-slate-900">
                Employer
              </h3>
              <p className="mt-1.5 text-xs sm:text-sm font-medium text-slate-600 leading-snug">
                Get the most appropriate staff for your business.
              </p>
            </div>

            <div className="mt-4 flex w-full items-center justify-center gap-1 rounded-xl bg-[#d32f2f] px-2.5 py-2.5 text-xs sm:text-sm font-bold text-white shadow-xs transition-colors group-hover:bg-[#b71c1c]">
              <span>Post Job</span>
              <ArrowRight className="h-3.5 w-3.5 shrink-0" />
            </div>
          </button>

          {/* Column 2: Employee */}
          <button
            type="button"
            disabled={isPending}
            onClick={handleSelectEmployee}
            className="group flex flex-col justify-between rounded-2xl border-2 border-blue-100 bg-blue-50/40 p-3.5 sm:p-5 text-center transition-all hover:border-blue-600 hover:bg-blue-50 hover:shadow-lg focus:outline-none cursor-pointer"
          >
            <div className="flex flex-col items-center">
              <div className="flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-md transition-transform group-hover:scale-105">
                <UserCheck className="h-6 w-6 sm:h-7 sm:w-7" />
              </div>
              <span className="mt-2 rounded-full bg-blue-100 px-2 py-0.5 text-[10px] font-bold text-blue-800">
                500+ Open Jobs
              </span>
              <h3 className="mt-2 text-base sm:text-xl font-extrabold text-slate-900">
                Employee
              </h3>
              <p className="mt-1.5 text-xs sm:text-sm font-medium text-slate-600 leading-snug">
                Get your dream job that matches your interest and skill.
              </p>
            </div>

            <div className="mt-4 flex w-full items-center justify-center gap-1 rounded-xl bg-blue-600 px-2.5 py-2.5 text-xs sm:text-sm font-bold text-white shadow-xs transition-colors group-hover:bg-blue-700">
              <span>Find Jobs</span>
              <ArrowRight className="h-3.5 w-3.5 shrink-0" />
            </div>
          </button>
        </div>
      </div>
    </div>
  );
}
