import { getCurrentUser } from "@/actions/auth";
import { getAgencySettingsAction } from "@/actions/agency";
import { EmployerOnboardingForm } from "@/components/jobsewa/employers/employer-onboarding-form";

export const dynamic = "force-dynamic";

export default async function HireEmployerOnboardingPage() {
  const [user, settings] = await Promise.all([
    getCurrentUser(),
    getAgencySettingsAction(),
  ]);

  return (
    <div className="min-h-screen bg-slate-50 py-8 sm:py-12">
      <div className="container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <EmployerOnboardingForm
          defaultName={user?.name || ""}
          defaultEmail={user?.email || ""}
          defaultPhone={user?.phoneNumber || ""}
          unlockFeeNpr={settings.unlockFeeNpr}
        />
      </div>
    </div>
  );
}
