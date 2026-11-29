import { NextResponse, type NextRequest } from "next/server";
import { cookies } from "next/headers";
import { createSupabaseServerClient as createClient } from "@/actions/auth";
import { enableSelfServiceCapability, resolveUnifiedIdentity } from "@onlinehome/core";
import { withBasePath } from "@/lib/jobsewa/utils";
import { isJobSewaHost, toJobPath } from "@/lib/jobsewa/routes";

const SIGNUP_ROLE_COOKIE = "rs_signup_role";

/**
 * GET /jobs/auth/callback (and /auth/callback on jobsewa.org)
 * 100% Supabase Auth OAuth PKCE callback for Google & Facebook.
 */
export async function GET(request: NextRequest) {
  const { origin, searchParams } = request.nextUrl;
  const host =
    request.headers.get("x-forwarded-host") ||
    request.headers.get("host") ||
    "";
  const isStandalone = isJobSewaHost(host);
  const code = searchParams.get("code");
  const rawNext = searchParams.get("next");
  const safeNext =
    rawNext && rawNext.startsWith("/") && !rawNext.startsWith("//")
      ? toJobPath(rawNext, isStandalone)
      : toJobPath("/jobs", isStandalone);

  const failTo = (error: string) =>
    NextResponse.redirect(
      `${origin}${withBasePath(toJobPath(`/jobs/login?error=${error}`, isStandalone))}`,
    );

  if (!code) {
    const providerError = searchParams.get("error");
    if (providerError === "access_denied") return failTo("oauth_cancelled");
    return failTo(providerError ? "oauth_server_error" : "oauth_failed");
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);

  if (error || !data?.user) {
    console.error("[jobs/auth/callback] exchangeCodeForSession failed:", error?.message);
    return failTo("oauth_failed");
  }

  const cookieStore = await cookies();
  const roleHint =
    cookieStore.get(SIGNUP_ROLE_COOKIE)?.value === "employer" ? "employer" : "applicant";
  cookieStore.delete({ name: SIGNUP_ROLE_COOKIE, path: "/" });

  // Clean up any stale Supabase project cookies & legacy JobSewa cookies
  const currentRef = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL!).hostname.split(".")[0];
  for (const { name } of cookieStore.getAll()) {
    if (name.startsWith("sb-") && !name.startsWith(`sb-${currentRef}-`)) {
      cookieStore.delete({ name, path: "/" });
    }
  }
  for (const legacy of ["session", "rs_persona", "rs_active_user_id"]) {
    cookieStore.delete({ name: legacy, path: "/" });
  }

  try {
    const identity = await resolveUnifiedIdentity(data.user, { signupRoleHint: roleHint });
    if (roleHint === "employer" && !identity.isEmployer) {
      await enableSelfServiceCapability(identity, "employer");
    }
    cookieStore.set("jobsewa_workspace_mode", roleHint, {
      path: "/",
      sameSite: "lax",
      maxAge: 30 * 24 * 60 * 60,
    });
  } catch (syncErr) {
    console.error("[jobs/auth/callback] Identity sync failed:", syncErr);
    return failTo("oauth_failed");
  }

  return NextResponse.redirect(`${origin}${withBasePath(safeNext)}`);
}
