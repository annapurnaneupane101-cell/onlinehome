"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeftRight } from "lucide-react";
import { switchUserRoleAction, setVisitorModeCookieAction } from "@/actions/auth";
import { useJobPath } from "@/components/jobsewa/portal-link";
import { useLocale } from "@/contexts/LocaleContext";

interface NavbarRoleSwitcherProps {
  currentMode: "employer" | "employee";
  isLoggedIn: boolean;
}

export function NavbarRoleSwitcher({
  currentMode,
  isLoggedIn,
}: NavbarRoleSwitcherProps) {
  const router = useRouter();
  const jp = useJobPath();
  const { dict } = useLocale();
  const [isPending, startTransition] = useTransition();

  const handleToggle = () => {
    const nextMode = currentMode === "employer" ? "employee" : "employer";

    if (typeof window !== "undefined") {
      window.localStorage.setItem("jobsewa_visitor_mode", nextMode);
      document.cookie = `jobsewa_visitor_mode=${nextMode}; path=/; max-age=604800; samesite=lax`;
    }

    startTransition(async () => {
      if (isLoggedIn) {
        await switchUserRoleAction(
          nextMode === "employer" ? "employer" : "applicant"
        );
      } else {
        await setVisitorModeCookieAction(nextMode);
      }

      if (nextMode === "employer") {
        router.push(jp("/jobs/hire"));
      } else {
        router.push(jp("/jobs"));
      }
      router.refresh();
    });
  };

  return (
    <button
      type="button"
      disabled={isPending}
      onClick={handleToggle}
      title="Switch between Employer and Employee mode"
      className="inline-flex items-center justify-center gap-1.5 h-9 sm:h-10 px-2.5 sm:px-3.5 rounded-lg sm:rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-[11px] sm:text-xs border border-white/25 transition-colors shrink-0 whitespace-nowrap cursor-pointer disabled:opacity-60"
    >
      <ArrowLeftRight className="w-3.5 h-3.5 text-amber-300 shrink-0" />
      <span className="hidden sm:inline">
        {currentMode === "employer"
          ? dict.jobsPortal.switchToEmployee
          : dict.jobsPortal.switchToEmployer}
      </span>
      <span className="sm:hidden">
        {currentMode === "employer"
          ? dict.jobsPortal.employee
          : dict.jobsPortal.employer}
      </span>
    </button>
  );
}
