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
  preferredLocale: LocaleSchema.optional(),
});
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;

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
  appId: z.enum(["onlinehome_mobile", "jobsewa_mobile", "web"]),
  platform: z.enum(["android", "ios", "web"]),
  locale: LocaleSchema.optional(),
});
export type RegisterPushTokenInput = z.infer<typeof registerPushTokenSchema>;

export interface AuthMeDto {
  authUserId: string;
  profileId: string | null;
  jobUserId: number;
  email: string;
  fullName: string;
  userName: string;
  phone: string | null;
  avatarUrl: string | null;
  preferredLocale: "en" | "ne";
  authProvider: string;
  capabilities: Capability[];
  isAdmin: boolean;
  isFieldAgent: boolean;
  isEmployer: boolean;
  isGharbeti: boolean;
  isTechnician: boolean;
  isSupportAdmin: boolean;
}
