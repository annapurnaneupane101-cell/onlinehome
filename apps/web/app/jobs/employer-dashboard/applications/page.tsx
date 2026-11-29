import { getCurrentUser } from "@/actions/auth";
import { jobRedirect } from "@/lib/jobsewa/routes-server";
import { Briefcase } from "lucide-react";
import { getEmployerApplications } from "@/actions/employer";
import {
  getAgencySettingsAction,
  getEmployerVacancyUnlocksMap,
} from "@/actions/agency";
import { VacancyApplicationsManager } from "@/components/jobsewa/employers/vacancy-applications-manager";

export const dynamic = "force-dynamic";

export default async function EmployerApplicationsPage() {
  const user = await getCurrentUser();
  if (!user || user.role !== "employer") return await jobRedirect("/jobs/login");

  const [applications, unlockMap, settings] = await Promise.all([
    getEmployerApplications(user.id),
    getEmployerVacancyUnlocksMap(user.id),
    getAgencySettingsAction(),
  ]);

  return (
    <div className="max-w-7xl mx-auto py-2 sm:py-6 space-y-6 sm:space-y-8">
      <div>
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-gray-900">
          Received Applications
        </h2>
        <p className="text-sm sm:text-base text-muted-foreground">
          Posting job vacancies is 100% free. Our Job Sewa Kalanki office screens
          candidates and coordinates verified interviews for your business.
        </p>
      </div>

      {applications.length === 0 ? (
        <div className="text-center py-16 sm:py-20 px-4 bg-gray-50 rounded-xl border border-dashed">
          <Briefcase className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-900">
            No applications yet
          </h3>
          <p className="text-sm text-gray-500">
            When candidates apply to your jobs, they will appear here grouped by
            vacancy.
          </p>
        </div>
      ) : (
        <VacancyApplicationsManager
          applications={applications}
          unlockMap={unlockMap}
          settings={settings}
        />
      )}
    </div>
  );
}
