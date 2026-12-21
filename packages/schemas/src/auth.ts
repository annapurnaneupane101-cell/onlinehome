import { z } from "zod";
import {
  Capability,
  LocaleSchema,
  SelfServiceCapabilitySchema,
} from "./common";

/**
 * Strictly Email/Password + Google OAuth + Facebook OAuth (NO phone/SMS auth).
 */
export const registerUserSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters long")
    .max(255, "Name must not exceed 255 characters"),
  userName: z
    .string()
    .trim()
    .min(3, "Username must be at least 3 characters long")
    .max(255)
    .regex(
      /^[a-zA-Z0-9_-]+$/,
      "Username can only contain letters, numbers, underscores, and hyphens",
    )
    .optional(),
  email: z
    .string()
    .trim()
    .email("Please enter a valid email address")
    .max(255)
    .toLowerCase(),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters long")
    .regex(
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/,
      "Password must contain at least one lowercase letter, one uppercase letter, and one number",
    ),
  role: z.enum(["applicant", "employer"]).default("applicant"),
  phoneNumber: z
    .string()
    .trim()
    .max(30)
    .optional()
    .or(z.literal("")),
});
export type RegisterUserData = z.infer<typeof registerUserSchema>;

export const loginUserSchema = z.object({
  email: z
    .string()
    .trim()
    .email("Please enter a valid email address")
    .max(255)
    .toLowerCase(),
  password: z.string().min(6, "Password must be at least 6 characters long"),
});
export type LoginUserData = z.infer<typeof loginUserSchema>;

export const updateProfileSchema = z.object({
  fullName: z.string().trim().min(2).max(160).optional(),
  phone: z.string().trim().max(30).nullable().optional(),
  avatarUrl: z.string().trim().url().nullable().optional(),
  address: z.string().trim().max(255).nullable().optional(),
  latitude: z.number().min(-90).max(90).nullable().optional(),
  longitude: z.number().min(-180).max(180).nullable().optional(),
  locationPermission: z.boolean().optional(),
  preferredLocale: LocaleSchema.optional(),
});
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;

export interface UserLocationSnapshot {
  latitude: number;
  longitude: number;
  areaName: string;
  fullAddress: string;
  city?: string | null;
  locationId?: number | null;
  source: "gps" | "manual" | "profile";
  updatedAt: string;
}

export interface ReverseGeocodeDto {
  latitude: number;
  longitude: number;
  areaName: string;
  fullAddress: string;
  city: string | null;
  locationId: number | null;
}

export const NEPAL_QUICK_AREAS: Array<{
  labelEn: string;
  labelNe: string;
  city: string;
  latitude: number;
  longitude: number;
}> = [
  { labelEn: "Kalanki, Kathmandu", labelNe: "कलंकी, काठमाडौं", city: "Kathmandu", latitude: 27.6939, longitude: 85.2818 },
  { labelEn: "New Baneshwor, Kathmandu", labelNe: "नयाँ बानेश्वर, काठमाडौं", city: "Kathmandu", latitude: 27.6915, longitude: 85.3420 },
  { labelEn: "Koteshwor, Kathmandu", labelNe: "कोटेश्वर, काठमाडौं", city: "Kathmandu", latitude: 27.6780, longitude: 85.3497 },
  { labelEn: "Chabahil, Kathmandu", labelNe: "चाबहिल, काठमाडौं", city: "Kathmandu", latitude: 27.7172, longitude: 85.3468 },
  { labelEn: "Gongabu / Balaju, Kathmandu", labelNe: "गोंगबु / बालाजु, काठमाडौं", city: "Kathmandu", latitude: 27.7347, longitude: 85.3125 },
  { labelEn: "Maharajgunj, Kathmandu", labelNe: "महाराजगन्ज, काठमाडौं", city: "Kathmandu", latitude: 27.7358, longitude: 85.3303 },
  { labelEn: "Satdobato / Patan, Lalitpur", labelNe: "सातदोबाटो / पाटन, ललितपुर", city: "Lalitpur", latitude: 27.6588, longitude: 85.3247 },
  { labelEn: "Bhaktapur / Suryabinayak", labelNe: "भक्तपुर / सूर्यविनायक", city: "Bhaktapur", latitude: 27.6710, longitude: 85.4298 },
  { labelEn: "Pokhara", labelNe: "पोखरा", city: "Pokhara", latitude: 28.2096, longitude: 83.9856 },
  { labelEn: "Bharatpur, Chitwan", labelNe: "भरतपुर, चितवन", city: "Chitwan", latitude: 27.6833, longitude: 84.4333 },
  { labelEn: "Butwal", labelNe: "बुटवल", city: "Butwal", latitude: 27.7006, longitude: 83.4483 },
  { labelEn: "Biratnagar", labelNe: "विराटनगर", city: "Biratnagar", latitude: 26.4525, longitude: 87.2718 },
];

/** Haversine distance in kilometers between two lat/lng points. */
export function calculateDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export function formatDistanceLabel(km: number, locale: "en" | "ne" = "en"): string {
  if (!Number.isFinite(km) || km < 0) return "";
  if (km < 1) {
    const meters = Math.max(50, Math.round((km * 1000) / 50) * 50);
    return locale === "ne" ? `${meters} मि. टाढा` : `${meters} m away`;
  }
  const rounded = km < 10 ? km.toFixed(1) : Math.round(km).toString();
  return locale === "ne" ? `${rounded} कि.मि. टाढा` : `${rounded} km away`;
}

/**
 * Normalizes a contact / WhatsApp phone number (zero SMS OTP).
 * Strips formatting spaces/dashes/parens and preserves optional leading `+`.
 */
export function normalizeContactPhone(raw: string): string {
  const trimmed = raw.trim();
  const hasPlus = trimmed.startsWith("+");
  const digits = trimmed.replace(/\D/g, "");
  if (!digits) return "";
  // Normalize +977 / 977 prefix on 10-digit Nepal mobile numbers to clean 10-digit local format
  if (digits.length === 13 && digits.startsWith("977")) {
    return digits.slice(3);
  }
  return hasPlus ? `+${digits}` : digits;
}

/**
 * Accepts Nepal 10-digit numbers (e.g. 98XXXXXXXX / 97XXXXXXXX) as well as
 * valid 7–15 digit international numbers (so Play Store / global testers work smoothly).
 */
export function isValidContactPhone(raw: string): boolean {
  const normalized = normalizeContactPhone(raw);
  const digits = normalized.replace(/\D/g, "");
  return digits.length >= 7 && digits.length <= 15;
}

export const enableCapabilitySchema = z.object({
  capability: SelfServiceCapabilitySchema,
});
export type EnableCapabilityInput = z.infer<typeof enableCapabilitySchema>;

export const handoffCreateSchema = z.object({
  targetOrigin: z.string().url("Valid target origin required"),
  nextPath: z.string().trim().min(1).max(500).default("/"),
});
export type HandoffCreateInput = z.infer<typeof handoffCreateSchema>;

export const registerPushTokenSchema = z.object({
  token: z.string().trim().min(10).max(500),
  appId: z.enum(["onlinehome_mobile", "jobsewa_mobile", "mistrisewa_mobile", "web"]),
  platform: z.enum(["android", "ios", "web"]),
  locale: LocaleSchema.optional(),
});
export type RegisterPushTokenInput = z.infer<typeof registerPushTokenSchema>;

export const CITY_CHANGE_THRESHOLD_KM = 15;

function fnv1a32(str: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/**
 * Deterministic 120m-190m (~150m) coordinate distortion for public privacy protection.
 * Because it is deterministically seeded by entity ID (e.g. `listing:166` or `job:42`),
 * reloading the page never averages out the real home or business location.
 */
export function distortCoordinatesForPrivacy(
  lat: number,
  lng: number,
  seed: string,
): { lat: number; lng: number } {
  const h1 = fnv1a32(`angle:${seed}`);
  const h2 = fnv1a32(`dist:${seed}`);
  const angleRad = ((h1 % 36000) / 36000) * Math.PI * 2;
  const distanceMeters = 120 + (h2 % 71); // 120m..190m strictly inside 100m-200m
  const earthRadiusM = 6378137;
  const dLat = (distanceMeters * Math.cos(angleRad)) / earthRadiusM;
  const cosLat = Math.max(0.1, Math.cos((lat * Math.PI) / 180));
  const dLng = (distanceMeters * Math.sin(angleRad)) / (earthRadiusM * cosLat);
  return {
    lat: Number((lat + (dLat * 180) / Math.PI).toFixed(6)),
    lng: Number((lng + (dLng * 180) / Math.PI).toFixed(6)),
  };
}

export const updateExactLocationApprovalSchema = z.object({
  approved: z.boolean(),
  /** Optional number of days until expiry (e.g. 30, 90); null/undefined = no expiry */
  durationDays: z.number().int().min(1).max(3650).nullable().optional(),
  /** Strictly admin-only internal office note (never exposed publicly) */
  note: z.string().trim().max(500).nullable().optional(),
});
export type UpdateExactLocationApprovalInput = z.infer<
  typeof updateExactLocationApprovalSchema
>;

export interface AdminLocationUserDto {
  userId: string;
  profileId: string;
  fullName: string;
  email: string;
  phone: string | null;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  locationUpdatedAt: string | null;
  exactLocationApproved: boolean;
  exactLocationApprovedAt: string | null;
  exactLocationExpiresAt: string | null;
  exactLocationApprovedBy: string | null;
  exactLocationNote: string | null;
  createdAt: string | null;
}

export interface AuthMeDto {
  authUserId: string;
  profileId: string | null;
  jobUserId: number;
  email: string;
  fullName: string;
  userName: string;
  phone: string | null;
  avatarUrl: string | null;
  address?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  locationPermission?: boolean;
  locationUpdatedAt?: string | null;
  preferredLocale: "en" | "ne";
  authProvider: string;
  capabilities: Capability[];
  isAdmin: boolean;
  isFieldAgent: boolean;
  isEmployer: boolean;
  isGharbeti: boolean;
  isTechnician: boolean;
  isSupportAdmin: boolean;
  exactLocationApproved?: boolean;
  exactLocationExpiresAt?: string | null;
}
