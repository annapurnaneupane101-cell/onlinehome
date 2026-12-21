import crypto from "node:crypto";
import { prisma } from "@onlinehome/db";
import { pickLocalized } from "@onlinehome/i18n";
import {
  buildAutoPropertyCopy,
  extractYouTubeVideos,
  MAX_PROPERTY_PHOTOS,
  type ClaimGuestPropertyInput,
  type CreatePropertyRequestInput,
  type Locale,
  type ParsedCreatePropertyInput,
  type PropertyDto,
  type PropertyQueryInput,
  type PropertyRequestDto,
} from "@onlinehome/schemas";
import { AppError } from "../errors";
import { enableSelfServiceCapability, type AuthContext } from "../auth/identity";
import {
  canViewExactLocation,
  getPrivateExactLocationMap,
  upsertPrivateExactLocation,
  type ExactLocationRecord,
} from "../locations/privacy";

function parseCoordinates(raw: unknown): { lat: number; lng: number } | null {
  if (!raw) return null;
  let candidate: unknown = raw;
  if (typeof candidate === "string") {
    try {
      candidate = JSON.parse(candidate);
    } catch {
      return null;
    }
  }
  if (!candidate || typeof candidate !== "object") return null;
  const obj = candidate as Record<string, unknown>;
  const lat = Number(obj.lat ?? obj.latitude);
  const lng = Number(obj.lng ?? obj.longitude);
  if (Number.isFinite(lat) && Number.isFinite(lng)) {
    return { lat, lng };
  }
  return null;
}

function canViewGharbetiPrivateContact(viewer: AuthContext | null): boolean {
  return Boolean(viewer && (viewer.isAdmin || viewer.isFieldAgent));
}

function serializeListing(
  row: {
    id: bigint;
    post_title: string | null;
    post_title_ne: string | null;
    description: string | null;
    description_ne: string | null;
    address: string | null;
    full_address: string | null;
    address_ne: string | null;
    action: string | null;
    propertyType: string | null;
    roomType: string | null;
    unit_count?: number | null;
    facilities?: string[] | null;
    is_approx_location?: boolean | null;
    price: number | null;
    rooms: unknown;
    bathrooms: string | null;
    parking: string | null;
    area: string | null;
    petsAllowed: string | null;
    waterType: string[];
    coordinates: unknown;
    isFeatured: boolean | null;
    sold: boolean | null;
    khali_hune_date: Date | null;
    views: bigint | null;
    created_at: Date;
    gharbeti_name: string | null;
    gharbeti_number: string | null;
    real_address_: string | null;
    createdBy?: string | null;
    owner_user_id?: string | null;
    listingImages?: Array<{ url: string | null }>;
    listingVideos?: Array<{ url: string | null }>;
  },
  locale: Locale,
  viewer: AuthContext | null,
  exactRecord?: ExactLocationRecord | null,
): PropertyDto {
  const showPrivateContact = canViewGharbetiPrivateContact(viewer);
  const showExactLocation = canViewExactLocation(viewer, {
    ownerUserId: row.owner_user_id ?? null,
    ownerEmail: row.createdBy ?? null,
  });
  const titleEn = row.post_title || `${row.propertyType || "Property"} in ${row.address || "Kathmandu"}`;
  const descEn = row.description || "";
  const addressEn = row.address || row.full_address || "Kathmandu, Nepal";
  const cleanAction = (row.action || "Rent").replace(/^'|'::.*$/g, "");
  const publicCoords = parseCoordinates(row.coordinates);
  const effectiveCoords =
    showExactLocation && exactRecord
      ? { lat: exactRecord.lat, lng: exactRecord.lng }
      : publicCoords;

  return {
    id: row.id.toString(),
    title: pickLocalized(titleEn, row.post_title_ne, locale),
    titleEn,
    titleNe: row.post_title_ne ?? null,
    description: pickLocalized(descEn, row.description_ne, locale),
    descriptionEn: descEn,
    descriptionNe: row.description_ne ?? null,
    address: pickLocalized(addressEn, row.address_ne, locale),
    addressEn,
    addressNe: row.address_ne ?? null,
    action: cleanAction,
    propertyType: row.propertyType || "House",
    roomType: row.roomType ?? null,
    unitCount: row.unit_count ?? 1,
    facilities: Array.isArray(row.facilities) ? row.facilities : [],
    isApproxLocation: showExactLocation && Boolean(exactRecord) ? false : true,
    isExactLocationUnlocked: showExactLocation && Boolean(exactRecord || row.real_address_),
    price: row.price ?? null,
    rooms: row.rooms !== null && row.rooms !== undefined ? Number(row.rooms) : null,
    bathrooms: row.bathrooms ?? null,
    parking: row.parking ?? null,
    area: row.area ?? null,
    petsAllowed: row.petsAllowed ?? null,
    waterTypes: Array.isArray(row.waterType) ? row.waterType.map(String) : [],
    coordinates: effectiveCoords,
    images: (row.listingImages || []).map((i) => i.url).filter((u): u is string => Boolean(u)),
    videos: extractYouTubeVideos(
      (row.listingVideos || []).map((v) => v.url),
      descEn,
      row.description_ne,
    ).map((v) => v.watchUrl),
    isFeatured: Boolean(row.isFeatured),
    sold: Boolean(row.sold),
    khaliHuneDate: row.khali_hune_date ? row.khali_hune_date.toISOString().slice(0, 10) : null,
    views: row.views ? Number(row.views) : 0,
    createdAt: row.created_at.toISOString(),
    gharbetiName: showPrivateContact ? row.gharbeti_name ?? null : null,
    gharbetiNumber: showPrivateContact ? row.gharbeti_number ?? null : null,
    realAddress: showExactLocation
      ? exactRecord?.exactAddress ?? row.real_address_ ?? null
      : null,
  };
}

export async function listProperties(
  query: PropertyQueryInput,
  viewer: AuthContext | null,
  locale: Locale,
) {
  const page = query.page ?? 1;
  const limit = query.limit ?? 20;
  const skip = (page - 1) * limit;

  const andConditions: Record<string, unknown>[] = [
    { OR: [{ sold: false }, { sold: null }] },
    {
      listingImages: {
        some: {
          AND: [{ url: { not: null } }, { url: { not: "" } }],
        },
      },
    },
  ];

  const where: Record<string, unknown> = {
    active: true,
    AND: andConditions,
  };

  if (query.action && query.action !== "all") {
    where.action = { contains: query.action, mode: "insensitive" };
  }
  if (query.propertyType) {
    where.propertyType = { contains: query.propertyType, mode: "insensitive" };
  }
  if (query.locationId) {
    where.location_id = query.locationId;
  }
  if (query.featured === "true") {
    where.isFeatured = true;
  }
  if (query.minPrice !== undefined || query.maxPrice !== undefined) {
    where.price = {
      ...(query.minPrice !== undefined ? { gte: query.minPrice } : {}),
      ...(query.maxPrice !== undefined ? { lte: query.maxPrice } : {}),
    };
  }
  if (query.minRooms !== undefined) {
    where.rooms = { gte: query.minRooms };
  }

  const searchTerms: Record<string, unknown>[] = [];
  if (query.location) {
    searchTerms.push(
      { address: { contains: query.location, mode: "insensitive" } },
      { full_address: { contains: query.location, mode: "insensitive" } },
      { address_ne: { contains: query.location, mode: "insensitive" } },
    );
  }
  if (query.search) {
    searchTerms.push(
      { post_title: { contains: query.search, mode: "insensitive" } },
      { post_title_ne: { contains: query.search, mode: "insensitive" } },
      { description: { contains: query.search, mode: "insensitive" } },
      { address: { contains: query.search, mode: "insensitive" } },
    );
  }
  if (searchTerms.length > 0) {
    andConditions.push({ OR: searchTerms });
  }

  const [rows, total] = await Promise.all([
    prisma.listing.findMany({
      where,
      include: {
        listingImages: { select: { url: true }, orderBy: { id: "asc" } },
        listingVideos: { select: { url: true }, orderBy: { id: "asc" } },
      },
      orderBy: [{ isFeatured: "desc" }, { created_at: "desc" }],
      skip,
      take: limit,
    }),
    prisma.listing.count({ where }),
  ]);

  const exactMap = viewer
    ? await getPrivateExactLocationMap(
        "listing",
        rows.map((r) => r.id.toString()),
      )
    : new Map<string, ExactLocationRecord>();

  return {
    items: rows.map((row) =>
      serializeListing(row, locale, viewer, exactMap.get(row.id.toString()) ?? null),
    ),
    total,
    page,
    limit,
    hasMore: skip + rows.length < total,
  };
}

export async function getPropertyById(
  rawId: string,
  viewer: AuthContext | null,
  locale: Locale,
): Promise<PropertyDto> {
  let id: bigint;
  try {
    id = BigInt(rawId);
  } catch {
    throw new AppError(400, "BAD_REQUEST", "Invalid property ID.");
  }

  const row = await prisma.listing.findUnique({
    where: { id },
    include: {
      listingImages: { select: { url: true }, orderBy: { id: "asc" } },
      listingVideos: { select: { url: true }, orderBy: { id: "asc" } },
    },
  });

  if (!row) {
    throw new AppError(404, "NOT_FOUND", "Property listing not found.");
  }

  // Non-blocking view count bump
  prisma.listing
    .update({ where: { id }, data: { views: (row.views ?? BigInt(0)) + BigInt(1) } })
    .catch(() => null);

  const exactMap = viewer
    ? await getPrivateExactLocationMap("listing", [row.id.toString()])
    : new Map<string, ExactLocationRecord>();

  return serializeListing(row, locale, viewer, exactMap.get(row.id.toString()) ?? null);
}

export async function createPendingProperty(
  auth: AuthContext | null,
  input: ParsedCreatePropertyInput,
) {
  if (auth) {
    await enableSelfServiceCapability(auth, "gharbeti");
    // Save phone on profile if missing so future listings pre-fill automatically
    if (!auth.phone && input.phone) {
      await prisma.profiles
        .update({
          where: { user_id: auth.authUserId },
          data: { phone: input.phone },
        })
        .catch(() => null);
    }
  }

  const auto = buildAutoPropertyCopy({
    action: input.action,
    propertyType: input.propertyType,
    unitCount: input.unitCount,
    address: input.address,
    addressNe: input.addressNe,
    price: input.price,
    facilities: input.facilities,
  });

  const postTitle = input.postTitle?.trim() || auto.postTitle;
  const postTitleNe = input.postTitleNe?.trim() || auto.postTitleNe;
  const cleanVideoUrl = input.videoUrl?.trim() || "";
  const baseDesc = input.description?.trim() || auto.description;
  const baseDescNe = input.descriptionNe?.trim() || auto.descriptionNe;
  const description =
    cleanVideoUrl && !baseDesc.includes(cleanVideoUrl)
      ? `${baseDesc}\n\nYouTube Video: ${cleanVideoUrl}`
      : baseDesc;
  const descriptionNe =
    cleanVideoUrl && !baseDescNe.includes(cleanVideoUrl)
      ? `${baseDescNe}\n\nयुट्युब भिडियो: ${cleanVideoUrl}`
      : baseDescNe;
  const address = input.address?.trim() || "Kathmandu Valley (Approximate)";
  const addressNe = input.addressNe?.trim() || input.address?.trim() || "काठमाडौं उपत्यका (अनुमानित)";
  const trimmedImages = (input.imageUrls || []).slice(0, MAX_PROPERTY_PHOTOS);
  const sanitizedPhone = input.phone.replace(/[^\d+]/g, "");
  const claimToken = auth ? null : crypto.randomBytes(24).toString("hex");

  const created = await prisma.pending_listings.create({
    data: {
      address,
      address_ne: addressNe,
      location_id: input.locationId ?? null,
      coordinates: input.coordinates ? input.coordinates : undefined,
      action: input.action,
      propertytype: input.propertyType,
      unit_count: input.unitCount ?? 1,
      facilities: input.facilities ?? [],
      is_approx_location: input.isApproxLocation ?? true,
      rooms: input.rooms ?? auto.rooms,
      bathrooms: input.bathrooms ?? auto.bathrooms,
      parking: input.parking ?? auto.parking,
      area: input.area?.trim() || auto.area,
      price: input.price,
      post_title: postTitle,
      post_title_ne: postTitleNe,
      description,
      description_ne: descriptionNe,
      phone: input.phone,
      createdby: auth ? auth.email : `guest:${sanitizedPhone || "owner"}`,
      fullname: auth ? auth.fullName : "Guest Owner",
      profileimage: auth ? auth.avatarUrl : null,
      owner_user_id: auth ? auth.authUserId : null,
      guest_claim_token: claimToken,
      status: "pending",
      active: true,
      khali_hune_date: input.khaliHuneDate ? new Date(input.khaliHuneDate) : null,
      pendinglistingimages:
        trimmedImages.length > 0
          ? {
              create: trimmedImages.map((url) => ({ url })),
            }
          : undefined,
    },
    include: { pendinglistingimages: true },
  });

  if (input.coordinates) {
    const { publicCoords } = await upsertPrivateExactLocation(
      "pending_listing",
      created.id.toString(),
      input.coordinates.lat,
      input.coordinates.lng,
      address,
    );
    await prisma.pending_listings
      .update({
        where: { id: created.id },
        data: { coordinates: publicCoords, is_approx_location: true },
      })
      .catch(() => null);
  }

  return {
    id: created.id.toString(),
    status: created.status || "pending",
    postTitle: created.post_title,
    postTitleNe: created.post_title_ne,
    address: created.address,
    price: Number(created.price),
    unitCount: created.unit_count,
    facilities: created.facilities,
    images: created.pendinglistingimages.map((i) => i.url),
    isGuest: !auth,
    claimToken,
    createdAt: created.created_at?.toISOString() ?? new Date().toISOString(),
  };
}

export async function claimGuestPendingProperty(
  auth: AuthContext,
  input: ClaimGuestPropertyInput,
) {
  let id: bigint;
  try {
    id = BigInt(input.pendingListingId);
  } catch {
    throw new AppError(400, "BAD_REQUEST", "Invalid pending listing ID.");
  }

  const row = await prisma.pending_listings.findUnique({ where: { id } });
  if (!row) {
    throw new AppError(404, "NOT_FOUND", "Listing not found.");
  }

  if (row.owner_user_id && row.owner_user_id === auth.authUserId) {
    return { id: row.id.toString(), claimed: true };
  }

  if (!row.guest_claim_token || row.guest_claim_token !== input.claimToken) {
    throw new AppError(403, "FORBIDDEN", "Invalid or already used claim token.");
  }

  await enableSelfServiceCapability(auth, "gharbeti");

  await prisma.pending_listings.update({
    where: { id },
    data: {
      createdby: auth.email,
      fullname: auth.fullName || row.fullname,
      profileimage: auth.avatarUrl || row.profileimage,
      owner_user_id: auth.authUserId,
      guest_claim_token: null,
    },
  });

  if (!auth.phone && row.phone) {
    await prisma.profiles
      .update({
        where: { user_id: auth.authUserId },
        data: { phone: row.phone },
      })
      .catch(() => null);
  }

  return { id: row.id.toString(), claimed: true };
}

export async function listMyProperties(auth: AuthContext, locale: Locale) {
  const [approved, pending] = await Promise.all([
    prisma.listing.findMany({
      where: { createdBy: { equals: auth.email, mode: "insensitive" } },
      include: {
        listingImages: { select: { url: true } },
        listingVideos: { select: { url: true } },
      },
      orderBy: { created_at: "desc" },
    }),
    prisma.pending_listings.findMany({
      where: { createdby: { equals: auth.email, mode: "insensitive" } },
      include: { pendinglistingimages: { select: { url: true } } },
      orderBy: { created_at: "desc" },
    }),
  ]);

  return {
    approved: approved.map((row) => serializeListing(row, locale, auth)),
    pending: pending.map((row) => ({
      id: row.id.toString(),
      title: pickLocalized(row.post_title, row.post_title_ne, locale),
      address: pickLocalized(row.address, row.address_ne, locale),
      action: row.action,
      propertyType: row.propertytype,
      price: Number(row.price),
      status: row.status || "pending",
      images: row.pendinglistingimages.map((i) => i.url),
      createdAt: row.created_at?.toISOString() ?? new Date().toISOString(),
    })),
  };
}

export async function createPropertyRequest(
  _auth: AuthContext | null,
  input: CreatePropertyRequestInput,
): Promise<PropertyRequestDto> {
  const row = await prisma.property_requests.create({
    data: {
      full_name: input.fullName,
      email: input.email.toLowerCase(),
      phone: input.phone,
      property_type: input.propertyType,
      location: input.location,
      coordinates: input.coordinates ?? null,
      budget: input.budget,
      financing: input.financing,
      area: input.area ?? null,
      area_unit: input.areaUnit ?? null,
      number_of_rooms: input.numberOfRooms ?? null,
      number_of_people: input.numberOfPeople ?? null,
      additional_requirements: input.additionalRequirements ?? null,
      status: "pending",
      hasPaid: "no",
    },
  });

  return {
    id: row.id,
    fullName: row.full_name,
    email: row.email,
    phone: row.phone,
    propertyType: row.property_type,
    location: row.location,
    budget: row.budget,
    numberOfRooms: row.number_of_rooms,
    numberOfPeople: row.number_of_people,
    additionalRequirements: row.additional_requirements,
    status: row.status || "pending",
    hasPaid: row.hasPaid.toLowerCase() === "yes",
    createdAt: row.created_at?.toISOString() ?? new Date().toISOString(),
  };
}

export async function listMyPropertyRequests(auth: AuthContext): Promise<PropertyRequestDto[]> {
  const rows = await prisma.property_requests.findMany({
    where: { email: { equals: auth.email, mode: "insensitive" } },
    orderBy: { created_at: "desc" },
  });

  return rows.map((row) => ({
    id: row.id,
    fullName: row.full_name,
    email: row.email,
    phone: row.phone,
    propertyType: row.property_type,
    location: row.location,
    budget: row.budget,
    numberOfRooms: row.number_of_rooms,
    numberOfPeople: row.number_of_people,
    additionalRequirements: row.additional_requirements,
    status: row.status || "pending",
    hasPaid: row.hasPaid.toLowerCase() === "yes",
    createdAt: row.created_at?.toISOString() ?? new Date().toISOString(),
  }));
}
