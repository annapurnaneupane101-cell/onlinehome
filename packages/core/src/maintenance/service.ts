import crypto from "node:crypto";
import { prisma } from "@onlinehome/db";
import { pickLocalized } from "@onlinehome/i18n";
import type {
  BookingStatus,
  CreateProviderInput,
  CreateServiceBookingInput,
  CreateServiceReviewInput,
  Locale,
  PaymentPreference,
  PreferredSlot,
  ServiceBookingDto,
  ServiceCategoryDto,
  ServiceProviderDto,
} from "@onlinehome/schemas";
import { AppError } from "../errors";
import { assertCapability, type AuthContext } from "../auth/identity";
import { sendExpoPushToUsers } from "../devices/service";

function generateBookingCode(): string {
  const year = new Date().getFullYear();
  const suffix = crypto.randomBytes(2).toString("hex").toUpperCase();
  return `OHM-${year}-${suffix}`;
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

function serializeBooking(
  row: {
    id: string;
    bookingCode: string;
    categoryId: number;
    addressEn: string;
    addressNe: string | null;
    landmark: string | null;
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
    } | null;
    review?: {
      id: string;
      rating: number;
      commentEn: string | null;
      commentNe: string | null;
      createdAt: Date;
    } | null;
  },
  locale: Locale,
): ServiceBookingDto {
  const photos = Array.isArray(row.issuePhotos)
    ? row.issuePhotos.filter((p): p is string => typeof p === "string")
    : [];

  return {
    id: row.id,
    bookingCode: row.bookingCode,
    categoryId: row.categoryId,
    categoryName: pickLocalized(row.category.nameEn, row.category.nameNe, locale),
    categorySlug: row.category.slug,
    locationName: row.location
      ? pickLocalized(row.location.nameEn, row.location.nameNe, locale)
      : null,
    address: pickLocalized(row.addressEn, row.addressNe, locale),
    addressEn: row.addressEn,
    addressNe: row.addressNe,
    landmark: row.landmark,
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
    assignedProvider: row.assignedProvider
      ? {
          id: row.assignedProvider.id,
          fullName: row.assignedProvider.fullName,
          phone: row.assignedProvider.phone,
          avgRating: Number(row.assignedProvider.avgRating),
          experienceYears: row.assignedProvider.experienceYears,
        }
      : null,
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

  const created = await prisma.serviceBooking.create({
    data: {
      bookingCode: generateBookingCode(),
      customerUserId: auth.authUserId,
      categoryId: category.id,
      locationId: input.locationId ?? null,
      addressEn: input.addressEn,
      addressNe: input.addressNe || null,
      landmark: input.landmark || null,
      latitude: input.latitude ?? null,
      longitude: input.longitude ?? null,
      contactName: input.contactName,
      contactPhone: input.contactPhone,
      issueTitleEn: input.issueTitleEn,
      issueTitleNe: input.issueTitleNe || null,
      issueDescriptionEn: input.issueDescriptionEn,
      issueDescriptionNe: input.issueDescriptionNe || null,
      issuePhotos: input.issuePhotos,
      preferredDate: new Date(`${input.preferredDate}T00:00:00.000Z`),
      preferredSlot: input.preferredSlot,
      status: input.paymentPreference === "PAY_ON_VISIT" ? "CONFIRMED" : "REQUESTED",
      inspectionFeeNpr: category.inspectionFeeNpr || 500,
      paymentPreference: input.paymentPreference,
      inspectionFeePaid: false,
    },
    include: {
      category: true,
      location: true,
      assignedProvider: true,
      review: true,
    },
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
        paymentPreference: input.paymentPreference,
      },
    },
  });

  return serializeBooking(created, locale);
}

export async function listMyBookings(
  auth: AuthContext,
  locale: Locale,
): Promise<ServiceBookingDto[]> {
  const rows = await prisma.serviceBooking.findMany({
    where: { customerUserId: auth.authUserId },
    include: {
      category: true,
      location: true,
      assignedProvider: true,
      review: true,
    },
    orderBy: { createdAt: "desc" },
  });

  return rows.map((row) => serializeBooking(row, locale));
}

export async function getBookingById(
  auth: AuthContext,
  bookingId: string,
  locale: Locale,
): Promise<ServiceBookingDto> {
  const row = await prisma.serviceBooking.findUnique({
    where: { id: bookingId },
    include: {
      category: true,
      location: true,
      assignedProvider: true,
      review: true,
    },
  });

  if (!row) {
    throw new AppError(404, "NOT_FOUND", "Maintenance booking not found.");
  }
  if (row.customerUserId !== auth.authUserId && !auth.isAdmin && !auth.isFieldAgent) {
    throw new AppError(403, "FORBIDDEN", "You cannot access another customer's booking.");
  }

  return serializeBooking(row, locale);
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
    throw new AppError(400, "BAD_REQUEST", `Booking in status ${existing.status} cannot be cancelled.`);
  }

  const updated = await prisma.serviceBooking.update({
    where: { id: bookingId },
    data: {
      status: "CANCELLED",
      cancellationReason: reason || "Cancelled by customer",
    },
    include: { category: true, location: true, assignedProvider: true, review: true },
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
    throw new AppError(403, "FORBIDDEN", "Only the customer who booked this service can leave a review.");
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
// ADMIN / OFFICE DISPATCH OPERATIONS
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
      include: { category: true, location: true, assignedProvider: true, review: true },
      orderBy: { createdAt: "desc" },
      skip,
      take: limit,
    }),
    prisma.serviceBooking.count({ where }),
  ]);

  return {
    items: rows.map((row) => serializeBooking(row, locale)),
    total,
    page,
    limit,
    hasMore: skip + rows.length < total,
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

  const updated = await prisma.serviceBooking.update({
    where: { id: bookingId },
    data: {
      assignedProviderId: provider.id,
      assignedByAdminId: auth.authUserId,
      assignedAt: new Date(),
      status: ["REQUESTED", "CONFIRMED"].includes(booking.status) ? "ASSIGNED" : booking.status,
      ...(adminNotes !== undefined ? { adminNotes } : {}),
    },
    include: { category: true, location: true, assignedProvider: true, review: true },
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
    titleEn: `Technician Assigned (${updated.bookingCode})`,
    titleNe: `प्राविधिक खटाइयो (${updated.bookingCode})`,
    bodyEn: `${provider.fullName} (${provider.phone}) has been assigned to your maintenance booking.`,
    bodyNe: `तपाईंको मर्मत बुकिङका लागि ${provider.fullName} (${provider.phone}) खटाइएको छ।`,
    appId: "onlinehome_mobile",
    data: { type: "maintenance_booking", bookingId: updated.id },
  });

  return serializeBooking(updated, locale);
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
      include: { category: true, location: true, assignedProvider: true, review: true },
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
    bodyEn: `Your home maintenance booking status is now ${updated.status}.`,
    bodyNe: `तपाईंको घर मर्मत बुकिङको अवस्था अहिले ${updated.status} भएको छ।`,
    appId: "onlinehome_mobile",
    data: { type: "maintenance_booking", bookingId: updated.id, status: updated.status },
  });

  return serializeBooking(updated, locale);
}

export async function listServiceProviders(
  auth: AuthContext,
  locale: Locale,
): Promise<ServiceProviderDto[]> {
  assertCapability(auth, "admin", "field_agent");
  const rows = await prisma.serviceProvider.findMany({
    include: { categories: { select: { categoryId: true } } },
    orderBy: [{ isActive: "desc" }, { avgRating: "desc" }, { fullName: "asc" }],
  });

  return rows.map((row) => ({
    id: row.id,
    fullName: row.fullName,
    phone: row.phone,
    avatarUrl: row.avatarUrl,
    bio: pickLocalized(row.bioEn, row.bioNe, locale) || null,
    experienceYears: row.experienceYears,
    isVerified: row.isVerified,
    isActive: row.isActive,
    avgRating: Number(row.avgRating),
    completedJobsCount: row.completedJobsCount,
    categoryIds: row.categories.map((c) => c.categoryId),
  }));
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
      bioEn: input.bioEn || null,
      bioNe: input.bioNe || null,
      experienceYears: input.experienceYears,
      isVerified: true,
      isActive: true,
      categories: {
        create: input.categoryIds.map((categoryId) => ({ categoryId })),
      },
    },
    include: { categories: { select: { categoryId: true } } },
  });

  return {
    id: created.id,
    fullName: created.fullName,
    phone: created.phone,
    avatarUrl: created.avatarUrl,
    bio: pickLocalized(created.bioEn, created.bioNe, locale) || null,
    experienceYears: created.experienceYears,
    isVerified: created.isVerified,
    isActive: created.isActive,
    avgRating: Number(created.avgRating),
    completedJobsCount: created.completedJobsCount,
    categoryIds: created.categories.map((c) => c.categoryId),
  };
}
