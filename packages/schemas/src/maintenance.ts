import { z } from "zod";
import { PaginationQuerySchema } from "./common";

export const BOOKING_STATUSES = [
  "REQUESTED",
  "SEARCHING",
  "OFFERS_RECEIVED",
  "CONFIRMED",
  "ASSIGNED",
  "EN_ROUTE",
  "ARRIVED",
  "IN_PROGRESS",
  "COMPLETED",
  "CANCELLED",
] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];
export const BookingStatusSchema = z.enum(BOOKING_STATUSES);

export const BOOKING_URGENCIES = ["EMERGENCY", "NOW", "SCHEDULED"] as const;
export type BookingUrgency = (typeof BOOKING_URGENCIES)[number];
export const BookingUrgencySchema = z.enum(BOOKING_URGENCIES);

export const PROVIDER_APPROVAL_STATUSES = ["PENDING", "APPROVED", "SUSPENDED"] as const;
export type ProviderApprovalStatus = (typeof PROVIDER_APPROVAL_STATUSES)[number];
export const ProviderApprovalStatusSchema = z.enum(PROVIDER_APPROVAL_STATUSES);

export const OFFER_STATUSES = ["PENDING", "ACCEPTED", "DECLINED", "WITHDRAWN"] as const;
export type OfferStatus = (typeof OFFER_STATUSES)[number];
export const OfferStatusSchema = z.enum(OFFER_STATUSES);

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
  urgency: BookingUrgencySchema.default("NOW"),
  broadcastRadiusKm: z.coerce.number().int().min(3).max(50).default(15),
  locationId: z.coerce.number().int().positive().nullable().optional(),
  addressEn: z.string().trim().min(2, "Please enter your address").max(255),
  addressNe: z.string().trim().max(255).optional().or(z.literal("")),
  landmark: z.string().trim().max(200).optional().or(z.literal("")),
  latitude: z.number().min(-90).max(90).nullable().optional(),
  longitude: z.number().min(-180).max(180).nullable().optional(),
  contactName: z.string().trim().min(2, "Please enter your name").max(160),
  contactPhone: z.string().trim().min(7, "Please enter a valid contact phone number").max(30),
  issueTitleEn: z.string().trim().max(200).optional().or(z.literal("")),
  issueTitleNe: z.string().trim().max(200).optional().or(z.literal("")),
  issueDescriptionEn: z.string().trim().min(3, "Please describe what needs repair").max(2500),
  issueDescriptionNe: z.string().trim().max(2500).optional().or(z.literal("")),
  issuePhotos: z.array(z.string().url()).max(5).default([]),
  preferredDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD date format")
    .optional(),
  preferredSlot: PreferredSlotSchema.optional(),
  paymentPreference: z.enum(PAYMENT_PREFERENCES).default("PAY_ON_VISIT"),
});
export type CreateServiceBookingInput = z.infer<typeof createServiceBookingSchema>;

export const cancelBookingSchema = z.object({
  reason: z.string().trim().min(2).max(500).optional(),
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
  city: z.string().trim().max(120).optional().or(z.literal("")),
  serviceArea: z.string().trim().max(200).optional().or(z.literal("")),
  latitude: z.number().min(-90).max(90).nullable().optional(),
  longitude: z.number().min(-180).max(180).nullable().optional(),
  bioEn: z.string().trim().max(1000).optional().or(z.literal("")),
  bioNe: z.string().trim().max(1000).optional().or(z.literal("")),
  experienceYears: z.coerce.number().int().min(0).max(60).default(1),
  categoryIds: z.array(z.coerce.number().int().positive()).min(1),
});
export type CreateProviderInput = z.infer<typeof createProviderSchema>;

/**
 * Ultra-simple 2-minute Mistri self-registration (NO citizenship/ID photo required at launch).
 */
export const registerMistriSchema = z.object({
  fullName: z.string().trim().min(2, "Please enter your name").max(160),
  phone: z.string().trim().min(7, "Please enter your mobile number").max(30),
  categoryIds: z.array(z.coerce.number().int().positive()).min(1, "Select at least one skill"),
  city: z.string().trim().max(120).optional().or(z.literal("")),
  serviceArea: z.string().trim().max(200).optional().or(z.literal("")),
  latitude: z.number().min(-90).max(90).nullable().optional(),
  longitude: z.number().min(-180).max(180).nullable().optional(),
  serviceRadiusKm: z.coerce.number().int().min(3).max(50).default(15),
  experienceYears: z.coerce.number().int().min(0).max(60).default(1),
  bioEn: z.string().trim().max(1000).optional().or(z.literal("")),
});
export type RegisterMistriInput = z.infer<typeof registerMistriSchema>;

export const updateMistriOnlineStatusSchema = z.object({
  isOnline: z.boolean().optional(),
  latitude: z.number().min(-90).max(90).nullable().optional(),
  longitude: z.number().min(-180).max(180).nullable().optional(),
  serviceRadiusKm: z.coerce.number().int().min(3).max(50).optional(),
  city: z.string().trim().max(120).optional(),
  serviceArea: z.string().trim().max(200).optional(),
});
export type UpdateMistriOnlineStatusInput = z.infer<typeof updateMistriOnlineStatusSchema>;

export const createMistriOfferSchema = z.object({
  inspectOnSite: z.boolean().default(true),
  estimatedVisitNpr: z.coerce.number().int().nonnegative().max(100000).nullable().optional(),
  estimatedTotalNpr: z.coerce.number().int().nonnegative().max(5000000).nullable().optional(),
  etaMinutes: z.coerce.number().int().min(5).max(360).default(30),
  message: z.string().trim().max(500).optional().or(z.literal("")),
  latitude: z.number().min(-90).max(90).nullable().optional(),
  longitude: z.number().min(-180).max(180).nullable().optional(),
});
export type CreateMistriOfferInput = z.infer<typeof createMistriOfferSchema>;

export const acceptMistriOfferSchema = z.object({
  offerId: z.string().uuid(),
});
export type AcceptMistriOfferInput = z.infer<typeof acceptMistriOfferSchema>;

export const updateMistriJobProgressSchema = z.object({
  status: z.enum(["EN_ROUTE", "ARRIVED", "IN_PROGRESS", "COMPLETED"]),
  latitude: z.number().min(-90).max(90).nullable().optional(),
  longitude: z.number().min(-180).max(180).nullable().optional(),
  etaMinutes: z.coerce.number().int().min(1).max(360).nullable().optional(),
  finalQuoteNpr: z.coerce.number().int().nonnegative().max(5000000).nullable().optional(),
});
export type UpdateMistriJobProgressInput = z.infer<typeof updateMistriJobProgressSchema>;

export const adminApproveProviderSchema = z.object({
  approvalStatus: ProviderApprovalStatusSchema,
  isVerified: z.boolean().optional(),
  isActive: z.boolean().optional(),
});
export type AdminApproveProviderInput = z.infer<typeof adminApproveProviderSchema>;

export const nearbyMistrisQuerySchema = z.object({
  lat: z.coerce.number().min(-90).max(90).optional(),
  lng: z.coerce.number().min(-180).max(180).optional(),
  categoryId: z.coerce.number().int().positive().optional(),
  radiusKm: z.coerce.number().min(1).max(100).default(20),
});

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
  userId?: string | null;
  fullName: string;
  phone: string | null;
  avatarUrl: string | null;
  bio: string | null;
  experienceYears: number;
  isVerified: boolean;
  isActive: boolean;
  isOnline: boolean;
  approvalStatus: ProviderApprovalStatus;
  city: string | null;
  serviceArea: string | null;
  serviceRadiusKm: number;
  currentLat: number | null;
  currentLng: number | null;
  locationUpdatedAt: string | null;
  avgRating: number;
  completedJobsCount: number;
  categoryIds: number[];
}

export interface NearbyMistriDto {
  id: string;
  fullName: string;
  avatarUrl: string | null;
  experienceYears: number;
  avgRating: number;
  completedJobsCount: number;
  isVerified: boolean;
  city: string | null;
  serviceArea: string | null;
  /** Deterministically offset ~150m public pin until confirmed */
  latitude: number;
  longitude: number;
  distanceKm: number | null;
  categoryIds: number[];
  categoryNames: string[];
}

export interface ServiceBookingOfferDto {
  id: string;
  bookingId: string;
  providerId: string;
  providerName: string;
  providerAvatarUrl: string | null;
  providerAvgRating: number;
  providerExperienceYears: number;
  providerCompletedJobs: number;
  providerIsVerified: boolean;
  /** Revealed only when offer is ACCEPTED */
  providerPhone: string | null;
  estimatedVisitNpr: number | null;
  estimatedTotalNpr: number | null;
  inspectOnSite: boolean;
  etaMinutes: number;
  distanceKm: number | null;
  message: string | null;
  status: OfferStatus;
  createdAt: string;
}

export interface ServiceBookingDto {
  id: string;
  bookingCode: string;
  categoryId: number;
  categoryName: string;
  categorySlug: string;
  urgency: BookingUrgency;
  locationName: string | null;
  address: string;
  addressEn: string;
  addressNe: string | null;
  landmark: string | null;
  latitude: number | null;
  longitude: number | null;
  publicLatitude: number | null;
  publicLongitude: number | null;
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
  kalankiFallbackAlertedAt: string | null;
  providerLiveLat: number | null;
  providerLiveLng: number | null;
  providerLiveUpdatedAt: string | null;
  providerEtaMinutes: number | null;
  assignedProvider: {
    id: string;
    fullName: string;
    phone: string;
    avgRating: number;
    experienceYears: number;
    completedJobsCount?: number;
  } | null;
  offers: ServiceBookingOfferDto[];
  review: {
    id: string;
    rating: number;
    comment: string | null;
    createdAt: string;
  } | null;
  createdAt: string;
  updatedAt: string;
}

export interface MistriNearbyRequestDto {
  id: string;
  bookingCode: string;
  categoryId: number;
  categoryName: string;
  categorySlug: string;
  urgency: BookingUrgency;
  areaLabel: string;
  /** ~150m privacy-offset coordinates until homeowner confirms this Mistri */
  publicLatitude: number | null;
  publicLongitude: number | null;
  distanceKm: number | null;
  issueTitle: string;
  issueDescription: string;
  issuePhotos: string[];
  preferredDate: string;
  preferredSlot: PreferredSlot;
  status: BookingStatus;
  createdAt: string;
  myOffer: ServiceBookingOfferDto | null;
}

export interface AdminLiveBoardDto {
  bookings: ServiceBookingDto[];
  providers: ServiceProviderDto[];
  pendingProviders: ServiceProviderDto[];
  onlineProvidersCount: number;
  openBookingsCount: number;
  fallbackAlertCount: number;
}
