"use client";

import React, { useState, useTransition } from "react";
import { JobLink as Link } from "@/components/jobsewa/portal-link";
import { useRouter } from "next/navigation";
import {
  LayoutDashboard,
  UserPen,
  Heart,
  Briefcase,
  FileText,
  PlusCircle,
  LogOut,
  ChevronDown,
  Headset,
  ArrowLeftRight,
  ShieldCheck,
  UsersRound,
} from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/jobsewa/ui/popover";
import { logoutUserAction, switchUserRoleAction } from "@/actions/auth";

export interface UserAvatarMenuUser {
  id: number;
  name: string;
  userName?: string;
  email: string;
  role: string;
  systemRole?: string;
  isAdmin?: boolean;
  isAgent?: boolean;
  avatarUrl?: string | null;
  isSupportAdmin?: boolean;
}

interface UserAvatarMenuProps {
  user: UserAvatarMenuUser;
}

function getInitials(name: string): string {
  const parts = (name || "U").trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  return (parts[0]?.slice(0, 2) || "JS").toUpperCase();
}

export default function UserAvatarMenu({ user }: UserAvatarMenuProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [imgError, setImgError] = useState(false);
  const [isPending, startTransition] = useTransition();

  const isEmployer = user.role === "employer";
  const isAdmin = Boolean(user.isAdmin || user.isSupportAdmin || user.systemRole === "admin");
  const isAgent = Boolean(isAdmin || user.isAgent || user.systemRole === "agent");
  const dashboardHref = isEmployer ? "/jobs/employer-dashboard" : "/jobs/dashboard";
  const editProfileHref = isEmployer
    ? "/jobs/employer-dashboard/settings"
    : "/jobs/dashboard/settings";

  const showImage = Boolean(user.avatarUrl) && !imgError;

  const handleSwitchRole = () => {
    const nextRole = isEmployer ? "applicant" : "employer";
    setOpen(false);
    startTransition(async () => {
      const res = await switchUserRoleAction(nextRole);
      if (res.status === "SUCCESS" && res.redirectTo) {
        router.push(res.redirectTo);
        router.refresh();
      }
    });
  };

  const handleLogout = () => {
    setOpen(false);
    startTransition(async () => {
      await logoutUserAction();
    });
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label="Open profile menu"
          className="inline-flex items-center gap-1.5 rounded-full p-0.5 pr-0.5 md:pr-1.5 bg-white/10 hover:bg-white/20 border border-white/25 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 shrink-0"
        >
          <span className="w-8 h-8 sm:w-9 sm:h-9 rounded-full overflow-hidden bg-gradient-to-br from-blue-500 to-indigo-600 text-white font-bold text-xs sm:text-sm flex items-center justify-center shrink-0">
            {showImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={user.avatarUrl as string}
                alt={user.name}
                onError={() => setImgError(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <span>{getInitials(user.name)}</span>
            )}
          </span>
          <ChevronDown className="hidden md:block w-3.5 h-3.5 text-slate-200 shrink-0" />
        </button>
      </PopoverTrigger>

      <PopoverContent
        align="end"
        sideOffset={10}
        className="w-64 p-0 rounded-2xl border border-slate-200 bg-white shadow-xl overflow-hidden"
      >
        {/* User Summary */}
        <div className="px-4 py-3.5 bg-slate-50/80 border-b border-slate-100 flex items-center gap-3">
          <span className="w-10 h-10 rounded-full overflow-hidden bg-gradient-to-br from-blue-500 to-indigo-600 text-white font-bold text-sm flex items-center justify-center shrink-0">
            {showImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={user.avatarUrl as string}
                alt={user.name}
                onError={() => setImgError(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <span>{getInitials(user.name)}</span>
            )}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-slate-900 truncate">
              {user.name}
            </p>
            <p className="text-xs text-slate-500 truncate">{user.email}</p>
            <span className="inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide bg-blue-100 text-blue-700">
              {isEmployer ? "Employer" : "Job Seeker"}
            </span>
          </div>
        </div>

        {/* Navigation Actions */}
        <div className="p-1.5 space-y-0.5">
          {isAdmin && (
            <Link
              href="/jobs/admin-dashboard"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-bold text-indigo-800 bg-indigo-50 hover:bg-indigo-100 transition-colors"
            >
              <ShieldCheck className="w-4 h-4 text-indigo-700 shrink-0" />
              <span>Admin Control Panel</span>
            </Link>
          )}
          {isAgent && (
            <Link
              href="/jobs/agent-dashboard"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-bold text-blue-800 bg-blue-50 hover:bg-blue-100 transition-colors"
            >
              <UsersRound className="w-4 h-4 text-blue-700 shrink-0" />
              <span>Agent &amp; Training Desk</span>
            </Link>
          )}
          {user.isSupportAdmin && (
            <Link
              href="/jobs/support-inbox"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-bold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 transition-colors"
            >
              <Headset className="w-4 h-4 text-emerald-700 shrink-0" />
              <span>Support Inbox &amp; Alerts</span>
            </Link>
          )}
          <button
            type="button"
            disabled={isPending}
            onClick={handleSwitchRole}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-bold text-amber-900 bg-amber-50 hover:bg-amber-100 transition-colors cursor-pointer disabled:opacity-50"
          >
            <ArrowLeftRight className="w-4 h-4 text-amber-700 shrink-0" />
            <span>
              {isEmployer
                ? "Switch to Employee (Find Jobs)"
                : "Switch to Employer (Post Job)"}
            </span>
          </button>
          <Link
            href={dashboardHref}
            onClick={() => setOpen(false)}
            className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-100 hover:text-[#0d3056] transition-colors"
          >
            <LayoutDashboard className="w-4 h-4 text-slate-500 shrink-0" />
            <span>Dashboard</span>
          </Link>

          <Link
            href={editProfileHref}
            onClick={() => setOpen(false)}
            className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-100 hover:text-[#0d3056] transition-colors"
          >
            <UserPen className="w-4 h-4 text-slate-500 shrink-0" />
            <span>Edit Profile</span>
          </Link>

          {!isEmployer ? (
            <>
              <Link
                href="/jobs/dashboard/saved-jobs"
                onClick={() => setOpen(false)}
                className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-semibold text-slate-700 hover:bg-rose-50 hover:text-rose-600 transition-colors"
              >
                <Heart className="w-4 h-4 text-rose-500 shrink-0" />
                <span>Liked Jobs</span>
              </Link>
              <Link
                href="/jobs/dashboard/applied-jobs"
                onClick={() => setOpen(false)}
                className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-100 hover:text-[#0d3056] transition-colors"
              >
                <Briefcase className="w-4 h-4 text-slate-500 shrink-0" />
                <span>Applied Jobs</span>
              </Link>
            </>
          ) : (
            <>
              <Link
                href="/jobs/employer-dashboard/jobs/create"
                onClick={() => setOpen(false)}
                className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-100 hover:text-[#0d3056] transition-colors"
              >
                <PlusCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Post a Job</span>
              </Link>
              <Link
                href="/jobs/employer-dashboard/jobs"
                onClick={() => setOpen(false)}
                className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-100 hover:text-[#0d3056] transition-colors"
              >
                <Briefcase className="w-4 h-4 text-slate-500 shrink-0" />
                <span>My Jobs</span>
              </Link>
              <Link
                href="/jobs/employer-dashboard/applications"
                onClick={() => setOpen(false)}
                className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-100 hover:text-[#0d3056] transition-colors"
              >
                <FileText className="w-4 h-4 text-slate-500 shrink-0" />
                <span>Applications</span>
              </Link>
            </>
          )}
        </div>

        {/* Sign Out */}
        <div className="p-1.5 border-t border-slate-100">
          <button
            type="button"
            disabled={isPending}
            onClick={handleLogout}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-semibold text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer disabled:opacity-50"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>{isPending ? "Signing out..." : "Sign Out"}</span>
          </button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
