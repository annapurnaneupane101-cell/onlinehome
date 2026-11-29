import { JobLink as Link } from "@/components/jobsewa/portal-link";
import { ArrowRight, UserCircle } from "lucide-react";
import { Button } from "@/components/jobsewa/ui/button";
import { getCurrentUser } from "@/actions/auth";
import { jobRedirect } from "@/lib/jobsewa/routes-server";
import { getApplicantProfileData } from "@/actions/applicant";

export async function ApplicantProfileStatus() {
  const user = await getCurrentUser();
  if (!user) return await jobRedirect("/jobs/login");

  const profileData = await getApplicantProfileData(user.id);

  const isCompleted = !!(
    profileData?.location &&
    profileData?.biography &&
    profileData?.experience &&
    profileData?.resumeUrl
  );

  if (isCompleted) {
    return null;
  }

  return (
    <div className="relative overflow-hidden rounded-xl bg-red-500 p-4 sm:p-6 text-white shadow-md">
      <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10" />
      <div className="absolute right-20 bottom-[-50px] h-24 w-24 rounded-full bg-white/10" />

      <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-4 sm:gap-6">
        <div className="flex items-start sm:items-center gap-3.5 sm:gap-4">
          <div className="flex h-12 w-12 sm:h-16 sm:w-16 shrink-0 items-center justify-center rounded-full bg-red-400">
            <UserCircle className="h-7 w-7 sm:h-10 sm:w-10 text-white" />
          </div>
          <div>
            <h3 className="text-base sm:text-lg font-semibold">
              Your profile editing is not completed.
            </h3>
            <p className="text-red-100 text-sm mt-1">
              Complete your profile editing &amp; build your custom Resume to
              get better job recommendations.
            </p>
          </div>
        </div>

        <Link href="/jobs/dashboard/settings" className="w-full sm:w-auto shrink-0">
          <Button
            variant="secondary"
            className="w-full sm:w-auto whitespace-nowrap bg-white text-red-600 hover:bg-gray-100 font-semibold"
          >
            Edit Profile
            <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
        </Link>
      </div>
    </div>
  );
}
