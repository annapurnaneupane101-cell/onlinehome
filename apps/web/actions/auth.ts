"use server";

import { revalidatePath } from "next/cache";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";
import { prisma } from "@onlinehome/db";
import {
  enableSelfServiceCapability,
  getSupabaseAdmin,
  resolveUnifiedIdentity,
  updateUnifiedProfile,
} from "@onlinehome/core";
import type { Capability } from "@onlinehome/schemas";
import {
  LoginUserData,
  loginUserSchema,
  RegisterUserData,
  registerUserSchema,
} from "@/lib/jobsewa/validators";
import { getJobHref, jobRedirect } from "@/lib/jobsewa/routes-server";

export type SystemRole = "admin" | "agent" | "employer" | "applicant";

export type AuthUser = {
  id: number;
  authUserId: string;
  name: string;
  userName: string;
  email: string;
  role: "applicant" | "employer";
  systemRole: SystemRole;
  capabilities: Capability[];
  isAdmin: boolean;
  isAgent: boolean;
  phoneNumber?: string | null;
  avatarUrl?: string | null;
  isSupportAdmin: boolean;
};

export type OAuthProviderId = "google" | "facebook";

export interface OAuthProfile {
  providerAccountId: string;
  email: string | null;
  emailVerified: boolean;
  name: string;
  avatarUrl: string | null;
}

export async function createSupabaseServerClient() {
  const cookieStore = await cookies();
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const supabasePublishableKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_API_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

  return createServerClient(supabaseUrl, supabasePublishableKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet: { name: string; value: string; options?: CookieOptions }[]) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options),
          );
        } catch {
          // Called from a Server Component — safe to ignore
        }
      },
    },
  });
}

function clearLegacyCookies(cookieStore: Awaited<ReturnType<typeof cookies>>) {
  for (const legacy of [
    "session",
    "rs_persona",
    "rs_active_user_id",
    "agent_token",
    "agent_role",
    "agent_id",
    "agent_email",
    "agent_name",
  ]) {
    try {
      cookieStore.delete(legacy);
    } catch {
      // Ignore outside mutating context
    }
  }
}

/**
 * 100% Supabase Auth registration (Email + Password; NO phone/SMS auth).
 */
export const registerUserAction = async (data: RegisterUserData) => {
  try {
    const { data: validatedData, error } = registerUserSchema.safeParse(data);
    if (error) return { status: "ERROR", message: error.issues[0].message };

    const { name, userName, email, password, role, phoneNumber } = validatedData;
    const normalizedEmail = email.trim().toLowerCase();
    const normalizedRole = role === "employer" ? "employer" : "applicant";

    const supabaseAdmin = getSupabaseAdmin();
    const { data: createdAuth, error: createErr } = await supabaseAdmin.auth.admin.createUser({
      email: normalizedEmail,
      password,
      email_confirm: true,
      user_metadata: {
        full_name: name.trim(),
        name: name.trim(),
        userName: userName.trim(),
        role: normalizedRole,
        phoneNumber: phoneNumber || null,
      },
    });

    if (createErr || !createdAuth?.user) {
      return {
        status: "ERROR",
        message:
          createErr?.message || "An account with this email already exists. Please sign in.",
      };
    }

    const identity = await resolveUnifiedIdentity(createdAuth.user, {
      signupRoleHint: normalizedRole,
    });

    if (normalizedRole === "employer") {
      await enableSelfServiceCapability(identity, "employer");
    }

    // Sign into real Supabase SSR session cookies
    const supabaseServer = await createSupabaseServerClient();
    await supabaseServer.auth.signInWithPassword({
      email: normalizedEmail,
      password,
    });

    const cookieStore = await cookies();
    clearLegacyCookies(cookieStore);
    cookieStore.set("jobsewa_workspace_mode", normalizedRole, {
      path: "/",
      sameSite: "lax",
      maxAge: 30 * 24 * 60 * 60,
    });

    return {
      status: "SUCCESS",
      message: "Registration Completed Successfully!",
    };
  } catch (error) {
    console.error("[registerUserAction] Error:", error);
    return {
      status: "ERROR",
      message: "Failed to register account. Please try again.",
    };
  }
};

/**
 * 100% Supabase Auth login (Email + Password). Legacy SHA-256 cookie & backdoor retired.
 */
export const loginUserAction = async (data: LoginUserData) => {
  try {
    const { data: validatedData, error } = loginUserSchema.safeParse(data);
    if (error) return { status: "ERROR", message: error.issues[0].message };

    const normalizedEmail = validatedData.email.trim().toLowerCase();
    const supabaseServer = await createSupabaseServerClient();
    const { data: signInData, error: signInErr } =
      await supabaseServer.auth.signInWithPassword({
        email: normalizedEmail,
        password: validatedData.password,
      });

    if (signInErr || !signInData?.user) {
      return {
        status: "ERROR",
        message: "Invalid email or password.",
      };
    }

    const identity = await resolveUnifiedIdentity(signInData.user);
    const cookieStore = await cookies();
    clearLegacyCookies(cookieStore);

    const activeRole: "employer" | "applicant" = identity.isEmployer
      ? "employer"
      : "applicant";

    return {
      status: "SUCCESS",
      message: "Login Successful",
      role: activeRole,
    };
  } catch (error) {
    console.error("[loginUserAction] Error:", error);
    return {
      status: "ERROR",
      message: "Unable to sign in right now. Please try again.",
    };
  }
};

export const logoutUserAction = async () => {
  try {
    const supabaseServer = await createSupabaseServerClient();
    await supabaseServer.auth.signOut();
  } catch {
    // Ignore
  }
  const cookieStore = await cookies();
  clearLegacyCookies(cookieStore);
  cookieStore.delete("jobsewa_workspace_mode");
  await jobRedirect("/jobs/login");
};

/**
 * Resolves the authenticated user strictly from Supabase Auth SSR session cookies
 * bridged through `@onlinehome/core` Multi-Capability RBAC.
 */
export async function getCurrentUser(): Promise<AuthUser | null> {
  try {
    const supabaseServer = await createSupabaseServerClient();
    const { data, error } = await supabaseServer.auth.getUser();
    if (error || !data?.user) {
      return null;
    }

    const identity = await resolveUnifiedIdentity(data.user);
    const cookieStore = await cookies();
    const preferredWorkspace = cookieStore.get("jobsewa_workspace_mode")?.value;

    const systemRole: SystemRole = identity.isAdmin
      ? "admin"
      : identity.isFieldAgent
        ? "agent"
        : identity.isEmployer
          ? "employer"
          : "applicant";

    const activeWorkspaceRole: "employer" | "applicant" =
      preferredWorkspace === "employer" && (identity.isEmployer || identity.isAdmin)
        ? "employer"
        : preferredWorkspace === "applicant"
          ? "applicant"
          : identity.isEmployer
            ? "employer"
            : "applicant";

    return {
      id: identity.jobUserId,
      authUserId: identity.authUserId,
      name: identity.fullName,
      userName: identity.userName,
      email: identity.email,
      role: activeWorkspaceRole,
      systemRole,
      capabilities: identity.capabilities,
      isAdmin: identity.isAdmin,
      isAgent: identity.isFieldAgent,
      phoneNumber: identity.phone,
      avatarUrl: identity.avatarUrl,
      isSupportAdmin: identity.isSupportAdmin,
    };
  } catch {
    return null;
  }
}

/**
 * Called by OAuth callback handlers after `exchangeCodeForSession(code)` succeeds.
 */
export async function signInWithOAuthProfile(
  _provider: OAuthProviderId,
  _profile: OAuthProfile,
  roleForNewUser: "employer" | "applicant",
): Promise<{
  role: "employer" | "applicant";
  isNewUser: boolean;
  phoneNumber: string | null;
}> {
  const supabaseServer = await createSupabaseServerClient();
  const { data } = await supabaseServer.auth.getUser();
  if (!data?.user) {
    throw new Error("Missing Supabase Auth session during OAuth callback.");
  }

  const identity = await resolveUnifiedIdentity(data.user, {
    signupRoleHint: roleForNewUser,
  });

  if (roleForNewUser === "employer" && !identity.isEmployer) {
    await enableSelfServiceCapability(identity, "employer");
  }

  const cookieStore = await cookies();
  clearLegacyCookies(cookieStore);
  cookieStore.set("jobsewa_workspace_mode", roleForNewUser, {
    path: "/",
    sameSite: "lax",
    maxAge: 30 * 24 * 60 * 60,
  });

  return {
    role: roleForNewUser,
    isNewUser: false,
    phoneNumber: identity.phone,
  };
}

export async function saveUserPhoneNumberAction(rawPhone: string) {
  try {
    const supabaseServer = await createSupabaseServerClient();
    const { data } = await supabaseServer.auth.getUser();
    if (!data?.user) {
      return { success: false, message: "Please sign in first." };
    }

    const cleanPhone = (rawPhone || "").trim();
    const digits = cleanPhone.replace(/\D/g, "");
    if (digits.length < 7 || digits.length > 15) {
      return {
        success: false,
        message: "Please enter a valid 7 to 15 digit mobile / WhatsApp number.",
      };
    }

    const identity = await resolveUnifiedIdentity(data.user);
    await updateUnifiedProfile(identity, { phone: cleanPhone });

    await prisma.whatsappLead
      .create({
        data: {
          userId: identity.jobUserId,
          name: identity.fullName,
          phoneNumber: cleanPhone,
          source: "oauth_phone_capture",
          message: "Saved contact phone number after sign-in",
        },
      })
      .catch(() => null);

    try {
      revalidatePath("/jobs");
      revalidatePath("/jobs/dashboard");
      revalidatePath("/jobs/employer-dashboard");
    } catch {
      // Ignore outside request context
    }

    return { success: true, phoneNumber: cleanPhone };
  } catch (error) {
    console.error("[saveUserPhoneNumberAction] Error:", error);
    return {
      success: false,
      message: "Could not save mobile number. Please try again.",
    };
  }
}

export async function switchUserRoleAction(targetRole: "employer" | "applicant") {
  try {
    const cookieStore = await cookies();
    const normalizedTarget: "employer" | "applicant" =
      targetRole === "employer" ? "employer" : "applicant";

    cookieStore.set(
      "jobsewa_visitor_mode",
      normalizedTarget === "employer" ? "employer" : "employee",
      { path: "/", maxAge: 7 * 24 * 60 * 60, sameSite: "lax" },
    );

    const supabaseServer = await createSupabaseServerClient();
    const { data } = await supabaseServer.auth.getUser();
    if (!data?.user) {
      return {
        status: "SUCCESS" as const,
        role: normalizedTarget,
        redirectTo: await getJobHref(
          normalizedTarget === "employer" ? "/jobs/hire" : "/jobs",
        ),
      };
    }

    const identity = await resolveUnifiedIdentity(data.user);
    if (normalizedTarget === "employer") {
      await enableSelfServiceCapability(identity, "employer");
    } else {
      await prisma.applicant.upsert({
        where: { id: identity.jobUserId },
        update: {},
        create: { id: identity.jobUserId, location: "Kathmandu, Nepal" },
      });
    }

    cookieStore.set("jobsewa_workspace_mode", normalizedTarget, {
      path: "/",
      maxAge: 30 * 24 * 60 * 60,
      sameSite: "lax",
    });

    try {
      revalidatePath("/jobs");
      revalidatePath("/jobs/dashboard");
      revalidatePath("/jobs/employer-dashboard");
      revalidatePath("/jobs/hire");
    } catch {
      // Ignore outside request context
    }

    return {
      status: "SUCCESS" as const,
      role: normalizedTarget,
      redirectTo: await getJobHref(
        normalizedTarget === "employer" ? "/jobs/employer-dashboard" : "/jobs/dashboard",
      ),
    };
  } catch (error) {
    console.error("[switchUserRoleAction] Error:", error);
    return {
      status: "ERROR" as const,
      message: "Could not switch role right now. Please try again.",
    };
  }
}

export async function setVisitorModeCookieAction(mode: "employer" | "employee") {
  try {
    const cookieStore = await cookies();
    cookieStore.set("jobsewa_visitor_mode", mode, {
      path: "/",
      maxAge: 7 * 24 * 60 * 60,
      sameSite: "lax",
    });
    return { status: "SUCCESS" as const, mode };
  } catch {
    return { status: "ERROR" as const, mode };
  }
}
