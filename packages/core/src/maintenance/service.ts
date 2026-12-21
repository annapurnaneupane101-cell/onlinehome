import crypto from "node:crypto";
import { prisma } from "@onlinehome/db";
import { pickLocalized } from "@onlinehome/i18n";
import {
  calculateDistanceKm,
  distortCoordinatesForPrivacy,
  type AdminApproveProviderInput,
  type AdminLiveBoardDto,
  type BookingStatus,
  type BookingUrgency,
  type CreateMistriOfferInput,
  type CreateProviderInput,
  type CreateServiceBookingInput,
  type CreateServiceReviewInput,
  type Locale,
  type MistriNearbyRequestDto,
  type NearbyMistriDto,
  type OfferStatus,
  type PaymentPreference,
  type PreferredSlot,
  type ProviderApprovalStatus,
  type RegisterMistriInput,
  type ServiceBookingDto,
  type ServiceBookingOfferDto,
  type ServiceCategoryDto,
  type ServiceProviderDto,
  type UpdateMistriJobProgressInput,
  type UpdateMistriOnlineStatusInput,
} from "@onlinehome/schemas";
import { AppError } from "../errors";
import { assertCapability, type AuthContext } from "../auth/identity";
import { sendExpoPushToUsers } from "../devices/service";

const KALANKI_FALLBACK_DELAY_MS = 3 * 60 * 1000; // 3 minutes

function generateBookingCode(): string {
  const year = new Date().getFullYear();
  const suffix = crypto.randomBytes(2).toString("hex").toUpperCase();
  return `MSW-${year}-${suffix}`;
}

function defaultPreferredSlot(): PreferredSlot {
  const hour = new Date().getHours();
  if (hour < 11) return "MORNING_8_11";
  if (hour < 14) return "MIDDAY_11_14";
  if (hour < 17) return "AFTERNOON_14_17";
  return "EVENING_17_20";
}

function serializeProvider(
  row: {
    id: string;
    userId: string | null;
    fullName: string;
    phone: string;
    avatarUrl: string | null;
    bioEn: string | null;
    bioNe: string | null;
    experienceYears: number;
    isVerified: boolean;
    isActive: boolean;
    isOnline: boolean;
    approvalStatus: string;
    city: string | null;
    serviceArea: string | null;
    serviceRadiusKm: number;
    currentLat: number | null;
    currentLng: number | null;
    locationUpdatedAt: Date | null;
    avgRating: unknown;
    completedJobsCount: number;
    categories: Array<{ categoryId: number }>;
  },
  locale: Locale,
): ServiceProviderDto {
  return {
    id: row.id,
    userId: row.userId,
    fullName: row.fullName,
    phone: row.phone,
    avatarUrl: row.avatarUrl,
    bio: pickLocalized(row.bioEn, row.bioNe, locale) || null,
    experienceYears: row.experienceYears,
    isVerified: row.isVerified,
    isActive: row.isActive,
    isOnline: row.isOnline,
    approvalStatus: (row.approvalStatus || "PENDING") as ProviderApprovalStatus,
    city: row.city,
    serviceArea: row.serviceArea,
    serviceRadiusKm: row.serviceRadiusKm,
    currentLat: row.currentLat,
    currentLng: row.currentLng,
    locationUpdatedAt: row.locationUpdatedAt ? row.locationUpdatedAt.toISOString() : null,
    avgRating: Number(row.avgRating),
    completedJobsCount: row.completedJobsCount,
    categoryIds: row.categories.map((c) => c.categoryId),
  };
}

function serializeOffer(
  offer: {
    id: string;
    bookingId: string;
    providerId: string;
    estimatedVisitNpr: number | null;
    estimatedTotalNpr: number | null;
    inspectOnSite: boolean;
    etaMinutes: number;
    distanceKm: number | null;
    message: string | null;
    status: string;
    createdAt: Date;
    provider: {
      fullName: string;
      phone: string;
      avatarUrl: string | null;
      avgRating: unknown;
      experienceYears: number;
      completedJobsCount: number;
      isVerified: boolean;
    };
  },
  revealPhone: boolean,
): ServiceBookingOfferDto {
  return {
    id: offer.id,
    bookingId: offer.bookingId,
    providerId: offer.providerId,
    providerName: offer.provider.fullName,
    providerAvatarUrl: offer.provider.avatarUrl,
    providerAvgRating: Number(offer.provider.avgRating),
    providerExperienceYears: offer.provider.experienceYears,
    providerCompletedJobs: offer.provider.completedJobsCount,
    providerIsVerified: offer.provider.isVerified,
    providerPhone:
      revealPhone || offer.status === "ACCEPTED" ? offer.provider.phone : null,
    estimatedVisitNpr: offer.estimatedVisitNpr,
    estimatedTotalNpr: offer.estimatedTotalNpr,
    inspectOnSite: offer.inspectOnSite,
    etaMinutes: offer.etaMinutes,
    distanceKm: offer.distanceKm !== null ? Number(offer.distanceKm.toFixed(1)) : null,
    message: offer.message,
    status: offer.status as OfferStatus,
    createdAt: offer.createdAt.toISOString(),
  };
}

const BOOKING_INCLUDE = {
  category: true,
  location: true,
  assignedProvider: true,
  review: true,
  offers: {
    include: {
      provider: {
        select: {
          fullName: true,
          phone: true,
          avatarUrl: true,
          avgRating: true,
          experienceYears: true,
          completedJobsCount: true,
          isVerified: true,
        },
      },
    },
    orderBy: [{ createdAt: "asc" as const }],
  },
};

function serializeBooking(
  row: {
    id: string;
    bookingCode: string;
    categoryId: number;
    urgency: string;
    addressEn: string;
    addressNe: string | null;
    landmark: string | null;
    latitude: number | null;
    longitude: number | null;
    publicLatitude: number | null;
    publicLongitude: number | null;
    contactName: string;
    contactPhone: string;
    issueTitleEn: string;
    issueTitleNe: string | null;
    issueDescriptionEn: string;
    issueDescriptionNe: string | null;
    issuePhotos: unknown;
    preferredDate: Date;
    preferredSlot: string;
    status: string;
    inspectionFeeNpr: number;
    paymentPreference: string;
    inspectionFeePaid: boolean;
    finalQuoteNpr: number | null;
    finalPaid: boolean;
    adminNotes: string | null;
    kalankiFallbackAlertedAt: Date | null;
    providerLiveLat: number | null;
    providerLiveLng: number | null;
    providerLiveUpdatedAt: Date | null;
    providerEtaMinutes: number | null;
    createdAt: Date;
    updatedAt: Date;
    category: { nameEn: string; nameNe: string; slug: string };
    location?: { nameEn: string; nameNe: string } | null;
    assignedProvider?: {
      id: string;
      fullName: string;
      phone: string;
      avgRating: unknown;
      experienceYears: number;
      completedJobsCount?: number;
    } | null;
    offers?: Array<{
      id: string;
      bookingId: string;
      providerId: string;
      estimatedVisitNpr: number | null;
      estimatedTotalNpr: number | null;
      inspectOnSite: boolean;
      etaMinutes: number;
      distanceKm: number | null;
      message: string | null;
      status: string;
      createdAt: Date;
      provider: {
        fullName: string;
        phone: string;
        avatarUrl: string | null;
        avgRating: unknown;
        experienceYears: number;
        completedJobsCount: number;
        isVerified: boolean;
      };
    }>;
    review?: {
      id: string;
      rating: number;
      commentEn: string | null;
      commentNe: string | null;
      createdAt: Date;
    } | null;
  },
  locale: Locale,
  isStaff = false,
): ServiceBookingDto {
  const photos = Array.isArray(row.issuePhotos)
    ? row.issuePhotos.filter((p): p is string => typeof p === "string")
    : [];

  const sortedOffers = (row.offers ?? [])
    .slice()
    .sort((a, b) => {
      if (a.status === "ACCEPTED" && b.status !== "ACCEPTED") return -1;
      if (b.status === "ACCEPTED" && a.status !== "ACCEPTED") return 1;
      return a.etaMinutes - b.etaMinutes;
    })
    .map((o) => serializeOffer(o, isStaff));

  return {
    id: row.id,
    bookingCode: row.bookingCode,
    categoryId: row.categoryId,
    categoryName: pickLocalized(row.category.nameEn, row.category.nameNe, locale),
    categorySlug: row.category.slug,
    urgency: (row.urgency || "NOW") as BookingUrgency,
    locationName: row.location
      ? pickLocalized(row.location.nameEn, row.location.nameNe, locale)
      : null,
    address: pickLocalized(row.addressEn, row.addressNe, locale),
    addressEn: row.addressEn,
    addressNe: row.addressNe,
    landmark: row.landmark,
    latitude: row.latitude,
    longitude: row.longitude,
    publicLatitude: row.publicLatitude,
    publicLongitude: row.publicLongitude,
    contactName: row.contactName,
    contactPhone: row.contactPhone,
    issueTitle: pickLocalized(row.issueTitleEn, row.issueTitleNe, locale),
    issueTitleEn: row.issueTitleEn,
    issueTitleNe: row.issueTitleNe,
    issueDescription: pickLocalized(row.issueDescriptionEn, row.issueDescriptionNe, locale),
    issueDescriptionEn: row.issueDescriptionEn,
    issueDescriptionNe: row.issueDescriptionNe,
    issuePhotos: photos,
    preferredDate: row.preferredDate.toISOString().slice(0, 10),
    preferredSlot: row.preferredSlot as PreferredSlot,
    status: row.status as BookingStatus,
    inspectionFeeNpr: row.inspectionFeeNpr,
    paymentPreference: row.paymentPreference as PaymentPreference,
    inspectionFeePaid: row.inspectionFeePaid,
    finalQuoteNpr: row.finalQuoteNpr,
    finalPaid: row.finalPaid,
    adminNotes: row.adminNotes,
    kalankiFallbackAlertedAt: row.kalankiFallbackAlertedAt
      ? row.kalankiFallbackAlertedAt.toISOString()
      : null,
    providerLiveLat: row.providerLiveLat,
    providerLiveLng: row.providerLiveLng,
    providerLiveUpdatedAt: row.providerLiveUpdatedAt
      ? row.providerLiveUpdatedAt.toISOString()
      : null,
    providerEtaMinutes: row.providerEtaMinutes,
    assignedProvider: row.assignedProvider
      ? {
          id: row.assignedProvider.id,
          fullName: row.assignedProvider.fullName,
          phone: row.assignedProvider.phone,
          avgRating: Number(row.assignedProvider.avgRating),
          experienceYears: row.assignedProvider.experienceYears,
          completedJobsCount: row.assignedProvider.completedJobsCount,
        }
      : null,
    offers: sortedOffers,
    review: row.review
      ? {
          id: row.review.id,
          rating: row.review.rating,
          comment: pickLocalized(row.review.commentEn, row.review.commentNe, locale) || null,
          createdAt: row.review.createdAt.toISOString(),
        }
      : null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

async function getAdminUserIds(): Promise<string[]> {
  const caps = await prisma.userCapability.findMany({
    where: { capability: { in: ["admin", "field_agent", "support_admin"] } },
    select: { userId: true },
  });
  return Array.from(new Set(caps.map((c) => c.userId)));
}

export async function listServiceCategories(locale: Locale): Promise<ServiceCategoryDto[]> {
  const rows = await prisma.serviceCategory.findMany({
    where: { isActive: true },
    orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
  });

  return rows.map((row) => ({
    id: row.id,
    slug: row.slug,
    name: pickLocalized(row.nameEn, row.nameNe, locale),
    nameEn: row.nameEn,
    nameNe: row.nameNe,
    description: pickLocalized(row.descriptionEn, row.descriptionNe, locale) || null,
    descriptionEn: row.descriptionEn,
    descriptionNe: row.descriptionNe,
    iconName: row.iconName,
    inspectionFeeNpr: row.inspectionFeeNpr,
    estimatedMinNpr: row.estimatedMinNpr,
    estimatedMaxNpr: row.estimatedMaxNpr,
    sortOrder: row.sortOrder,
  }));
}

/**
 * Returns nearby online, Kalanki-approved Mistris for the homeowner's Free OSM Radar Map.
 * Coordinates are deterministically offset (~150m) and phones are NEVER exposed before confirmation.
 */
export async function listNearbyOnlineMistris(
  params: { lat?: number; lng?: number; categoryId?: number; radiusKm?: number },
  locale: Locale,
): Promise<NearbyMistriDto[]> {
  const radiusKm = params.radiusKm ?? 20;
  const hasOrigin =
    typeof params.lat === "number" &&
    Number.isFinite(params.lat) &&
    typeof params.lng === "number" &&
    Number.isFinite(params.lng);

  const providers = await prisma.serviceProvider.findMany({
    where: {
      isActive: true,
      approvalStatus: "APPROVED",
      isOnline: true,
      ...(params.categoryId
        ? { categories: { some: { categoryId: params.categoryId } } }
        : {}),
    },
    include: {
      categories: {
        include: {
          category: { select: { id: true, nameEn: true, nameNe: true } },
        },
      },
    },
    orderBy: [{ avgRating: "desc" }, { completedJobsCount: "desc" }],
    take: 80,
  });

  const out: NearbyMistriDto[] = [];
  for (const p of providers) {
    const rawLat = p.currentLat ?? 27.6933;
    const rawLng = p.currentLng ?? 85.2816;
    const dist = hasOrigin
      ? calculateDistanceKm(params.lat!, params.lng!, rawLat, rawLng)
      : null;

    if (dist !== null && dist > Math.max(radiusKm, p.serviceRadiusKm)) {
      continue;
    }

    const blurred = distortCoordinatesForPrivacy(rawLat, rawLng, `mistri:${p.id}`);
    out.push({
      id: p.id,
      fullName: p.fullName,
      avatarUrl: p.avatarUrl,
      experienceYears: p.experienceYears,
      avgRating: Number(p.avgRating),
      completedJobsCount: p.completedJobsCount,
      isVerified: p.isVerified,
      city: p.city,
      serviceArea: p.serviceArea,
      latitude: blurred.lat,
      longitude: blurred.lng,
      distanceKm: dist !== null ? Number(dist.toFixed(1)) : null,
      categoryIds: p.categories.map((c) => c.categoryId),
      categoryNames: p.categories.map((c) =>
        pickLocalized(c.category.nameEn, c.category.nameNe, locale),
      ),
    });
  }

  out.sort((a, b) => (a.distanceKm ?? 999) - (b.distanceKm ?? 999));
  return out;
}

export async function createServiceBooking(
  auth: AuthContext,
  input: CreateServiceBookingInput,
  locale: Locale,
): Promise<ServiceBookingDto> {
  const category = await prisma.serviceCategory.findUnique({
    where: { id: input.categoryId },
  });
  if (!category || !category.isActive) {
    throw new AppError(404, "NOT_FOUND", "Selected maintenance category is not available.");
  }

  const bookingCode = generateBookingCode();
  const hasCoords =
    typeof input.latitude === "number" &&
    Number.isFinite(input.latitude) &&
    typeof input.longitude === "number" &&
    Number.isFinite(input.longitude);

  const publicPin = hasCoords
    ? distortCoordinatesForPrivacy(input.latitude!, input.longitude!, `booking:${bookingCode}`)
    : null;

  const preferredDateStr = input.preferredDate || new Date().toISOString().slice(0, 10);
  const preferredSlot = input.preferredSlot || defaultPreferredSlot();
  const issueTitleEn = input.issueTitleEn?.trim() || `${category.nameEn} Request`;
  const issueTitleNe = input.issueTitleNe?.trim() || `${category.nameNe} अनुरोध`;

  const created = await prisma.serviceBooking.create({
    data: {
      bookingCode,
      customerUserId: auth.authUserId,
      categoryId: category.id,
      urgency: input.urgency ?? "NOW",
      broadcastRadiusKm: input.broadcastRadiusKm ?? 15,
      locationId: input.locationId ?? null,
      addressEn: input.addressEn,
      addressNe: input.addressNe || null,
      landmark: input.landmark || null,
      latitude: hasCoords ? input.latitude! : null,
      longitude: hasCoords ? input.longitude! : null,
      publicLatitude: publicPin?.lat ?? null,
      publicLongitude: publicPin?.lng ?? null,
      contactName: input.contactName,
      contactPhone: input.contactPhone,
      issueTitleEn,
      issueTitleNe,
      issueDescriptionEn: input.issueDescriptionEn,
      issueDescriptionNe: input.issueDescriptionNe || null,
      issuePhotos: input.issuePhotos,
      preferredDate: new Date(`${preferredDateStr}T00:00:00.000Z`),
      preferredSlot,
      status: "SEARCHING",
      inspectionFeeNpr: 0,
      paymentPreference: input.paymentPreference,
      inspectionFeePaid: false,
    },
    include: BOOKING_INCLUDE,
  });

  await prisma.auditLog.create({
    data: {
      actorUserId: auth.authUserId,
      action: "MAINTENANCE_BOOKING_CREATED",
      entityType: "service_booking",
      entityId: created.id,
      metadata: {
        bookingCode: created.bookingCode,
        categorySlug: category.slug,
        urgency: created.urgency,
      },
    },
  });

  // Live Uber broadcast: notify matching nearby online approved Mistris via Expo Push
  void (async () => {
    try {
      const onlineProviders = await prisma.serviceProvider.findMany({
        where: {
          isActive: true,
          approvalStatus: "APPROVED",
          isOnline: true,
          userId: { not: null },
          ...(category.slug !== "emergency-sos"
            ? { categories: { some: { categoryId: category.id } } }
            : {}),
        },
        select: {
          userId: true,
          currentLat: true,
          currentLng: true,
          serviceRadiusKm: true,
        },
      });

      const targetUserIds: string[] = [];
      for (const p of onlineProviders) {
        if (!p.userId || p.userId === auth.authUserId) continue;
        if (hasCoords && p.currentLat !== null && p.currentLng !== null) {
          const km = calculateDistanceKm(
            input.latitude!,
            input.longitude!,
            p.currentLat,
            p.currentLng,
          );
          if (km > Math.max(created.broadcastRadiusKm, p.serviceRadiusKm)) continue;
        }
        targetUserIds.push(p.userId);
      }

      if (targetUserIds.length > 0) {
        const urgentPrefixEn = created.urgency === "EMERGENCY" ? "🚨 URGENT: " : "🔧 New Job: ";
        const urgentPrefixNe = created.urgency === "EMERGENCY" ? "🚨 आकस्मिक: " : "🔧 नयाँ काम: ";
        await sendExpoPushToUsers(targetUserIds, {
          titleEn: `${urgentPrefixEn}${category.nameEn} near ${input.addressEn.split(",")[0]}`,
          titleNe: `${urgentPrefixNe}${category.nameNe} (${input.addressEn.split(",")[0]})`,
          bodyEn: `${issueTitleEn} — Open Mistri Sewa to accept & send your ETA!`,
          bodyNe: `${input.issueDescriptionEn.slice(0, 80)} — मिस्त्री सेवा खोलेर तुरुन्त अफर पठाउनुहोस्!`,
          data: { type: "mistri_nearby_request", bookingId: created.id },
        });
      }
    } catch {
      // Non-fatal push broadcast
    }
  })();

  return serializeBooking(created, locale);
}

/**
 * Checks if a SEARCHING booking has waited >= 3 minutes with zero offers and alerts Kalanki Desk once.
 */
async function triggerKalankiFallbackIfNeeded(booking: {
  id: string;
  bookingCode: string;
  status: string;
  addressEn: string;
  createdAt: Date;
  kalankiFallbackAlertedAt: Date | null;
  category: { nameEn: string; nameNe: string };
  offers?: Array<{ id: string }>;
}): Promise<Date | null> {
  if (
    booking.status !== "SEARCHING" ||
    booking.kalankiFallbackAlertedAt ||
    (booking.offers && booking.offers.length > 0)
  ) {
    return booking.kalankiFallbackAlertedAt;
  }

  if (Date.now() - booking.createdAt.getTime() < KALANKI_FALLBACK_DELAY_MS) {
    return null;
  }

  const now = new Date();
  await prisma.serviceBooking
    .update({
      where: { id: booking.id },
      data: { kalankiFallbackAlertedAt: now },
    })
    .catch(() => null);

  void (async () => {
    try {
      const adminIds = await getAdminUserIds();
      if (adminIds.length > 0) {
        await sendExpoPushToUsers(adminIds, {
          titleEn: `Kalanki Fallback Needed (${booking.bookingCode})`,
          titleNe: `कलंकी अफिस सहयोग आवश्यक (${booking.bookingCode})`,
          bodyEn: `No Mistri responded in 3 min for ${booking.category.nameEn} at ${booking.addressEn}. Assign from /admin/maintenance.`,
          bodyNe: `${booking.addressEn} मा ${booking.category.nameNe} का लागि ३ मिनेटसम्म अफर आएन। कृपया मिस्त्री खटाउनुहोस्।`,
          data: { type: "mistri_kalanki_fallback", bookingId: booking.id },
        });
      }
    } catch {
      // Non-fatal
    }
  })();

  return now;
}

export async function listMyBookings(
  auth: AuthContext,
  locale: Locale,
): Promise<ServiceBookingDto[]> {
  const rows = await prisma.serviceBooking.findMany({
    where: { customerUserId: auth.authUserId },
    include: BOOKING_INCLUDE,
    orderBy: { createdAt: "desc" },
  });

  for (const row of rows) {
    const alertedAt = await triggerKalankiFallbackIfNeeded(row);
    if (alertedAt) row.kalankiFallbackAlertedAt = alertedAt;
  }

  return rows.map((row) => serializeBooking(row, locale, auth.isAdmin || auth.isFieldAgent));
}

export async function getBookingById(
  auth: AuthContext,
  bookingId: string,
  locale: Locale,
): Promise<ServiceBookingDto> {
  const row = await prisma.serviceBooking.findUnique({
    where: { id: bookingId },
    include: BOOKING_INCLUDE,
  });

  if (!row) {
    throw new AppError(404, "NOT_FOUND", "Maintenance booking not found.");
  }

  const isAssignedMistri = Boolean(
    row.assignedProvider?.userId && row.assignedProvider.userId === auth.authUserId,
  );
  const isStaff = auth.isAdmin || auth.isFieldAgent;
  if (row.customerUserId !== auth.authUserId && !isAssignedMistri && !isStaff) {
    throw new AppError(403, "FORBIDDEN", "You cannot access another customer's booking.");
  }

  const alertedAt = await triggerKalankiFallbackIfNeeded(row);
  if (alertedAt) row.kalankiFallbackAlertedAt = alertedAt;

  return serializeBooking(row, locale, isStaff);
}

/**
 * Homeowner confirms 1 Mistri from incoming offers → unlocks exact house pin & phone for both sides!
 */
export async function acceptBookingOffer(
  auth: AuthContext,
  bookingId: string,
  offerId: string,
  locale: Locale,
): Promise<ServiceBookingDto> {
  const booking = await prisma.serviceBooking.findUnique({
    where: { id: bookingId },
    include: { offers: { include: { provider: true } }, category: true },
  });

  if (!booking) throw new AppError(404, "NOT_FOUND", "Booking not found.");
  if (booking.customerUserId !== auth.authUserId && !auth.isAdmin) {
    throw new AppError(403, "FORBIDDEN", "Only the customer can confirm a Mistri offer.");
  }
  if (!["REQUESTED", "SEARCHING", "OFFERS_RECEIVED", "CONFIRMED"].includes(booking.status)) {
    throw new AppError(400, "BAD_REQUEST", `Cannot accept offer when booking is ${booking.status}.`);
  }

  const chosen = booking.offers.find((o) => o.id === offerId);
  if (!chosen) {
    throw new AppError(404, "NOT_FOUND", "Selected Mistri offer not found.");
  }

  const now = new Date();
  const updated = await prisma.$transaction(async (tx) => {
    await tx.serviceBookingOffer.update({
      where: { id: chosen.id },
      data: { status: "ACCEPTED" },
    });
    await tx.serviceBookingOffer.updateMany({
      where: { bookingId: booking.id, id: { not: chosen.id }, status: "PENDING" },
      data: { status: "DECLINED" },
    });
    return tx.serviceBooking.update({
      where: { id: booking.id },
      data: {
        assignedProviderId: chosen.providerId,
        assignedAt: now,
        acceptedAt: now,
        enRouteAt: now,
        status: "EN_ROUTE",
        providerEtaMinutes: chosen.etaMinutes,
        providerLiveLat: chosen.provider.currentLat,
        providerLiveLng: chosen.provider.currentLng,
        providerLiveUpdatedAt: now,
      },
      include: BOOKING_INCLUDE,
    });
  });

  if (chosen.provider.userId) {
    void sendExpoPushToUsers([chosen.provider.userId], {
      titleEn: `Job Confirmed! (${updated.bookingCode})`,
      titleNe: `काम पक्का भयो! (${updated.bookingCode})`,
      bodyEn: `${updated.contactName} confirmed you for ${booking.category.nameEn}. Exact location & Call are now unlocked!`,
      bodyNe: `${updated.contactName} ले तपाईंलाई छान्नुभयो। घरको सही लोकेसन र फोन नम्बर खुल्यो!`,
      data: { type: "mistri_job_confirmed", bookingId: updated.id },
    });
  }

  return serializeBooking(updated, locale);
}

export async function cancelMyBooking(
  auth: AuthContext,
  bookingId: string,
  reason: string | undefined,
  locale: Locale,
): Promise<ServiceBookingDto> {
  const existing = await prisma.serviceBooking.findUnique({ where: { id: bookingId } });
  if (!existing) throw new AppError(404, "NOT_FOUND", "Booking not found.");
  if (existing.customerUserId !== auth.authUserId && !auth.isAdmin) {
    throw new AppError(403, "FORBIDDEN", "Not allowed to cancel this booking.");
  }
  if (["COMPLETED", "CANCELLED", "IN_PROGRESS"].includes(existing.status)) {
    throw new AppError(
      400,
      "BAD_REQUEST",
      `Booking in status ${existing.status} cannot be cancelled.`,
    );
  }

  const updated = await prisma.serviceBooking.update({
    where: { id: bookingId },
    data: {
      status: "CANCELLED",
      cancellationReason: reason || "Cancelled by customer",
    },
    include: BOOKING_INCLUDE,
  });

  return serializeBooking(updated, locale);
}

export async function submitServiceReview(
  auth: AuthContext,
  bookingId: string,
  input: CreateServiceReviewInput,
  locale: Locale,
) {
  const booking = await prisma.serviceBooking.findUnique({
    where: { id: bookingId },
    include: { review: true },
  });

  if (!booking) throw new AppError(404, "NOT_FOUND", "Booking not found.");
  if (booking.customerUserId !== auth.authUserId) {
    throw new AppError(
      403,
      "FORBIDDEN",
      "Only the customer who booked this service can leave a review.",
    );
  }
  if (booking.status !== "COMPLETED") {
    throw new AppError(400, "BAD_REQUEST", "You can only review a completed service booking.");
  }
  if (!booking.assignedProviderId) {
    throw new AppError(400, "BAD_REQUEST", "No technician was assigned to this booking.");
  }
  if (booking.review) {
    throw new AppError(409, "CONFLICT", "You have already submitted a review for this booking.");
  }

  const providerId = booking.assignedProviderId;

  const review = await prisma.$transaction(async (tx) => {
    const created = await tx.serviceReview.create({
      data: {
        bookingId: booking.id,
        customerUserId: auth.authUserId,
        providerId,
        rating: input.rating,
        commentEn: input.commentEn || null,
        commentNe: input.commentNe || null,
      },
    });

    const agg = await tx.serviceReview.aggregate({
      where: { providerId },
      _avg: { rating: true },
    });

    await tx.serviceProvider.update({
      where: { id: providerId },
      data: { avgRating: Number((agg._avg.rating ?? input.rating).toFixed(2)) },
    });

    return created;
  });

  return {
    id: review.id,
    bookingId: review.bookingId,
    rating: review.rating,
    comment: pickLocalized(review.commentEn, review.commentNe, locale) || null,
    createdAt: review.createdAt.toISOString(),
  };
}

// ============================================================================
// MISTRI PARTNER MODE (SELF-REGISTRATION, ONLINE TOGGLE, LIVE OFFERS & TRACKING)
// ============================================================================

export async function getMyMistriProfile(
  auth: AuthContext,
  locale: Locale,
): Promise<ServiceProviderDto | null> {
  const row = await prisma.serviceProvider.findUnique({
    where: { userId: auth.authUserId },
    include: { categories: { select: { categoryId: true } } },
  });
  if (!row) return null;
  return serializeProvider(row, locale);
}

/**
 * Ultra-simple 2-minute Mistri self-signup (no citizenship/ID photo needed at launch).
 * Sets approvalStatus = PENDING until Kalanki Admin clicks Approve (1 click).
 */
export async function registerMistriProfile(
  auth: AuthContext,
  input: RegisterMistriInput,
  locale: Locale,
): Promise<ServiceProviderDto> {
  const existing = await prisma.serviceProvider.findUnique({
    where: { userId: auth.authUserId },
  });

  const saved = await prisma.$transaction(async (tx) => {
    let providerId: string;
    if (existing) {
      await tx.serviceProviderCategory.deleteMany({ where: { providerId: existing.id } });
      const updated = await tx.serviceProvider.update({
        where: { id: existing.id },
        data: {
          fullName: input.fullName,
          phone: input.phone,
          email: auth.email,
          city: input.city || existing.city || "Kathmandu",
          serviceArea: input.serviceArea || existing.serviceArea || null,
          currentLat: input.latitude ?? existing.currentLat,
          currentLng: input.longitude ?? existing.currentLng,
          locationUpdatedAt:
            input.latitude !== undefined && input.latitude !== null
              ? new Date()
              : existing.locationUpdatedAt,
          serviceRadiusKm: input.serviceRadiusKm ?? existing.serviceRadiusKm,
          experienceYears: input.experienceYears,
          bioEn: input.bioEn || existing.bioEn,
          categories: {
            create: input.categoryIds.map((categoryId) => ({ categoryId })),
          },
        },
      });
      providerId = updated.id;
    } else {
      const created = await tx.serviceProvider.create({
        data: {
          userId: auth.authUserId,
          fullName: input.fullName,
          phone: input.phone,
          email: auth.email,
          avatarUrl: auth.avatarUrl,
          city: input.city || "Kathmandu",
          serviceArea: input.serviceArea || null,
          currentLat: input.latitude ?? null,
          currentLng: input.longitude ?? null,
          locationUpdatedAt:
            input.latitude !== undefined && input.latitude !== null ? new Date() : null,
          serviceRadiusKm: input.serviceRadiusKm ?? 15,
          experienceYears: input.experienceYears,
          bioEn: input.bioEn || null,
          isVerified: false,
          isActive: true,
          isOnline: false,
          approvalStatus: auth.isAdmin ? "APPROVED" : "PENDING",
          categories: {
            create: input.categoryIds.map((categoryId) => ({ categoryId })),
          },
        },
      });
      providerId = created.id;
    }

    await tx.userCapability.upsert({
      where: {
        userId_capability: { userId: auth.authUserId, capability: "technician" },
      },
      update: {},
      create: { userId: auth.authUserId, capability: "technician" },
    });

    await tx.profiles
      .update({
        where: { id: auth.authUserId },
        data: {
          full_name: input.fullName,
          phone: input.phone,
        },
      })
      .catch(() => null);

    return tx.serviceProvider.findUniqueOrThrow({
      where: { id: providerId },
      include: { categories: { select: { categoryId: true } } },
    });
  });

  if (!existing && saved.approvalStatus === "PENDING") {
    void (async () => {
      try {
        const adminIds = await getAdminUserIds();
        if (adminIds.length > 0) {
          await sendExpoPushToUsers(adminIds, {
            titleEn: `New Mistri Registration: ${saved.fullName}`,
            titleNe: `नयाँ मिस्त्री दर्ता: ${saved.fullName}`,
            bodyEn: `${saved.phone} (${saved.serviceArea || saved.city || "Nepal"}) — Approve in /admin/maintenance.`,
            bodyNe: `${saved.phone} — स्वीकृत गर्न /admin/maintenance खोल्नुहोस्।`,
            data: { type: "mistri_approval_needed", providerId: saved.id },
          });
        }
      } catch {
        // Non-fatal
      }
    })();
  }

  return serializeProvider(saved, locale);
}

export async function updateMyMistriStatus(
  auth: AuthContext,
  input: UpdateMistriOnlineStatusInput,
  locale: Locale,
): Promise<ServiceProviderDto> {
  const existing = await prisma.serviceProvider.findUnique({
    where: { userId: auth.authUserId },
  });
  if (!existing) {
    throw new AppError(404, "NOT_FOUND", "Please complete Mistri registration first.");
  }
  if (input.isOnline === true && existing.approvalStatus !== "APPROVED") {
    throw new AppError(
      403,
      "FORBIDDEN",
      "Your Mistri account is waiting for Kalanki Office approval before going Online.",
    );
  }

  const hasCoords =
    typeof input.latitude === "number" &&
    Number.isFinite(input.latitude) &&
    typeof input.longitude === "number" &&
    Number.isFinite(input.longitude);

  const updated = await prisma.serviceProvider.update({
    where: { id: existing.id },
    data: {
      ...(input.isOnline !== undefined ? { isOnline: input.isOnline } : {}),
      ...(input.serviceRadiusKm !== undefined ? { serviceRadiusKm: input.serviceRadiusKm } : {}),
      ...(input.city !== undefined ? { city: input.city } : {}),
      ...(input.serviceArea !== undefined ? { serviceArea: input.serviceArea } : {}),
      ...(hasCoords
        ? {
            currentLat: input.latitude!,
            currentLng: input.longitude!,
            locationUpdatedAt: new Date(),
          }
        : {}),
    },
    include: { categories: { select: { categoryId: true } } },
  });

  return serializeProvider(updated, locale);
}

/**
 * Lists open homeowner repair requests nearby for an approved Mistri.
 * Strictly returns ~150m privacy-offset coordinates & NO phone until confirmed!
 */
export async function listMistriNearbyRequests(
  auth: AuthContext,
  locale: Locale,
): Promise<MistriNearbyRequestDto[]> {
  const provider = await prisma.serviceProvider.findUnique({
    where: { userId: auth.authUserId },
    include: { categories: { select: { categoryId: true } } },
  });
  if (!provider) {
    throw new AppError(404, "NOT_FOUND", "Mistri profile not found.");
  }
  if (provider.approvalStatus !== "APPROVED") {
    return [];
  }

  const skillIds = provider.categories.map((c) => c.categoryId);
  const emergencyCat = await prisma.serviceCategory.findUnique({
    where: { slug: "emergency-sos" },
    select: { id: true },
  });
  const matchedCatIds = Array.from(
    new Set([...skillIds, ...(emergencyCat ? [emergencyCat.id] : [])]),
  );

  const openRows = await prisma.serviceBooking.findMany({
    where: {
      status: { in: ["SEARCHING", "OFFERS_RECEIVED", "REQUESTED"] },
      assignedProviderId: null,
      customerUserId: { not: auth.authUserId },
      ...(matchedCatIds.length > 0 ? { categoryId: { in: matchedCatIds } } : {}),
    },
    include: {
      category: true,
      offers: {
        where: { providerId: provider.id },
        include: {
          provider: {
            select: {
              fullName: true,
              phone: true,
              avatarUrl: true,
              avgRating: true,
              experienceYears: true,
              completedJobsCount: true,
              isVerified: true,
            },
          },
        },
      },
    },
    orderBy: [{ createdAt: "desc" }],
    take: 40,
  });

  const hasProvCoords = provider.currentLat !== null && provider.currentLng !== null;
  const result: MistriNearbyRequestDto[] = [];

  for (const row of openRows) {
    const pubLat =
      row.publicLatitude ??
      (row.latitude !== null && row.longitude !== null
        ? distortCoordinatesForPrivacy(row.latitude, row.longitude, `booking:${row.bookingCode}`)
            .lat
        : null);
    const pubLng =
      row.publicLongitude ??
      (row.latitude !== null && row.longitude !== null
        ? distortCoordinatesForPrivacy(row.latitude, row.longitude, `booking:${row.bookingCode}`)
            .lng
        : null);

    const dist =
      hasProvCoords && pubLat !== null && pubLng !== null
        ? calculateDistanceKm(provider.currentLat!, provider.currentLng!, pubLat, pubLng)
        : null;

    if (dist !== null && dist > Math.max(provider.serviceRadiusKm, row.broadcastRadiusKm, 25)) {
      continue;
    }

    const photos = Array.isArray(row.issuePhotos)
      ? row.issuePhotos.filter((p): p is string => typeof p === "string")
      : [];

    const myOfferRow = row.offers[0] ?? null;

    result.push({
      id: row.id,
      bookingCode: row.bookingCode,
      categoryId: row.categoryId,
      categoryName: pickLocalized(row.category.nameEn, row.category.nameNe, locale),
      categorySlug: row.category.slug,
      urgency: (row.urgency || "NOW") as BookingUrgency,
      areaLabel: pickLocalized(row.addressEn, row.addressNe, locale),
      publicLatitude: pubLat,
      publicLongitude: pubLng,
      distanceKm: dist !== null ? Number(dist.toFixed(1)) : null,
      issueTitle: pickLocalized(row.issueTitleEn, row.issueTitleNe, locale),
      issueDescription: pickLocalized(row.issueDescriptionEn, row.issueDescriptionNe, locale),
      issuePhotos: photos,
      preferredDate: row.preferredDate.toISOString().slice(0, 10),
      preferredSlot: row.preferredSlot as PreferredSlot,
      status: row.status as BookingStatus,
      createdAt: row.createdAt.toISOString(),
      myOffer: myOfferRow ? serializeOffer(myOfferRow, true) : null,
    });
  }

  result.sort((a, b) => {
    if (a.urgency === "EMERGENCY" && b.urgency !== "EMERGENCY") return -1;
    if (b.urgency === "EMERGENCY" && a.urgency !== "EMERGENCY") return 1;
    return (a.distanceKm ?? 999) - (b.distanceKm ?? 999);
  });

  return result;
}

export async function submitMistriOffer(
  auth: AuthContext,
  bookingId: string,
  input: CreateMistriOfferInput,
  locale: Locale,
): Promise<ServiceBookingOfferDto> {
  const provider = await prisma.serviceProvider.findUnique({
    where: { userId: auth.authUserId },
  });
  if (!provider || provider.approvalStatus !== "APPROVED") {
    throw new AppError(403, "FORBIDDEN", "Only approved Mistris can send offers.");
  }

  const booking = await prisma.serviceBooking.findUnique({
    where: { id: bookingId },
    include: { category: true },
  });
  if (!booking) throw new AppError(404, "NOT_FOUND", "Repair request not found.");
  if (!["SEARCHING", "OFFERS_RECEIVED", "REQUESTED"].includes(booking.status)) {
    throw new AppError(400, "BAD_REQUEST", "This repair request is no longer accepting offers.");
  }

  const lat = input.latitude ?? provider.currentLat;
  const lng = input.longitude ?? provider.currentLng;
  const distKm =
    lat !== null &&
    lng !== null &&
    booking.latitude !== null &&
    booking.longitude !== null
      ? Number(calculateDistanceKm(lat, lng, booking.latitude, booking.longitude).toFixed(1))
      : null;

  if (input.latitude !== undefined && input.latitude !== null && input.longitude !== undefined && input.longitude !== null) {
    await prisma.serviceProvider
      .update({
        where: { id: provider.id },
        data: {
          currentLat: input.latitude,
          currentLng: input.longitude,
          locationUpdatedAt: new Date(),
        },
      })
      .catch(() => null);
  }

  const savedOffer = await prisma.$transaction(async (tx) => {
    const offer = await tx.serviceBookingOffer.upsert({
      where: {
        bookingId_providerId: {
          bookingId: booking.id,
          providerId: provider.id,
        },
      },
      update: {
        inspectOnSite: input.inspectOnSite,
        estimatedVisitNpr: input.inspectOnSite ? null : (input.estimatedVisitNpr ?? null),
        estimatedTotalNpr: input.inspectOnSite ? null : (input.estimatedTotalNpr ?? null),
        etaMinutes: input.etaMinutes,
        distanceKm: distKm,
        message: input.message || null,
        status: "PENDING",
      },
      create: {
        bookingId: booking.id,
        providerId: provider.id,
        inspectOnSite: input.inspectOnSite,
        estimatedVisitNpr: input.inspectOnSite ? null : (input.estimatedVisitNpr ?? null),
        estimatedTotalNpr: input.inspectOnSite ? null : (input.estimatedTotalNpr ?? null),
        etaMinutes: input.etaMinutes,
        distanceKm: distKm,
        message: input.message || null,
        status: "PENDING",
      },
      include: {
        provider: {
          select: {
            fullName: true,
            phone: true,
            avatarUrl: true,
            avgRating: true,
            experienceYears: true,
            completedJobsCount: true,
            isVerified: true,
          },
        },
      },
    });

    if (["SEARCHING", "REQUESTED"].includes(booking.status)) {
      await tx.serviceBooking.update({
        where: { id: booking.id },
        data: { status: "OFFERS_RECEIVED" },
      });
    }

    return offer;
  });

  void sendExpoPushToUsers([booking.customerUserId], {
    titleEn: `${provider.fullName} can arrive in ~${input.etaMinutes} min!`,
    titleNe: `${provider.fullName} करिब ${input.etaMinutes} मिनेटमा आउन तयार!`,
    bodyEn: input.inspectOnSite
      ? `Tap to confirm ${provider.fullName} for ${booking.category.nameEn} (will inspect on site).`
      : `Tap to confirm ${provider.fullName} (${
          input.estimatedTotalNpr ? `Est. Rs. ${input.estimatedTotalNpr}` : "Ready now"
        }).`,
    bodyNe: `${booking.category.nameNe} का लागि ${provider.fullName} लाई पुष्टि गर्न ट्याप गर्नुहोस्।`,
    data: { type: "mistri_offer_received", bookingId: booking.id, offerId: savedOffer.id },
  });

  void locale;
  return serializeOffer(savedOffer, true);
}

export async function listMistriActiveJobs(
  auth: AuthContext,
  locale: Locale,
): Promise<ServiceBookingDto[]> {
  const provider = await prisma.serviceProvider.findUnique({
    where: { userId: auth.authUserId },
    select: { id: true },
  });
  if (!provider) return [];

  const rows = await prisma.serviceBooking.findMany({
    where: { assignedProviderId: provider.id },
    include: BOOKING_INCLUDE,
    orderBy: [{ updatedAt: "desc" }],
    take: 40,
  });

  return rows.map((row) => serializeBooking(row, locale, true));
}

export async function updateMistriJobProgress(
  auth: AuthContext,
  bookingId: string,
  input: UpdateMistriJobProgressInput,
  locale: Locale,
): Promise<ServiceBookingDto> {
  const provider = await prisma.serviceProvider.findUnique({
    where: { userId: auth.authUserId },
  });
  if (!provider) throw new AppError(403, "FORBIDDEN", "Mistri profile not found.");

  const booking = await prisma.serviceBooking.findUnique({
    where: { id: bookingId },
    include: { category: true },
  });
  if (!booking) throw new AppError(404, "NOT_FOUND", "Booking not found.");
  if (booking.assignedProviderId !== provider.id && !auth.isAdmin) {
    throw new AppError(403, "FORBIDDEN", "This job is not assigned to you.");
  }

  const now = new Date();
  const isCompletingNow = input.status === "COMPLETED" && booking.status !== "COMPLETED";
  const hasCoords =
    typeof input.latitude === "number" &&
    Number.isFinite(input.latitude) &&
    typeof input.longitude === "number" &&
    Number.isFinite(input.longitude);

  let computedEta = input.etaMinutes ?? booking.providerEtaMinutes;
  if (
    hasCoords &&
    booking.latitude !== null &&
    booking.longitude !== null &&
    input.etaMinutes === undefined
  ) {
    const km = calculateDistanceKm(
      input.latitude!,
      input.longitude!,
      booking.latitude,
      booking.longitude,
    );
    // Kathmandu average city speed ~18 km/h -> ~3.3 min/km, min 2 min
    computedEta = Math.max(2, Math.round(km * 3.3));
  }

  const updated = await prisma.$transaction(async (tx) => {
    const row = await tx.serviceBooking.update({
      where: { id: booking.id },
      data: {
        status: input.status,
        ...(input.status === "EN_ROUTE" && !booking.enRouteAt ? { enRouteAt: now } : {}),
        ...(input.status === "ARRIVED" ? { arrivedAt: now, providerEtaMinutes: 0 } : {}),
        ...(input.status === "IN_PROGRESS" ? { startedAt: now } : {}),
        ...(isCompletingNow ? { completedAt: now } : {}),
        ...(input.finalQuoteNpr !== undefined ? { finalQuoteNpr: input.finalQuoteNpr } : {}),
        ...(hasCoords
          ? {
              providerLiveLat: input.latitude!,
              providerLiveLng: input.longitude!,
              providerLiveUpdatedAt: now,
              providerEtaMinutes: computedEta,
            }
          : input.etaMinutes !== undefined
            ? { providerEtaMinutes: input.etaMinutes }
            : {}),
      },
      include: BOOKING_INCLUDE,
    });

    if (hasCoords) {
      await tx.serviceProvider.update({
        where: { id: provider.id },
        data: {
          currentLat: input.latitude!,
          currentLng: input.longitude!,
          locationUpdatedAt: now,
        },
      });
    }

    if (isCompletingNow) {
      await tx.serviceProvider.update({
        where: { id: provider.id },
        data: { completedJobsCount: { increment: 1 } },
      });
    }

    return row;
  });

  if (booking.status !== input.status) {
    const labelMap: Record<string, { en: string; ne: string }> = {
      EN_ROUTE: {
        en: `${provider.fullName} is on the way to your home!`,
        ne: `${provider.fullName} तपाईंको घरतिर हिँडिसक्नुभयो!`,
      },
      ARRIVED: {
        en: `${provider.fullName} has arrived at your location.`,
        ne: `${provider.fullName} तपाईंको घरमा आइपुग्नुभयो।`,
      },
      IN_PROGRESS: {
        en: `${provider.fullName} has started the repair work.`,
        ne: `${provider.fullName} ले मर्मत कार्य सुरु गर्नुभयो।`,
      },
      COMPLETED: {
        en: `Repair completed! Tap to rate ${provider.fullName}.`,
        ne: `मर्मत कार्य सकियो! कृपया ${provider.fullName} लाई स्टार दिनुहोस्।`,
      },
    };
    const msg = labelMap[input.status];
    if (msg) {
      void sendExpoPushToUsers([updated.customerUserId], {
        titleEn: `Mistri Sewa (${updated.bookingCode})`,
        titleNe: `मिस्त्री सेवा (${updated.bookingCode})`,
        bodyEn: msg.en,
        bodyNe: msg.ne,
        data: { type: "maintenance_booking", bookingId: updated.id, status: updated.status },
      });
    }
  }

  return serializeBooking(updated, locale, true);
}

// ============================================================================
// ADMIN / KALANKI OFFICE DISPATCH OPERATIONS
// ============================================================================

export async function listAdminBookings(
  auth: AuthContext,
  params: { status?: BookingStatus; categoryId?: number; page?: number; limit?: number },
  locale: Locale,
) {
  assertCapability(auth, "admin", "field_agent");
  const page = params.page ?? 1;
  const limit = params.limit ?? 30;
  const skip = (page - 1) * limit;

  const where = {
    ...(params.status ? { status: params.status } : {}),
    ...(params.categoryId ? { categoryId: params.categoryId } : {}),
  };

  const [rows, total] = await Promise.all([
    prisma.serviceBooking.findMany({
      where,
      include: BOOKING_INCLUDE,
      orderBy: { createdAt: "desc" },
      skip,
      take: limit,
    }),
    prisma.serviceBooking.count({ where }),
  ]);

  return {
    items: rows.map((row) => serializeBooking(row, locale, true)),
    total,
    page,
    limit,
    hasMore: skip + rows.length < total,
  };
}

export async function getAdminLiveMaintenanceBoard(
  auth: AuthContext,
  locale: Locale,
): Promise<AdminLiveBoardDto> {
  assertCapability(auth, "admin", "field_agent");

  const [bookingRows, providerRows] = await Promise.all([
    prisma.serviceBooking.findMany({
      include: BOOKING_INCLUDE,
      orderBy: { createdAt: "desc" },
      take: 80,
    }),
    prisma.serviceProvider.findMany({
      include: { categories: { select: { categoryId: true } } },
      orderBy: [{ approvalStatus: "asc" }, { isOnline: "desc" }, { createdAt: "desc" }],
    }),
  ]);

  for (const row of bookingRows) {
    const alertedAt = await triggerKalankiFallbackIfNeeded(row);
    if (alertedAt) row.kalankiFallbackAlertedAt = alertedAt;
  }

  const bookings = bookingRows.map((row) => serializeBooking(row, locale, true));
  const providers = providerRows.map((row) => serializeProvider(row, locale));
  const pendingProviders = providers.filter((p) => p.approvalStatus === "PENDING");
  const onlineProvidersCount = providers.filter(
    (p) => p.approvalStatus === "APPROVED" && p.isOnline && p.isActive,
  ).length;
  const openBookingsCount = bookings.filter((b) =>
    ["REQUESTED", "SEARCHING", "OFFERS_RECEIVED", "CONFIRMED", "ASSIGNED", "EN_ROUTE", "ARRIVED", "IN_PROGRESS"].includes(
      b.status,
    ),
  ).length;
  const fallbackAlertCount = bookings.filter(
    (b) => b.status === "SEARCHING" && Boolean(b.kalankiFallbackAlertedAt),
  ).length;

  return {
    bookings,
    providers,
    pendingProviders,
    onlineProvidersCount,
    openBookingsCount,
    fallbackAlertCount,
  };
}

export async function assignBookingProvider(
  auth: AuthContext,
  bookingId: string,
  providerId: string,
  adminNotes: string | undefined,
  locale: Locale,
): Promise<ServiceBookingDto> {
  assertCapability(auth, "admin", "field_agent");

  const [booking, provider] = await Promise.all([
    prisma.serviceBooking.findUnique({ where: { id: bookingId } }),
    prisma.serviceProvider.findUnique({ where: { id: providerId } }),
  ]);
  if (!booking) throw new AppError(404, "NOT_FOUND", "Booking not found.");
  if (!provider || !provider.isActive) {
    throw new AppError(404, "NOT_FOUND", "Selected technician is not active.");
  }

  const now = new Date();
  const updated = await prisma.serviceBooking.update({
    where: { id: bookingId },
    data: {
      assignedProviderId: provider.id,
      assignedByAdminId: auth.authUserId,
      assignedAt: now,
      acceptedAt: now,
      status: ["REQUESTED", "SEARCHING", "OFFERS_RECEIVED", "CONFIRMED"].includes(booking.status)
        ? "ASSIGNED"
        : booking.status,
      ...(adminNotes !== undefined ? { adminNotes } : {}),
    },
    include: BOOKING_INCLUDE,
  });

  await prisma.auditLog.create({
    data: {
      actorUserId: auth.authUserId,
      action: "MAINTENANCE_PROVIDER_ASSIGNED",
      entityType: "service_booking",
      entityId: updated.id,
      metadata: { providerId: provider.id, providerName: provider.fullName },
    },
  });

  void sendExpoPushToUsers([updated.customerUserId], {
    titleEn: `Mistri Assigned (${updated.bookingCode})`,
    titleNe: `मिस्त्री खटाइयो (${updated.bookingCode})`,
    bodyEn: `${provider.fullName} (${provider.phone}) has been assigned to your repair booking.`,
    bodyNe: `तपाईंको मर्मतका लागि ${provider.fullName} (${provider.phone}) खटाइएको छ।`,
    data: { type: "maintenance_booking", bookingId: updated.id },
  });

  if (provider.userId) {
    void sendExpoPushToUsers([provider.userId], {
      titleEn: `New Assigned Job (${updated.bookingCode})`,
      titleNe: `कलंकी अफिसबाट नयाँ काम (${updated.bookingCode})`,
      bodyEn: `Customer ${updated.contactName} at ${updated.addressEn}. Open Mistri Sewa to navigate!`,
      bodyNe: `${updated.addressEn} मा ${updated.contactName} को मर्मत काम खटाइएको छ।`,
      data: { type: "mistri_job_confirmed", bookingId: updated.id },
    });
  }

  return serializeBooking(updated, locale, true);
}

export async function updateAdminBookingStatus(
  auth: AuthContext,
  bookingId: string,
  payload: { status: BookingStatus; finalQuoteNpr?: number | null; adminNotes?: string },
  locale: Locale,
): Promise<ServiceBookingDto> {
  assertCapability(auth, "admin", "field_agent", "technician");

  const existing = await prisma.serviceBooking.findUnique({ where: { id: bookingId } });
  if (!existing) throw new AppError(404, "NOT_FOUND", "Booking not found.");

  const isCompletingNow = payload.status === "COMPLETED" && existing.status !== "COMPLETED";

  const updated = await prisma.$transaction(async (tx) => {
    const row = await tx.serviceBooking.update({
      where: { id: bookingId },
      data: {
        status: payload.status,
        ...(payload.finalQuoteNpr !== undefined ? { finalQuoteNpr: payload.finalQuoteNpr } : {}),
        ...(payload.adminNotes !== undefined ? { adminNotes: payload.adminNotes } : {}),
        ...(isCompletingNow ? { completedAt: new Date() } : {}),
      },
      include: BOOKING_INCLUDE,
    });

    if (isCompletingNow && row.assignedProviderId) {
      await tx.serviceProvider.update({
        where: { id: row.assignedProviderId },
        data: { completedJobsCount: { increment: 1 } },
      });
    }

    return row;
  });

  void sendExpoPushToUsers([updated.customerUserId], {
    titleEn: `Booking ${updated.bookingCode} Updated`,
    titleNe: `बुकिङ ${updated.bookingCode} अद्यावधिक`,
    bodyEn: `Your repair booking status is now ${updated.status}.`,
    bodyNe: `तपाईंको मर्मत बुकिङको अवस्था अहिले ${updated.status} भएको छ।`,
    data: { type: "maintenance_booking", bookingId: updated.id, status: updated.status },
  });

  return serializeBooking(updated, locale, true);
}

export async function listServiceProviders(
  auth: AuthContext,
  locale: Locale,
): Promise<ServiceProviderDto[]> {
  assertCapability(auth, "admin", "field_agent");
  const rows = await prisma.serviceProvider.findMany({
    include: { categories: { select: { categoryId: true } } },
    orderBy: [{ approvalStatus: "asc" }, { isOnline: "desc" }, { avgRating: "desc" }, { fullName: "asc" }],
  });

  return rows.map((row) => serializeProvider(row, locale));
}

export async function createServiceProvider(
  auth: AuthContext,
  input: CreateProviderInput,
  locale: Locale,
): Promise<ServiceProviderDto> {
  assertCapability(auth, "admin");

  const created = await prisma.serviceProvider.create({
    data: {
      fullName: input.fullName,
      phone: input.phone,
      email: input.email || null,
      baseLocationId: input.baseLocationId ?? null,
      city: input.city || "Kathmandu",
      serviceArea: input.serviceArea || "Kalanki, Kathmandu",
      currentLat: input.latitude ?? 27.6933,
      currentLng: input.longitude ?? 85.2816,
      locationUpdatedAt: new Date(),
      bioEn: input.bioEn || null,
      bioNe: input.bioNe || null,
      experienceYears: input.experienceYears,
      isVerified: true,
      isActive: true,
      isOnline: true,
      approvalStatus: "APPROVED",
      categories: {
        create: input.categoryIds.map((categoryId) => ({ categoryId })),
      },
    },
    include: { categories: { select: { categoryId: true } } },
  });

  return serializeProvider(created, locale);
}

export async function approveServiceProvider(
  auth: AuthContext,
  providerId: string,
  input: AdminApproveProviderInput,
  locale: Locale,
): Promise<ServiceProviderDto> {
  assertCapability(auth, "admin", "field_agent");

  const existing = await prisma.serviceProvider.findUnique({ where: { id: providerId } });
  if (!existing) throw new AppError(404, "NOT_FOUND", "Mistri provider not found.");

  const updated = await prisma.serviceProvider.update({
    where: { id: providerId },
    data: {
      approvalStatus: input.approvalStatus,
      isVerified: input.isVerified ?? input.approvalStatus === "APPROVED",
      isActive: input.isActive ?? input.approvalStatus !== "SUSPENDED",
      ...(input.approvalStatus !== "APPROVED" ? { isOnline: false } : {}),
    },
    include: { categories: { select: { categoryId: true } } },
  });

  if (existing.userId && input.approvalStatus === "APPROVED") {
    void sendExpoPushToUsers([existing.userId], {
      titleEn: "Mistri Sewa Account Approved!",
      titleNe: "तपाईंको मिस्त्री खाता स्वीकृत भयो!",
      bodyEn: "Open Mistri Sewa and tap Go Online to start receiving nearby repair requests.",
      bodyNe: "अब मिस्त्री सेवा खोलेर 'अनलाइन जानुहोस्' ट्याप गरी नजिकका काम लिन सुरु गर्नुहोस्!",
      data: { type: "mistri_approved", providerId: updated.id },
    });
  }

  return serializeProvider(updated, locale);
}
