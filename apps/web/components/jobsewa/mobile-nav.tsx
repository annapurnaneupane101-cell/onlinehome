"use client";

import { useState, useEffect } from "react";
import { JobLink as Link } from "@/components/jobsewa/portal-link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  Menu,
  X,
  Home,
  Briefcase,
  Building2,
  LayoutDashboard,
  LogIn,
  UserPlus,
  LogOut,
  Phone,
  MapPin,
  Heart,
  UserPen,
  Headset,
  Download,
  Plus,
} from "lucide-react";
import { logoutUserAction } from "@/actions/auth";
import { withBasePath } from "@/lib/jobsewa/utils";
import { useAuth } from "@/contexts/AuthContext";
import { useLocale } from "@/contexts/LocaleContext";
import LocaleSwitcher from "@/components/LocaleSwitcher";

interface MobileNavProps {
  user: {
    id: number;
    name: string;
    email: string;
    role: string;
    isSupportAdmin?: boolean;
  } | null;
  propertiesHref?: string;
}

export function MobileNav({ user, propertiesHref = "/" }: MobileNavProps) {
  const [isOpen, setIsOpen] = useState(false);
  const pathname = usePathname();
  const { openAuthModal } = useAuth();
  const { dict } = useLocale();

  // Close mobile menu when route changes
  useEffect(() => {
    setIsOpen(false);
  }, [pathname]);

  const dashboardHref =
    user?.role === "employer" ? "/jobs/employer-dashboard" : "/jobs/dashboard";

  return (
    <div>
      {/* 3-bar Hamburger Menu Button - Available on both mobile & desktop */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-label={isOpen ? "Close navigation menu" : "Open navigation menu"}
        aria-expanded={isOpen}
        className="h-9 w-9 sm:h-10 sm:w-10 rounded-lg sm:rounded-xl flex items-center justify-center text-white hover:bg-white/10 active:bg-white/15 transition-colors cursor-pointer shrink-0"
      >
        {isOpen ? (
          <X className="h-6 w-6 text-white" />
        ) : (
          <Menu className="h-6 w-6 text-white" />
        )}
      </button>

      {isOpen && (
        <>
          {/* Dark Backdrop */}
          <div
            className="fixed inset-0 top-16 sm:top-20 z-[1040] bg-black/60 backdrop-blur-sm animate-in fade-in duration-150"
            onClick={() => setIsOpen(false)}
          />

          {/* Slide-down Branded Drawer */}
          <div className="fixed inset-x-0 top-16 sm:top-20 z-[1050] max-h-[calc(100dvh-4rem)] overflow-y-auto border-b border-[#143e6f] bg-[#0d3056] text-white px-4 sm:px-5 py-5 sm:py-6 shadow-2xl animate-in slide-in-from-top-2 duration-150">
            <div className="flex items-center justify-between pb-4 border-b border-white/10">
              <Link
                href="/jobs"
                onClick={() => setIsOpen(false)}
                className="flex items-center gap-2"
              >
                <div className="relative h-12 w-auto aspect-[111/87]">
                  <Image
                    src={withBasePath("/jobsewa-logo@3x.png")}
                    alt="Job Sewa Logo"
                    fill
                    sizes="120px"
                    className="object-contain"
                  />
                </div>
              </Link>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-2 text-white/70 hover:text-white rounded-lg hover:bg-white/10"
                aria-label="Close menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Navigation links */}
            <nav className="flex flex-col space-y-1 mt-4">
              <Link
                href="/jobs/hire"
                onClick={() => setIsOpen(false)}
                className="animate-post-job flex items-center justify-center gap-2 rounded-xl px-4 py-3 mb-1 text-base font-extrabold text-white bg-[#d62633] hover:bg-[#bd1c2b] shadow-md transition-colors"
              >
                <Plus className="h-5 w-5 stroke-[3] shrink-0" />
                Post Job
              </Link>
              <a
                href={propertiesHref}
                onClick={() => setIsOpen(false)}
                className="flex items-center gap-3.5 rounded-xl px-4 py-3 text-base font-bold text-emerald-300 bg-emerald-500/15 border border-emerald-400/30 hover:bg-emerald-500/25 transition-colors"
              >
                <Home className="h-5 w-5 text-emerald-300 shrink-0" />
                {dict.jobsPortal.propertiesMenu}
              </a>
              <Link
                href="/jobs"
                onClick={() => setIsOpen(false)}
                className="flex items-center gap-3.5 rounded-xl px-4 py-3 text-base font-semibold text-white/90 hover:bg-white/10 hover:text-yellow-400 transition-colors"
              >
                <Home className="h-5 w-5 text-yellow-400 shrink-0" />
                {dict.nav.home}
              </Link>
              <Link
                href="/jobs/browse"
                onClick={() => setIsOpen(false)}
                className="flex items-center gap-3.5 rounded-xl px-4 py-3 text-base font-semibold text-white/90 hover:bg-white/10 hover:text-yellow-400 transition-colors"
              >
                <Briefcase className="h-5 w-5 text-yellow-400 shrink-0" />
                {dict.nav.findJobs}
              </Link>
              <Link
                href="/jobs#our-employers"
                onClick={() => setIsOpen(false)}
                className="flex items-center gap-3.5 rounded-xl px-4 py-3 text-base font-semibold text-white/90 hover:bg-white/10 hover:text-yellow-400 transition-colors"
              >
                <Building2 className="h-5 w-5 text-yellow-400 shrink-0" />
                {dict.jobsPortal.ourEmployers}
              </Link>
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  if (typeof window !== "undefined") {
                    window.dispatchEvent(
                      new CustomEvent("jobsewa:open-pwa-install")
                    );
                  }
                }}
                className="flex items-center gap-3.5 rounded-xl px-4 py-3 text-base font-bold text-emerald-300 hover:bg-white/10 transition-colors text-left cursor-pointer"
              >
                <Download className="h-5 w-5 text-emerald-400 shrink-0" />
                {dict.jobsPortal.installApp}
              </button>
              {user?.role === "employer" && (
                <Link
                  href="/jobs/roomsewa-sync"
                  onClick={() => setIsOpen(false)}
                  className="flex items-center gap-3.5 rounded-xl px-4 py-3 text-base font-semibold text-emerald-400 hover:bg-white/10 transition-colors"
                >
                  <LayoutDashboard className="h-5 w-5 text-emerald-400 shrink-0" />
                  {dict.jobsPortal.roomSewaSync}
                </Link>
              )}
            </nav>

            {/* Language switcher inside drawer */}
            <div className="mt-4 flex items-center justify-between rounded-xl bg-white/10 border border-white/15 px-3.5 py-2.5">
              <span className="text-xs font-bold uppercase tracking-wider text-white/80">
                {dict.common.language}
              </span>
              <LocaleSwitcher variant="dark" showIcon={false} />
            </div>

            {/* User Account / Auth Section */}
            <div className="mt-4 pt-4 border-t border-white/10 flex flex-col gap-2.5">
              {!user ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setIsOpen(false);
                      openAuthModal({ mode: "signin" });
                    }}
                    className="flex items-center justify-center gap-2 h-11 w-full rounded-xl border border-white/20 bg-white/10 text-base font-semibold text-white hover:bg-white/15 transition-colors cursor-pointer"
                  >
                    <LogIn className="h-5 w-5" />
                    {dict.nav.login}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsOpen(false);
                      openAuthModal({ mode: "signup" });
                    }}
                    className="flex items-center justify-center gap-2 h-11 w-full rounded-xl bg-amber-400 hover:bg-amber-300 text-base font-bold text-[#0d3056] shadow-sm transition-colors cursor-pointer"
                  >
                    <UserPlus className="h-5 w-5" />
                    {dict.nav.signup}
                  </button>
                </>
              ) : (
                <>
                  <div className="px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-sm text-slate-300">
                    {dict.jobsPortal.signedInAs}{" "}
                    <span className="font-bold text-white">{user.name}</span>
                    <span className="ml-2 text-xs uppercase px-2 py-0.5 rounded bg-blue-600/80 text-white font-semibold">
                      {user.role}
                    </span>
                  </div>
                  <Link
                    href={dashboardHref}
                    onClick={() => setIsOpen(false)}
                    className="flex items-center gap-3 rounded-xl px-4 py-3 text-base font-semibold text-white bg-white/10 hover:bg-white/15 transition-colors"
                  >
                    <LayoutDashboard className="h-5 w-5 text-yellow-400" />
                    {dict.jobsPortal.goToDashboard}
                  </Link>
                  {user.isSupportAdmin && (
                    <Link
                      href="/jobs/support-inbox"
                      onClick={() => setIsOpen(false)}
                      className="flex items-center gap-3 rounded-xl px-4 py-3 text-base font-bold text-emerald-300 bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/30 transition-colors"
                    >
                      <Headset className="h-5 w-5 text-emerald-300 shrink-0" />
                      {dict.jobsPortal.supportInbox}
                    </Link>
                  )}
                  {user.role !== "employer" && (
                    <Link
                      href="/jobs/dashboard/saved-jobs"
                      onClick={() => setIsOpen(false)}
                      className="flex items-center gap-3 rounded-xl px-4 py-3 text-base font-semibold text-white bg-white/10 hover:bg-white/15 transition-colors"
                    >
                      <Heart className="h-5 w-5 text-rose-400" />
                      {dict.jobsPortal.likedJobs}
                    </Link>
                  )}
                  <Link
                    href={
                      user.role === "employer"
                        ? "/jobs/employer-dashboard/settings"
                        : "/jobs/dashboard/settings"
                    }
                    onClick={() => setIsOpen(false)}
                    className="flex items-center gap-3 rounded-xl px-4 py-3 text-base font-semibold text-white bg-white/10 hover:bg-white/15 transition-colors"
                  >
                    <UserPen className="h-5 w-5 text-sky-400" />
                    {dict.jobsPortal.editProfile}
                  </Link>
                  <form action={logoutUserAction} className="w-full">
                    <button
                      type="submit"
                      className="flex items-center gap-3 w-full rounded-xl px-4 py-3 text-base font-semibold text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer text-left"
                    >
                      <LogOut className="h-5 w-5 text-red-400" />
                      {dict.jobsPortal.signOut}
                    </button>
                  </form>
                </>
              )}
            </div>

            {/* Office Location & Contact Info */}
            <div className="mt-5 pt-4 border-t border-white/10 text-xs text-slate-400 space-y-2">
              <div className="flex items-start gap-2 text-slate-300 font-medium">
                <MapPin className="w-3.5 h-3.5 text-yellow-400 shrink-0 mt-0.5" />
                <a
                  href="https://maps.app.goo.gl/JYHpqdKowzwXacC38"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-yellow-300 underline underline-offset-2"
                >
                  In front of Napi Karyalaya, Kalanki, Kathmandu (Open Map)
                </a>
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-slate-300">
                <span className="inline-flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <a
                    href="https://wa.me/9779851331644?text=Hello%20Job%20Sewa%2C%20I%20have%20a%20query"
                    target="_blank"
                    rel="noopener noreferrer"
                    data-whatsapp-source="mobile_nav_support"
                    className="hover:text-emerald-300 transition-colors"
                  >
                    +9779851331644
                  </a>
                </span>
                <span>/</span>
                <a
                  href="https://wa.me/9779823144917?text=Hello%20Job%20Sewa%2C%20I%20have%20a%20query"
                  target="_blank"
                  rel="noopener noreferrer"
                  data-whatsapp-source="mobile_nav_partner"
                  className="hover:text-emerald-300 transition-colors"
                >
                  +9779823144917
                </a>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
