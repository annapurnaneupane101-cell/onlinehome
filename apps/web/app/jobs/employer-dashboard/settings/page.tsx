import EmployerSettingsForm from "@/components/jobsewa/employers/employer-setting-form";
import { EmployerProfileData } from "@/lib/jobsewa/validators";
import { getCurrentEmployerDetails } from "@/actions/employer";
import { jobRedirect } from "@/lib/jobsewa/routes-server";

const EmployerSettings = async () => {
  const employer = await getCurrentEmployerDetails();
  if (!employer) return await jobRedirect("/jobs/login");

  console.log("currentEmployer: ", employer);

  return (
    <div>
      <EmployerSettingsForm
        initialData={
          {
            name: employer.employerDetails?.name,
            description: employer.employerDetails?.description,
            organizationType: employer.employerDetails?.organizationType,
            teamSize: employer.employerDetails?.teamSize,
            location: employer.employerDetails?.location,
            websiteUrl: employer.employerDetails?.websiteUrl,
            yearOfEstablishment:
              employer.employerDetails?.yearOfEstablishment?.toString(),
            avatarUrl: employer.avatarUrl || undefined,
            bannerImageUrl: employer.employerDetails?.bannerImageUrl || undefined,
          } as unknown as EmployerProfileData
        }
      />
    </div>
  );
};

export default EmployerSettings;
