import { prisma } from "@onlinehome/db";
import {
  distortCoordinatesForPrivacy,
  type AdminLocationUserDto,
  type UpdateExactLocationApprovalInput,
} from "@onlinehome/schemas";
import { AppError } from "../errors";
import { assertCapability, type AuthContext } from "../auth/identity";

export type PrivateLocationEntityType =
  | "listing"
  | "pending_listing"
  | "job"
  | "employer";

export interface ExactLocationRecord {
  lat: number;
  lng: number;
  exactAddress: string | null;
}

/**
 * Checks whether the viewer is authorized to receive un-distorted exact coordinates & real address.
 * Authorized viewers:
 *  - Admin, Field Agent, Support Admin
 *  - Verified users explicitly approved by Admin (Kalanki Office verification, not expired)
 *  - The homeowner/employer who owns the listing or job
 */
export function canViewExactLocation(
  viewer: AuthContext | null,
  owner?: {
    ownerUserId?: string | null;
    ownerEmail?: string | null;
    employerId?: number | null;
  },
): boolean {
  if (!viewer) return false;
  if (viewer.isAdmin || viewer.isFieldAgent || viewer.isSupportAdmin) return true;
  if (viewer.exactLocationApproved) return true;
  if (owner?.ownerUserId && owner.ownerUserId === viewer.authUserId) return true;
  if (
    owner?.ownerEmail &&
    owner.ownerEmail.trim().toLowerCase() === viewer.email.trim().toLowerCase()
  ) {
    return true;
  }
  if (
    typeof owner?.employerId === "number" &&
    owner.employerId === viewer.jobUserId
  ) {
    return true;
  }
  return false;
}

export async function upsertPrivateExactLocation(
  entityType: PrivateLocationEntityType,
  entityId: string,
  lat: number,
  lng: number,
  exactAddress?: string | null,
): Promise<{ publicCoords: { lat: number; lng: number } }> {
  await prisma.privateExactLocation.upsert({
    where: {
      entityType_entityId: { entityType, entityId },
    },
    update: {
      latitude: lat,
      longitude: lng,
      ...(exactAddress !== undefined ? { exactAddress } : {}),
    },
    create: {
      entityType,
      entityId,
      latitude: lat,
      longitude: lng,
      exactAddress: exactAddress ?? null,
    },
  });

  const seed = `${entityType === "pending_listing" ? "listing" : entityType}:${entityId}`;
  return {
    publicCoords: distortCoordinatesForPrivacy(lat, lng, seed),
  };
}

export async function getPrivateExactLocationMap(
  entityType: PrivateLocationEntityType,
  entityIds: string[],
): Promise<Map<string, ExactLocationRecord>> {
  const unique = Array.from(new Set(entityIds.filter(Boolean)));
  const result = new Map<string, ExactLocationRecord>();
  if (unique.length === 0) return result;

  const rows = await prisma.privateExactLocation.findMany({
    where: {
      entityType,
      entityId: { in: unique },
    },
  });

  for (const row of rows) {
    result.set(row.entityId, {
      lat: row.latitude,
      lng: row.longitude,
      exactAddress: row.exactAddress ?? null,
    });
  }
  return result;
}

/**
 * Admin-only listing of registered users + their exact saved GPS location and exact-location approval state.
 */
export async function listAdminLocationApprovals(
  auth: AuthContext,
  options?: { search?: string; onlyApproved?: boolean; limit?: number },
): Promise<AdminLocationUserDto[]> {
  assertCapability(auth, "admin", "support_admin");

  const search = options?.search?.trim();
  const limit = Math.min(Math.max(options?.limit ?? 100, 1), 300);

  const where: Record<string, unknown> = {};
  if (options?.onlyApproved) {
    where.exact_location_approved = true;
  }
  if (search) {
    where.OR = [
      { full_name: { contains: search, mode: "insensitive" } },
      { email: { contains: search, mode: "insensitive" } },
      { phone: { contains: search, mode: "insensitive" } },
      { address: { contains: search, mode: "insensitive" } },
      { full_address: { contains: search, mode: "insensitive" } },
    ];
  }

  const rows = await prisma.profiles.findMany({
    where,
    orderBy: [
      { exact_location_approved: "desc" },
      { location_updated_at: "desc" },
      { created_at: "desc" },
    ],
    take: limit,
  });

  const now = Date.now();
  return rows.map((p) => {
    const isActiveApproved =
      Boolean(p.exact_location_approved) &&
      (!p.exact_location_expires_at || p.exact_location_expires_at.getTime() > now);
    return {
      userId: p.user_id,
      profileId: p.id,
      fullName: p.full_name || p.email.split("@")[0] || "User",
      email: p.email,
      phone: p.phone ?? null,
      address: p.full_address || p.address || null,
      latitude: p.latitude ?? null,
      longitude: p.longitude ?? null,
      locationUpdatedAt: p.location_updated_at
        ? p.location_updated_at.toISOString()
        : null,
      exactLocationApproved: isActiveApproved,
      exactLocationApprovedAt: p.exact_location_approved_at
        ? p.exact_location_approved_at.toISOString()
        : null,
      exactLocationExpiresAt: p.exact_location_expires_at
        ? p.exact_location_expires_at.toISOString()
        : null,
      exactLocationApprovedBy: p.exact_location_approved_by ?? null,
      exactLocationNote: p.exact_location_note ?? null,
      createdAt: p.created_at ? p.created_at.toISOString() : null,
    };
  });
}

/**
 * Admin-only 1-click approve or revoke exact-location viewing access for a user.
 */
export async function updateAdminLocationApproval(
  auth: AuthContext,
  targetUserId: string,
  input: UpdateExactLocationApprovalInput,
): Promise<AdminLocationUserDto> {
  assertCapability(auth, "admin", "support_admin");

  const existing = await prisma.profiles.findFirst({
    where: {
      OR: [{ user_id: targetUserId }, { id: targetUserId }],
    },
  });
  if (!existing) {
    throw new AppError(404, "NOT_FOUND", "User profile not found.");
  }

  const now = new Date();
  const expiresAt =
    input.approved && input.durationDays
      ? new Date(now.getTime() + input.durationDays * 24 * 60 * 60 * 1000)
      : null;

  const updated = await prisma.profiles.update({
    where: { id: existing.id },
    data: {
      exact_location_approved: input.approved,
      exact_location_approved_at: input.approved ? now : null,
      exact_location_expires_at: input.approved ? expiresAt : null,
      exact_location_approved_by: input.approved ? auth.email : null,
      exact_location_note:
        input.note !== undefined ? input.note : existing.exact_location_note,
      updated_at: now,
    },
  });

  return {
    userId: updated.user_id,
    profileId: updated.id,
    fullName: updated.full_name || updated.email.split("@")[0] || "User",
    email: updated.email,
    phone: updated.phone ?? null,
    address: updated.full_address || updated.address || null,
    latitude: updated.latitude ?? null,
    longitude: updated.longitude ?? null,
    locationUpdatedAt: updated.location_updated_at
      ? updated.location_updated_at.toISOString()
      : null,
    exactLocationApproved: Boolean(updated.exact_location_approved),
    exactLocationApprovedAt: updated.exact_location_approved_at
      ? updated.exact_location_approved_at.toISOString()
      : null,
    exactLocationExpiresAt: updated.exact_location_expires_at
      ? updated.exact_location_expires_at.toISOString()
      : null,
    exactLocationApprovedBy: updated.exact_location_approved_by ?? null,
    exactLocationNote: updated.exact_location_note ?? null,
    createdAt: updated.created_at ? updated.created_at.toISOString() : null,
  };
}
