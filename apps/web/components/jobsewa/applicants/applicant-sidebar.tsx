"use client";

import { logoutUserAction } from "@/actions/auth";
import { isActiveLink } from "@/lib/jobsewa/utils";
import { cn } from "@/lib/jobsewa/utils";
import { LogOut } from "lucide-react";
import Image from "next/image";
import { JobLink as Link } from "@/components/jobsewa/portal-link";
import { usePathname } from "next/navigation";
import { applicantNavItems } from "@/lib/jobsewa/validators";
import { BRAND_ASSETS } from "@/lib/jobsewa/supabase";

const ApplicantSidebar = () => {
  const pathname = usePathname();

  return (
    <>
      {/* Mobile & Tablet Horizontal Navigation Bar (< lg) */}
      <div className="lg:hidden sticky top-16 z-30 w-full bg-card border-b border-border px-4 py-2.5">
        <div className="flex items-center justify-between gap-2 mb-2">
          <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
            Applicant Dashboard
          </span>
          <button
            onClick={logoutUserAction}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-50 rounded-md transition-colors"
          >
            <LogOut className="h-3.5 w-3.5" />
            Log out
          </button>
        </div>
        <nav className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {applicantNavItems.map((item) => {
            const Icon = item.icon;
            const active = isActiveLink(pathname, item.href, item.exact);

            return (
              <Link
                key={item.name}
                href={item.href || "#"}
                className={cn(
                  "flex items-center gap-2 px-3 py-1.5 text-sm font-medium rounded-lg whitespace-nowrap transition-colors shrink-0",
                  active
                    ? "text-primary bg-primary/10"
                    : "text-muted-foreground hover:text-foreground hover:bg-accent",
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {item.name}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Desktop Sticky Sidebar (lg+) */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 lg:sticky lg:top-16 lg:h-[calc(100vh-4rem)] bg-card border-r border-border">
        <div className="p-6 space-y-2">
          <Link href="/jobs" className="flex items-center gap-2.5">
            <div className="relative h-8 w-8 rounded-lg overflow-hidden border border-blue-100 shrink-0">
              <Image
                src={BRAND_ASSETS.logo}
                alt="Job Sewa Logo"
                fill
                sizes="32px"
                className="object-cover"
              />
            </div>
            <span className="font-bold text-base text-blue-700">Job Sewa</span>
            <span className="rounded bg-red-600 px-1.5 py-0.5 text-xs font-bold text-white">
              जब सेवा
            </span>
          </Link>
          <h2 className="text-xs font-medium text-muted-foreground uppercase tracking-wide pt-1">
            Applicant Dashboard
          </h2>
        </div>

        <nav className="px-3 space-y-1 flex-1 overflow-y-auto">
          {applicantNavItems.map((item) => {
            const Icon = item.icon;
            const active = isActiveLink(pathname, item.href, item.exact);

            return (
              <Link
                key={item.name}
                href={item.href || "#"}
                className={cn(
                  "flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-lg transition-colors",
                  active
                    ? "text-primary bg-primary/10"
                    : "text-muted-foreground hover:text-foreground hover:bg-accent",
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {item.name}
              </Link>
            );
          })}
        </nav>

        <div className="p-3 border-t border-border mt-auto">
          <button
            onClick={logoutUserAction}
            className="flex items-center gap-3 px-3 py-2 text-sm font-medium text-muted-foreground hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors w-full"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            Log-out
          </button>
        </div>
      </aside>
    </>
  );
};

export default ApplicantSidebar;
