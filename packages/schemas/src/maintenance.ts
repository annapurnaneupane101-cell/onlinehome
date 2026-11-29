import { z } from "zod";
import { PaginationQuerySchema } from "./common";

export const BOOKING_STATUSES = [
  "REQUESTED",
  "CONFIRMED",
  "ASSIGNED",
  "IN_PROGRESS",
  "COMPLETED",
  "CANCELLED",
] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];
export const BookingStatusSchema = z.enum(BOOKING_STATUSES);

export const PREFERRED_SLOTS = [
  "MORNING_8_11",
  "MIDDAY_11_14",
  "AFTERNOON_14_17",
  "EVENING_17_20",
] as const;
export type PreferredSlot = (typeof PREFERRED_SLOTS)[number];
export const PreferredSlotSchema = z.enum(PREFERRED_SLOTS);

export const PAYMENT_PREFERENCES = ["PAY_NOW", "PAY_ON_VISIT"] as const;
export type PaymentPreference = (typeof PAYMENT_PREFERENCES)[number];

export const createServiceBookingSchema = z.object({
  categoryId: z.coerce.number().int().positive("Please select a service category"),
  locationId: z.coerce.number().int().positive().nullable().optional(),
  addressEn: z.string().trim().min(3, "Please enter your address").max(255),
  addressNe: z.string().trim().max(255).optional().or(z.literal("")),
  landmark: z.string().trim().max(200).optional().or(z.literal("")),
  latitude: z.number().min(-90).max(90).nullable().optional(),
  longitude: z.number().min(-180).max(180).nullable().optional(),
  contactName: z.string().trim().min(2, "Please enter your name").max(160),
  contactPhone: z.string().trim().min(7, "Please enter a valid contact phone number").max(30),
  issueTitleEn: z.string().trim().min(3, "Please summarize the issue").max(200),
  issueTitleNe: z.string().trim().max(200).optional().or(z.literal("")),
  issueDescriptionEn: z.string().trim().min(10, "Please describe the problem").max(2500),
  issueDescriptionNe: z.string().trim().max(2500).optional().or(z.literal("")),
  issuePhotos: z.array(z.string().url()).max(5).default([]),
  preferredDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD date format"),
  preferredSlot: PreferredSlotSchema,
  paymentPreference: z.enum(PAYMENT_PREFERENCES).default("PAY_ON_VISIT"),
});
export type CreateServiceBookingInput = z.infer<typeof createServiceBookingSchema>;

export const cancelBookingSchema = z.object({
  reason: z.string().trim().min(3).max(500).optional(),
});

export const createServiceReviewSchema = z.object({
  rating: z.coerce.number().int().min(1).max(5),
  commentEn: z.string().trim().max(1500).optional().or(z.literal("")),
  commentNe: z.string().trim().max(1500).optional().or(z.literal("")),
});
export type CreateServiceReviewInput = z.infer<typeof createServiceReviewSchema>;

export const assignProviderSchema = z.object({
  providerId: z.string().uuid(),
  adminNotes: z.string().trim().max(1000).optional(),
});

export const updateBookingStatusSchema = z.object({
  status: BookingStatusSchema,
  finalQuoteNpr: z.coerce.number().int().nonnegative().nullable().optional(),
  adminNotes: z.string().trim().max(1000).optional(),
});

export const createProviderSchema = z.object({
  fullName: z.string().trim().min(2).max(160),
  phone: z.string().trim().min(7).max(30),
  email: z.string().trim().email().nullable().optional().or(z.literal("")),
  baseLocationId: z.coerce.number().int().positive().nullable().optional(),
  bioEn: z.string().trim().max(1000).optional().or(z.literal("")),
  bioNe: z.string().trim().max(1000).optional().or(z.literal("")),
  experienceYears: z.coerce.number().int().min(0).max(60).default(1),
  categoryIds: z.array(z.coerce.number().int().positive()).min(1),
});
export type CreateProviderInput = z.infer<typeof createProviderSchema>;

export const adminBookingsQuerySchema = PaginationQuerySchema.extend({
  status: BookingStatusSchema.optional(),
  categoryId: z.coerce.number().int().positive().optional(),
});

export interface ServiceCategoryDto {
  id: number;
  slug: string;
  name: string;
  nameEn: string;
  nameNe: string;
  description: string | null;
  descriptionEn: string | null;
  descriptionNe: string | null;
  iconName: string;
  inspectionFeeNpr: number;
  estimatedMinNpr: number | null;
  estimatedMaxNpr: number | null;
  sortOrder: number;
}

export interface ServiceProviderDto {
  id: string;
  fullName: string;
  phone: string | null;
  avatarUrl: string | null;
  bio: string | null;
  experienceYears: number;
  isVerified: boolean;
  isActive: boolean;
  avgRating: number;
  completedJobsCount: number;
  categoryIds: number[];
}

export interface ServiceBookingDto {
  id: string;
  bookingCode: string;
  categoryId: number;
  categoryName: string;
  categorySlug: string;
  locationName: string | null;
  address: string;
  addressEn: string;
  addressNe: string | null;
  landmark: string | null;
  contactName: string;
  contactPhone: string;
  issueTitle: string;
  issueTitleEn: string;
  issueTitleNe: string | null;
  issueDescription: string;
  issueDescriptionEn: string;
  issueDescriptionNe: string | null;
  issuePhotos: string[];
  preferredDate: string;
  preferredSlot: PreferredSlot;
  status: BookingStatus;
  inspectionFeeNpr: number;
  paymentPreference: PaymentPreference;
  inspectionFeePaid: boolean;
  finalQuoteNpr: number | null;
  finalPaid: boolean;
  adminNotes: string | null;
  assignedProvider: {
    id: string;
    fullName: string;
    phone: string;
    avgRating: number;
    experienceYears: number;
  } | null;
  review: {
    id: string;
    rating: number;
    comment: string | null;
    createdAt: string;
  } | null;
  createdAt: string;
  updatedAt: string;
}
