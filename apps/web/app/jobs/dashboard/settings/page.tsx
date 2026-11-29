// "use client";

import ApplicantSettingsForm from "@/components/jobsewa/applicants/applicant-settings-form";
import { getApplicantProfileData } from "@/actions/applicant";
import { getCurrentUser } from "@/actions/auth";
import { jobRedirect } from "@/lib/jobsewa/routes-server";

export default async function SettingsPage() {
  const user = await getCurrentUser();

  if (!user) return await jobRedirect("/jobs/login");

  const initialData = await getApplicantProfileData(user.id);

  return (
    <div className="max-w-4xl mx-auto space-y-8 py-8">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Profile Settings</h2>
        <p className="text-muted-foreground">
          Manage your personal information and professional profile.
        </p>
      </div>

      <ApplicantSettingsForm initialData={initialData} />
    </div>
  );
}
