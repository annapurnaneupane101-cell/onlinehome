"use client";

import { Home, ShieldCheck, UsersRound } from "lucide-react";
import { JobLink as Link } from "@/components/jobsewa/portal-link";
import { useLocale } from "@/contexts/LocaleContext";

interface NavbarLinksProps {
  propertiesHref: string;
  isEmployer: boolean;
  showAdmin: boolean;
  showAgent: boolean;
}

export function NavbarLinks({
  propertiesHref,
  isEmployer,
  showAdmin,
  showAgent,
}: NavbarLinksProps) {
  const { dict } = useLocale();

  return (
    <nav className="hidden md:flex items-center gap-5 lg:gap-7 text-[15px] lg:text-base font-bold text-white/95">
      <a
        href={propertiesHref}
        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500/20 border border-emerald-400/40 px-3 py-1.5 text-emerald-200 hover:bg-emerald-500/30 hover:text-white transition-colors"
      >
        <Home className="w-4 h-4" />
        <span>{dict.nav.properties}</span>
      </a>
      <Link href="/jobs" className="hover:text-yellow-400 transition-colors py-1">
        {dict.nav.home}
      </Link>
      <Link
        href="/jobs/browse"
        className="hover:text-yellow-400 transition-colors py-1"
      >
        {dict.nav.findJobs}
      </Link>
      <Link
        href="/jobs/hire"
        className="hover:text-yellow-400 transition-colors py-1"
      >
        {dict.nav.forEmployers}
      </Link>
      {isEmployer && (
        <Link
          href="/jobs/roomsewa-sync"
          className="hover:text-yellow-400 transition-colors text-emerald-400 py-1"
        >
          {dict.jobsPortal.roomSewaSync}
        </Link>
      )}
      {showAdmin && (
        <Link
          href="/jobs/admin-dashboard"
          className="inline-flex items-center gap-1 text-amber-300 hover:text-amber-200 transition-colors py-1"
        >
          <ShieldCheck className="w-4 h-4" />
          <span>{dict.nav.admin}</span>
        </Link>
      )}
      {showAgent && (
        <Link
          href="/jobs/agent-dashboard"
          className="inline-flex items-center gap-1 text-cyan-300 hover:text-cyan-200 transition-colors py-1"
        >
          <UsersRound className="w-4 h-4" />
          <span>{dict.jobsPortal.agentDesk}</span>
        </Link>
      )}
    </nav>
  );
}
