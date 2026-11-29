import { JobLink as Link } from "@/components/jobsewa/portal-link";
import { jobRedirect } from "@/lib/jobsewa/routes-server";
import { ShieldCheck, UsersRound, Headset } from "lucide-react";
import { getCurrentUser } from "@/actions/auth";
import { getAdminAndAgentOverviewData } from "@/actions/agency";
import { AdminControlCenter } from "@/components/jobsewa/admin/admin-control-center";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const user = await getCurrentUser();
  if (!user) return await jobRedirect("/jobs/login");
  if (!user.isAdmin && !user.isSupportAdmin) {
    return await jobRedirect(user.isAgent ? "/jobs/agent-dashboard" : "/jobs/dashboard");
  }

  const data = await getAdminAndAgentOverviewData();

  return (
    <div className="min-h-screen bg-slate-50 py-8 sm:py-10">
      <div className="container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Top Admin Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between rounded-3xl bg-gradient-to-r from-[#0d3056] to-[#1e3a8a] p-6 sm:p-8 text-white shadow-lg">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/20 px-3 py-1 text-xs font-bold text-amber-300">
              <ShieldCheck className="h-4 w-4" />
              Job Sewa Super Admin
            </span>
            <h1 className="mt-2 text-2xl sm:text-3xl font-extrabold">
              Admin Control Center
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-blue-100">
              Approve Rs. {data.settings.unlockFeeNpr.toLocaleString()} employer
              vacancy unlocks, manage Kalanki office agents, and adjust dynamic
              pricing.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/jobs/agent-dashboard"
              className="inline-flex items-center gap-2 rounded-xl bg-white/15 hover:bg-white/25 px-4 py-2.5 text-xs sm:text-sm font-bold text-white border border-white/20"
            >
              <UsersRound className="h-4 w-4" />
              <span>Open Agent &amp; Training Desk</span>
            </Link>
            <Link
              href="/jobs/support-inbox"
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-4 py-2.5 text-xs sm:text-sm font-bold text-white"
            >
              <Headset className="h-4 w-4" />
              <span>WhatsApp Leads</span>
            </Link>
          </div>
        </div>

        <AdminControlCenter
          settings={data.settings}
          unlocks={data.unlocks}
          users={data.users}
          canDeployMobile={
            (user.email || "").trim().toLowerCase() === "ashokabrother@gmail.com"
          }
        />
      </div>
    </div>
  );
}
