import LoginForm from "@/components/jobsewa/auth/login-form";
import { getCurrentUser } from "@/actions/auth";
import { jobRedirect } from "@/lib/jobsewa/routes-server";

const LoginPage = async ({
  searchParams,
}: {
  searchParams: Promise<{
    error?: string | string[];
    redirect?: string | string[];
  }>;
}) => {
  const user = await getCurrentUser();
  const { error, redirect: redirectParam } = await searchParams;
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

  return (
    <>
      <LoginForm oauthError={oauthError} />
    </>
  );
};

export default LoginPage;
