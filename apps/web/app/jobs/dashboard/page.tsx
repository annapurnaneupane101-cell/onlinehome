import { jobRedirect } from "@/lib/jobsewa/routes-server";
import { getCurrentUser } from "@/actions/auth";
import { ApplicantStats } from "@/components/jobsewa/applicants/applicant-stats";
import { ApplicantProfileStatus } from "@/components/jobsewa/applicants/applicant-profile-status";
import { RecentApplications } from "@/components/jobsewa/applicants/recent-applications";

export default async function ApplicantDashboard() {
  const user = await getCurrentUser();
  if (!user) return await jobRedirect("/jobs/login");

  return (
    <div className="space-y-6 sm:space-y-8 max-w-7xl mx-auto">
      <div className="flex flex-col gap-1">
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-gray-900">
          Hello, <span className="capitalize">{user.name}</span>
        </h1>
        <p className="text-sm sm:text-base text-gray-500">
          Here is your daily activities and job alerts
        </p>
      </div>

      <ApplicantStats />

      <ApplicantProfileStatus />

      <RecentApplications />
    </div>
  );
}
