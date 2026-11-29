import RegistrationForm from "@/components/jobsewa/auth/register-form";
import { getCurrentUser } from "@/actions/auth";
import { jobRedirect } from "@/lib/jobsewa/routes-server";

const Registration = async ({
  searchParams,
}: {
  searchParams: Promise<{
    error?: string | string[];
    role?: string | string[];
    redirect?: string | string[];
  }>;
}) => {
  const user = await getCurrentUser();
  const { error, role: rawRole, redirect: redirectParam } = await searchParams;
  const targetRedirect = Array.isArray(redirectParam)
    ? redirectParam[0]
    : redirectParam;

  if (user) {
    if (targetRedirect && targetRedirect.startsWith("/")) {
      return await jobRedirect(targetRedirect);
    }
    if (user.role === "applicant") return await jobRedirect("/jobs/dashboard");
    if (user.role === "employer") return await jobRedirect("/jobs/employer-dashboard");
  }

  const oauthError = Array.isArray(error) ? error[0] : error;
  const roleParam = Array.isArray(rawRole) ? rawRole[0] : rawRole;
  const initialRole: "applicant" | "employer" =
    roleParam === "employer" ? "employer" : "applicant";

  return (
    <>
      <RegistrationForm
        oauthError={oauthError}
        initialRole={initialRole}
      />
    </>
  );
};

export default Registration;
