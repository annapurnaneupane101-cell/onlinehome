import type { User as SupabaseAuthUser } from "@supabase/supabase-js";
import { prisma } from "@onlinehome/db";
import type {
  AuthMeDto,
  Capability,
  SelfServiceCapability,
  UpdateProfileInput,
} from "@onlinehome/schemas";
import { normalizeLocale } from "@onlinehome/i18n";
import { AppError } from "../errors";

export type AuthContext = AuthMeDto;

const DEFAULT_CAPABILITIES: Capability[] = ["customer", "job_seeker"];

function parseAdminEmails(): Set<string> {
  const raw = [
    process.env.ADMIN_SUPPORT_EMAILS || "",
    process.env.ADMIN_ALERT_EMAILS || "",
  ]
    .join(",")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  return new Set(raw);
}

/**
 * Single source of truth for bridging `auth.users` (UUID) <->
 * `public.profiles` (Real Estate) <-> `public.users` (JobSewa INT) <->
 * `public.user_capabilities` (Multi-Capability RBAC).
 */
export async function resolveUnifiedIdentity(
  authUser: SupabaseAuthUser,
  options?: { signupRoleHint?: "applicant" | "employer" },
): Promise<AuthContext> {
  const email = (authUser.email || "").trim().toLowerCase();
  if (!email) {
    throw new AppError(400, "BAD_REQUEST", "Authenticated account must have an email address.");
  }

  const meta = (authUser.user_metadata ?? {}) as Record<string, unknown>;
  const provider = String(authUser.app_metadata?.provider || "email");
  const fallbackName =
    String(meta.full_name ?? meta.name ?? email.split("@")[0] ?? "User").trim() || "User";
  const fallbackAvatar =
    (typeof meta.avatar_url === "string" && meta.avatar_url) ||
    (typeof meta.picture === "string" && meta.picture) ||
    null;

  // 1. Ensure public.profiles row exists (Real Estate profile)
  let profile = await prisma.profiles.findUnique({
    where: { user_id: authUser.id },
  });

  if (!profile) {
    // Check if an older profile row exists by email
    const byEmail = await prisma.profiles.findUnique({ where: { email } }).catch(() => null);
    if (byEmail) {
      profile = byEmail;
    } else {
      profile = await prisma.profiles.create({
        data: {
          user_id: authUser.id,
          full_name: fallbackName,
          email,
          avatar_url: fallbackAvatar,
          user_role: "Buyer",
          auth_provider: provider,
          email_verified: provider !== "email" || Boolean(authUser.email_confirmed_at),
          preferred_locale: "en",
        },
      });
    }
  }

  // 2. Ensure public.users row exists (JobSewa integer ID bridge)
  let jobUser = await prisma.user.findFirst({
    where: {
      OR: [
        { authUserId: authUser.id },
        { email: { equals: email, mode: "insensitive" } },
      ],
    },
  });

  const requestedRole =
    options?.signupRoleHint ||
    (meta.role === "employer" ? "employer" : "applicant");

  if (!jobUser) {
    const cleanBase =
      email
        .split("@")[0]
        .replace(/[^a-zA-Z0-9_]/g, "")
        .slice(0, 32) || "user";
    const maxRow = await prisma.user.aggregate({ _max: { id: true } });
    const nextId = (maxRow._max.id || 0) + 1;
    const mappedRole =
      profile.user_role === "Admin"
        ? "admin"
        : profile.user_role === "Agent"
          ? "agent"
          : requestedRole;

    jobUser = await prisma.user.create({
      data: {
        id: nextId,
        authUserId: authUser.id,
        name: profile.full_name || fallbackName,
        userName: `${cleanBase}_${nextId}`,
        email,
        role: mappedRole,
        phoneNumber: profile.phone || (typeof meta.phoneNumber === "string" ? meta.phoneNumber : null),
        avatarUrl: profile.avatar_url || fallbackAvatar,
      },
    });

    if (mappedRole === "employer") {
      await prisma.employer.upsert({
        where: { id: jobUser.id },
        update: {},
        create: { id: jobUser.id, name: jobUser.name, location: "Kathmandu, Nepal" },
      });
    } else {
      await prisma.applicant.upsert({
        where: { id: jobUser.id },
        update: {},
        create: { id: jobUser.id, location: "Kathmandu, Nepal" },
      });
    }
  } else if (!jobUser.authUserId) {
    jobUser = await prisma.user.update({
      where: { id: jobUser.id },
      data: {
        authUserId: authUser.id,
        avatarUrl: jobUser.avatarUrl || profile.avatar_url || fallbackAvatar,
      },
    });
  }

  // 3. Resolve & sync Multi-Capability RBAC
  const [existingCaps, supportAdminRow, providerRow] = await Promise.all([
    prisma.userCapability.findMany({ where: { userId: authUser.id } }),
    prisma.supportAdmin.findFirst({
      where: {
        isActive: true,
        OR: [
          { email: { equals: email, mode: "insensitive" } },
          ...(jobUser.phoneNumber ? [{ phoneNumber: jobUser.phoneNumber }] : []),
        ],
      },
    }),
    prisma.serviceProvider.findUnique({ where: { userId: authUser.id } }).catch(() => null),
  ]);

  const capSet = new Set<Capability>(existingCaps.map((c) => c.capability as Capability));
  const toInsert: Capability[] = [];

  const ensureCap = (cap: Capability) => {
    if (!capSet.has(cap)) {
      capSet.add(cap);
      toInsert.push(cap);
    }
  };

  for (const def of DEFAULT_CAPABILITIES) ensureCap(def);

  const envAdmins = parseAdminEmails();
  if (
    profile.user_role === "Admin" ||
    jobUser.role.toLowerCase() === "admin" ||
    envAdmins.has(email)
  ) {
    ensureCap("admin");
  }
  if (profile.user_role === "Agent" || jobUser.role.toLowerCase() === "agent") {
    ensureCap("field_agent");
  }
  if (
    jobUser.role.toLowerCase() === "employer" ||
    options?.signupRoleHint === "employer"
  ) {
    ensureCap("employer");
  }
  if (supportAdminRow) {
    ensureCap("support_admin");
  }
  if (providerRow && providerRow.isActive) {
    ensureCap("technician");
  }

  if (toInsert.length > 0) {
    await prisma.userCapability.createMany({
      data: toInsert.map((capability) => ({
        userId: authUser.id,
        capability,
      })),
      skipDuplicates: true,
    });
  }

  const capabilities = Array.from(capSet);
  const isAdmin = capSet.has("admin");
  const isFieldAgent = isAdmin || capSet.has("field_agent");
  const isSupportAdmin = isAdmin || capSet.has("support_admin");
  const exactLocationApproved =
    isAdmin ||
    isFieldAgent ||
    isSupportAdmin ||
    (Boolean(profile.exact_location_approved) &&
      (!profile.exact_location_expires_at ||
        profile.exact_location_expires_at.getTime() > Date.now()));

  return {
    authUserId: authUser.id,
    profileId: profile.id,
    jobUserId: jobUser.id,
    email,
    fullName: profile.full_name || jobUser.name || fallbackName,
    userName: jobUser.userName,
    phone: profile.phone || jobUser.phoneNumber || null,
    avatarUrl: profile.avatar_url || jobUser.avatarUrl || fallbackAvatar,
    address: profile.full_address || profile.address || null,
    latitude: profile.latitude ?? null,
    longitude: profile.longitude ?? null,
    locationPermission: Boolean(profile.location_permission),
    locationUpdatedAt: profile.location_updated_at
      ? profile.location_updated_at.toISOString()
      : null,
    preferredLocale: normalizeLocale(profile.preferred_locale),
    authProvider: profile.auth_provider || provider,
    capabilities,
    isAdmin,
    isFieldAgent,
    isEmployer: capSet.has("employer"),
    isGharbeti: capSet.has("gharbeti"),
    isTechnician: capSet.has("technician"),
    isSupportAdmin,
    exactLocationApproved,
    exactLocationExpiresAt: profile.exact_location_expires_at
      ? profile.exact_location_expires_at.toISOString()
      : null,
  };
}

export function hasCapability(auth: AuthContext | null, ...allowed: Capability[]): boolean {
  if (!auth) return false;
  if (auth.isAdmin) return true;
  return allowed.some((cap) => auth.capabilities.includes(cap));
}

export function assertAuthenticated(auth: AuthContext | null): asserts auth is AuthContext {
  if (!auth) {
    throw new AppError(401, "UNAUTHORIZED", "Authentication required.");
  }
}

export function assertCapability(
  auth: AuthContext | null,
  ...allowed: Capability[]
): asserts auth is AuthContext {
  assertAuthenticated(auth);
  if (!hasCapability(auth, ...allowed)) {
    throw new AppError(
      403,
      "FORBIDDEN",
      `Missing required capability (${allowed.join(" or ")}).`,
    );
  }
}

export async function updateUnifiedProfile(
  auth: AuthContext,
  input: UpdateProfileInput,
): Promise<AuthContext> {
  const hasLocationUpdate =
    input.latitude !== undefined ||
    input.longitude !== undefined ||
    input.locationPermission !== undefined;
  const now = new Date();

  await prisma.$transaction(async (tx) => {
    await tx.profiles.update({
      where: { user_id: auth.authUserId },
      data: {
        ...(input.fullName !== undefined ? { full_name: input.fullName } : {}),
        ...(input.phone !== undefined ? { phone: input.phone } : {}),
        ...(input.avatarUrl !== undefined ? { avatar_url: input.avatarUrl } : {}),
        ...(input.address !== undefined ? { address: input.address, full_address: input.address } : {}),
        ...(input.latitude !== undefined ? { latitude: input.latitude } : {}),
        ...(input.longitude !== undefined ? { longitude: input.longitude } : {}),
        ...(input.locationPermission !== undefined
          ? { location_permission: input.locationPermission }
          : {}),
        ...(hasLocationUpdate ? { location_updated_at: now } : {}),
        ...(input.preferredLocale !== undefined ? { preferred_locale: input.preferredLocale } : {}),
        updated_at: now,
      },
    });

    await tx.user.update({
      where: { id: auth.jobUserId },
      data: {
        ...(input.fullName !== undefined ? { name: input.fullName } : {}),
        ...(input.phone !== undefined ? { phoneNumber: input.phone } : {}),
        ...(input.avatarUrl !== undefined ? { avatarUrl: input.avatarUrl } : {}),
      },
    });
  });

  return {
    ...auth,
    fullName: input.fullName ?? auth.fullName,
    phone: input.phone !== undefined ? input.phone : auth.phone,
    avatarUrl: input.avatarUrl !== undefined ? input.avatarUrl : auth.avatarUrl,
    address: input.address !== undefined ? input.address : auth.address,
    latitude: input.latitude !== undefined ? input.latitude : auth.latitude,
    longitude: input.longitude !== undefined ? input.longitude : auth.longitude,
    locationPermission:
      input.locationPermission !== undefined
        ? input.locationPermission
        : auth.locationPermission,
    locationUpdatedAt: hasLocationUpdate ? now.toISOString() : auth.locationUpdatedAt,
    preferredLocale: input.preferredLocale ?? auth.preferredLocale,
  };
}

export async function enableSelfServiceCapability(
  auth: AuthContext,
  capability: SelfServiceCapability,
): Promise<AuthContext> {
  await prisma.userCapability.upsert({
    where: {
      userId_capability: {
        userId: auth.authUserId,
        capability,
      },
    },
    update: {},
    create: {
      userId: auth.authUserId,
      capability,
      grantedBy: auth.authUserId,
    },
  });

  if (capability === "employer") {
    await prisma.employer.upsert({
      where: { id: auth.jobUserId },
      update: {},
      create: {
        id: auth.jobUserId,
        name: auth.fullName,
        location: "Kathmandu, Nepal",
      },
    });
  }

  const nextCaps = Array.from(new Set<Capability>([...auth.capabilities, capability]));
  return {
    ...auth,
    capabilities: nextCaps,
    isEmployer: nextCaps.includes("employer"),
    isGharbeti: nextCaps.includes("gharbeti"),
  };
}

export async function adminSetUserCapability(
  adminAuth: AuthContext,
  targetUserId: string,
  capability: Capability,
  enabled: boolean,
): Promise<{ userId: string; capabilities: Capability[] }> {
  assertCapability(adminAuth, "admin");

  if (enabled) {
    await prisma.userCapability.upsert({
      where: { userId_capability: { userId: targetUserId, capability } },
      update: {},
      create: { userId: targetUserId, capability, grantedBy: adminAuth.authUserId },
    });
  } else {
    await prisma.userCapability.deleteMany({
      where: { userId: targetUserId, capability },
    });
  }

  await prisma.auditLog.create({
    data: {
      actorUserId: adminAuth.authUserId,
      action: enabled ? "CAPABILITY_GRANTED" : "CAPABILITY_REVOKED",
      entityType: "user",
      entityId: targetUserId,
      metadata: { capability },
    },
  });

  const rows = await prisma.userCapability.findMany({ where: { userId: targetUserId } });
  return {
    userId: targetUserId,
    capabilities: rows.map((r) => r.capability as Capability),
  };
}
