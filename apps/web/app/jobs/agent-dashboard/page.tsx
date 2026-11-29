import { JobLink as Link } from "@/components/jobsewa/portal-link";
import { jobRedirect } from "@/lib/jobsewa/routes-server";
import { ShieldCheck, UsersRound } from "lucide-react";
import { getCurrentUser } from "@/actions/auth";
import { getAdminAndAgentOverviewData } from "@/actions/agency";
import { AgentTrainingDesk } from "@/components/jobsewa/admin/agent-training-desk";

export const dynamic = "force-dynamic";

export default async function AgentDashboardPage() {
  const user = await getCurrentUser();
  if (!user) return await jobRedirect("/jobs/login");
  if (!user.isAgent && !user.isAdmin && !user.isSupportAdmin) {
    return await jobRedirect("/jobs/dashboard");
  }

  const data = await getAdminAndAgentOverviewData();

  return (
    <div className="min-h-screen bg-slate-50 py-8 sm:py-10">
      <div className="container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Top Agent Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between rounded-3xl bg-gradient-to-r from-[#0d3056] to-[#134074] p-6 sm:p-8 text-white shadow-lg">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-cyan-400/20 px-3 py-1 text-xs font-bold text-cyan-200">
              <UsersRound className="h-4 w-4" />
              Job Sewa Kalanki Office — Recruitment &amp; Training Desk
            </span>
            <h1 className="mt-2 text-2xl sm:text-3xl font-extrabold">
              Agent Candidate Matching &amp; Training Pipeline
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-blue-100">
              Call job seekers to our Kalanki office, conduct training (Nominal
              Fee: Rs. {data.settings.trainingFeeNpr}), and submit trained
              employees to employers.
            </p>
          </div>

          {(user.isAdmin || user.isSupportAdmin) && (
            <Link
              href="/jobs/admin-dashboard"
              className="inline-flex items-center gap-2 rounded-xl bg-amber-400 hover:bg-amber-300 px-4 py-2.5 text-xs sm:text-sm font-extrabold text-slate-950 w-fit"
            >
              <ShieldCheck className="h-4 w-4" />
              <span>Admin Control Center</span>
            </Link>
          )}
        </div>

        <AgentTrainingDesk
          applications={data.applications}
          leads={data.leads}
          defaultTrainingFeeNpr={data.settings.trainingFeeNpr}
        />
      </div>
    </div>
  );
}
