import { z } from "zod";
import { PaginationQuerySchema } from "./common";

export const MAX_PROPERTY_PHOTOS = 5;

export interface ParsedYouTubeVideo {
  id: string;
  url: string;
  embedUrl: string;
  watchUrl: string;
  thumbnailUrl: string;
  isShort: boolean;
}

/**
 * Extracts a YouTube video ID and Short status from any YouTube URL format:
 * - https://www.youtube.com/watch?v=ID
 * - https://m.youtube.com/watch?v=ID
 * - https://youtu.be/ID?si=...
 * - https://youtube.com/shorts/ID?si=...
 * - https://www.youtube.com/embed/ID
 * - https://www.youtube-nocookie.com/embed/ID
 * - https://www.youtube.com/live/ID
 */
export function parseYouTubeUrl(rawUrl?: string | null): ParsedYouTubeVideo | null {
  if (!rawUrl || typeof rawUrl !== "string") return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  const isShort = /youtube\.com\/shorts\//i.test(trimmed);
  const patterns = [
    /(?:(?:www\.|m\.)?youtube(?:-nocookie)?\.com\/(?:embed\/|shorts\/|live\/|v\/)|youtu\.be\/)([\w-]{11})/i,
    /(?:www\.|m\.)?youtube\.com\/watch\?(?:[^#\s]*&)?v=([\w-]{11})/i,
  ];

  for (const pattern of patterns) {
    const match = trimmed.match(pattern);
    if (match?.[1]) {
      const id = match[1];
      return {
        id,
        url: trimmed,
        embedUrl: `https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1`,
        watchUrl: isShort
          ? `https://www.youtube.com/shorts/${id}`
          : `https://www.youtube.com/watch?v=${id}`,
        thumbnailUrl: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
        isShort,
      };
    }
  }
  return null;
}

/**
 * Collects and deduplicates YouTube videos from explicit video rows and optional description text.
 */
export function extractYouTubeVideos(
  explicitUrls: Array<string | { url?: string | null } | null | undefined> = [],
  ...extraTexts: Array<string | null | undefined>
): ParsedYouTubeVideo[] {
  const seen = new Set<string>();
  const results: ParsedYouTubeVideo[] = [];

  const pushCandidate = (candidate?: string | null) => {
    const parsed = parseYouTubeUrl(candidate);
    if (!parsed || seen.has(parsed.id)) return;
    seen.add(parsed.id);
    results.push(parsed);
  };

  for (const item of explicitUrls) {
    if (typeof item === "string") {
      pushCandidate(item);
    } else if (item && typeof item === "object") {
      pushCandidate(item.url);
    }
  }

  const urlRegex = /https?:\/\/[^\s<>"')]+/gi;
  for (const text of extraTexts) {
    if (!text) continue;
    const matches = text.match(urlRegex);
    if (!matches) continue;
    for (const u of matches) {
      pushCandidate(u);
    }
  }

  return results;
}

export interface PropertyTypeCatalogItem {
  slug: string;
  value: string;
  labelEn: string;
  labelNe: string;
  shortHintEn: string;
  shortHintNe: string;
  actionScope: "rent" | "sell" | "both";
  hasUnits: boolean;
}

export const PROPERTY_TYPE_CATALOG: readonly PropertyTypeCatalogItem[] = [
  {
    slug: "room",
    value: "Room",
    labelEn: "Room",
    labelNe: "कोठा",
    shortHintEn: "Single / Multi Room",
    shortHintNe: "सिंगल / बहु कोठा",
    actionScope: "rent",
    hasUnits: true,
  },
  {
    slug: "bk",
    value: "BK",
    labelEn: "BK",
    labelNe: "BK",
    shortHintEn: "Bedroom + Kitchen",
    shortHintNe: "बेडरुम + किचन",
    actionScope: "rent",
    hasUnits: true,
  },
  {
    slug: "bhk",
    value: "BHK",
    labelEn: "BHK",
    labelNe: "BHK",
    shortHintEn: "Bedroom + Hall + Kitchen",
    shortHintNe: "बेडरुम + हल + किचन",
    actionScope: "both",
    hasUnits: true,
  },
  {
    slug: "apartment",
    value: "Apartment",
    labelEn: "Apartment",
    labelNe: "अपार्टमेन्ट",
    shortHintEn: "Residential Apartment",
    shortHintNe: "आवासीय अपार्टमेन्ट",
    actionScope: "both",
    hasUnits: true,
  },
  {
    slug: "house",
    value: "House",
    labelEn: "House",
    labelNe: "घर",
    shortHintEn: "Independent House",
    shortHintNe: "सम्पूणर् घर",
    actionScope: "both",
    hasUnits: true,
  },
  {
    slug: "flat",
    value: "Flat",
    labelEn: "Flat",
    labelNe: "फ्ल्याट",
    shortHintEn: "Full Floor / Flat",
    shortHintNe: "पूरा तल्ला फ्ल्याट",
    actionScope: "both",
    hasUnits: true,
  },
  {
    slug: "hostel",
    value: "Hostel",
    labelEn: "Hostel",
    labelNe: "होस्टेल",
    shortHintEn: "Hostel Room / Bed",
    shortHintNe: "होस्टेल कोठा / बेड",
    actionScope: "rent",
    hasUnits: true,
  },
  {
    slug: "office-space",
    value: "Office Space",
    labelEn: "Office Space",
    labelNe: "अफिस स्पेस",
    shortHintEn: "Commercial / Office",
    shortHintNe: "व्यावसायिक अफिस",
    actionScope: "both",
    hasUnits: true,
  },
  {
    slug: "land",
    value: "Land",
    labelEn: "Land",
    labelNe: "जग्गा",
    shortHintEn: "Plot / Ghaderi",
    shortHintNe: "घडेरी / जग्गा",
    actionScope: "sell",
    hasUnits: false,
  },
  {
    slug: "shutter",
    value: "Shutter",
    labelEn: "Shutter / Shop",
    labelNe: "सटर / पसल",
    shortHintEn: "Shop Shutter",
    shortHintNe: "व्यावसायिक सटर",
    actionScope: "both",
    hasUnits: true,
  },
] as const;

export interface PropertyFacilityCatalogItem {
  slug: string;
  labelEn: string;
  labelNe: string;
}

export const PROPERTY_FACILITY_CATALOG: readonly PropertyFacilityCatalogItem[] = [
  { slug: "wifi", labelEn: "Wifi", labelNe: "वाइफाइ" },
  { slug: "attached-bathroom", labelEn: "Attached Bathroom", labelNe: "अट्याच बाथरुम" },
  { slug: "common-bathroom", labelEn: "Common Bathroom", labelNe: "साझा बाथरुम" },
  { slug: "water-24h", labelEn: "24 Hrs Water", labelNe: "२४ घण्टा पानी" },
  { slug: "bike-parking", labelEn: "Bike Parking", labelNe: "बाइक पार्किङ" },
  { slug: "car-parking", labelEn: "Car Parking", labelNe: "कार पार्किङ" },
  { slug: "bus-stop", labelEn: "Bus Stop", labelNe: "बस स्टप नजिक" },
  { slug: "furnished", labelEn: "Furnished", labelNe: "फर्निस्ड" },
  { slug: "modular-kitchen", labelEn: "Modular Kitchen", labelNe: "मोड्युलर किचन" },
  { slug: "pets-allowed", labelEn: "Pets Allowed", labelNe: "घरपालुवा अनुमति" },
] as const;

/**
 * Formats natural unit phrasing such as "1 Room", "2 Rooms", "1 BK (Bedroom + Kitchen)",
 * "2 BHK (Bedroom + Hall + Kitchen)", "1 Flat", etc.
 */
export function formatPropertyUnitLabel(
  propertyType: string,
  unitCount = 1,
  locale: "en" | "ne" = "en",
): string {
  const count = Math.max(1, Math.min(20, Math.round(Number(unitCount) || 1)));
  const type = propertyType.trim() || "Room";
  const lower = type.toLowerCase();

  if (locale === "ne") {
    const nepaliMap: Record<string, string> = {
      room: "कोठा",
      bk: "BK (बेडरुम + किचन)",
      bhk: "BHK (बेडरुम + हल + किचन)",
      apartment: "अपार्टमेन्ट",
      house: "घर",
      flat: "फ्ल्याट",
      hostel: "होस्टेल",
      "office space": "अफिस स्पेस",
      land: "जग्गा",
      shutter: "सटर / पसल",
    };
    const label = nepaliMap[lower] || type;
    if (lower === "land") return label;
    return `${count} ${label}`;
  }

  if (lower === "room") return count === 1 ? "1 Room" : `${count} Rooms`;
  if (lower === "bk") return `${count} BK (Bedroom + Kitchen)`;
  if (lower === "bhk") return `${count} BHK (Bedroom + Hall + Kitchen)`;
  if (lower === "land") return "Land / Plot";
  if (lower === "office space") return count === 1 ? "Office Space" : `${count} Office Units`;
  return count === 1 ? `1 ${type}` : `${count} ${type}s`;
}

/**
 * Automatically writes a clean bilingual title & description when the owner only provides
 * compulsory fields (mobile number + rent/price) plus optional selections.
 */
export function buildAutoPropertyCopy(input: {
  action: "Rent" | "Sell";
  propertyType: string;
  unitCount?: number | null;
  address?: string | null;
  addressNe?: string | null;
  price: number;
  facilities?: string[] | null;
}): {
  postTitle: string;
  postTitleNe: string;
  description: string;
  descriptionNe: string;
  roomType: string | null;
  rooms: number;
  bathrooms: string | null;
  parking: string | null;
  area: string;
} {
  const count = Math.max(1, Math.min(20, Math.round(Number(input.unitCount) || 1)));
  const unitEn = formatPropertyUnitLabel(input.propertyType, count, "en");
  const unitNe = formatPropertyUnitLabel(input.propertyType, count, "ne");
  const areaEn = input.address?.trim() || "Kathmandu Valley";
  const areaNe = input.addressNe?.trim() || input.address?.trim() || "काठमाडौं उपत्यका";
  const actionEn = input.action === "Sell" ? "for Sale" : "for Rent";
  const actionNe = input.action === "Sell" ? "बिक्रीमा" : "भाडामा";

  const selectedFacs = (input.facilities || [])
    .map((slug) => PROPERTY_FACILITY_CATALOG.find((f) => f.slug === slug))
    .filter((f): f is PropertyFacilityCatalogItem => Boolean(f));

  const facEn = selectedFacs.map((f) => f.labelEn);
  const facNe = selectedFacs.map((f) => f.labelNe);

  const formattedPrice = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(
    Math.round(input.price),
  );

  const postTitle = `${unitEn} ${actionEn} in ${areaEn}`;
  const postTitleNe = `${areaNe}मा ${unitNe} ${actionNe}`;

  const descPartsEn = [
    `${unitEn} available ${actionEn.toLowerCase()} in ${areaEn} at NPR ${formattedPrice}${input.action === "Rent" ? " / month" : ""}.`,
  ];
  if (facEn.length > 0) {
    descPartsEn.push(`Facilities included: ${facEn.join(", ")}.`);
  }
  descPartsEn.push(
    "Approximate area is displayed on purpose for owner privacy. Contact OnlineHome for verified viewing.",
  );

  const descPartsNe = [
    `${areaNe}मा ${unitNe} ${actionNe} — मूल्य रु. ${formattedPrice}${input.action === "Rent" ? " / महिना" : ""}।`,
  ];
  if (facNe.length > 0) {
    descPartsNe.push(`उपलब्ध सुविधाहरू: ${facNe.join(", ")}।`);
  }
  descPartsNe.push(
    "घरधनीको गोपनीयताका लागि अनुमानित स्थान देखाइएको छ। प्रत्यक्ष अवलोकनका लागि अनलाइनहोममा सम्पर्क गर्नुहोस्।",
  );

  const lower = input.propertyType.toLowerCase();
  const roomType =
    lower === "bk"
      ? `${count}BK`
      : lower === "bhk"
        ? `${count}BHK`
        : lower === "room"
          ? count === 1
            ? "Single Room"
            : `${count} Rooms`
          : input.propertyType;

  const hasAttached = selectedFacs.some((f) => f.slug === "attached-bathroom");
  const hasCommon = selectedFacs.some((f) => f.slug === "common-bathroom");
  const bathrooms = hasAttached ? "Attached" : hasCommon ? "Common" : null;

  const hasCar = selectedFacs.some((f) => f.slug === "car-parking");
  const hasBike = selectedFacs.some((f) => f.slug === "bike-parking");
  const parking =
    hasCar && hasBike
      ? "Car & Bike"
      : hasCar
        ? "Car"
        : hasBike
          ? "Bike"
          : null;

  return {
    postTitle,
    postTitleNe,
    description: descPartsEn.join(" "),
    descriptionNe: descPartsNe.join(" "),
    roomType,
    rooms: lower === "land" ? 0 : count,
    bathrooms,
    parking,
    area: lower === "land" ? "To be confirmed" : roomType || "Standard",
  };
}

/**
 * Deterministically offsets coordinates by ~260–340m so public listing maps purposefully
 * show an approximate neighborhood circle (~450m radius) rather than an exact house pin.
 */
export function computeApproximateCoordinates(
  lat: number,
  lng: number,
  seed: string | number = "oh",
): { lat: number; lng: number; radiusMeters: number } {
  const s = String(seed);
  let hash = 2166136261;
  for (let i = 0; i < s.length; i++) {
    hash ^= s.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const angle = ((Math.abs(hash) % 360) * Math.PI) / 180;
  // ~280 meters offset (~0.0025 degrees latitude)
  const distMeters = 240 + (Math.abs(hash >> 8) % 90);
  const dLat = (distMeters / 111320) * Math.cos(angle);
  const dLng =
    (distMeters / (111320 * Math.max(0.2, Math.cos((lat * Math.PI) / 180)))) *
    Math.sin(angle);

  return {
    lat: Number((lat + dLat).toFixed(5)),
    lng: Number((lng + dLng).toFixed(5)),
    radiusMeters: 450,
  };
}

export const propertyQuerySchema = PaginationQuerySchema.extend({
  action: z.enum(["Rent", "Sell", "all"]).optional(),
  propertyType: z.string().trim().optional(),
  location: z.string().trim().optional(),
  locationId: z.coerce.number().int().positive().optional(),
  minPrice: z.coerce.number().nonnegative().optional(),
  maxPrice: z.coerce.number().nonnegative().optional(),
  minRooms: z.coerce.number().int().nonnegative().optional(),
  search: z.string().trim().max(160).optional(),
  featured: z.enum(["true", "false"]).optional(),
});
export type PropertyQueryInput = z.infer<typeof propertyQuerySchema>;

/**
 * Only `phone` and `price` are compulsory! Everything else is optional and automatically
 * populated into crisp bilingual copy if left blank so our Kalanki team can call & polish.
 */
export const createPropertySchema = z.object({
  action: z.enum(["Rent", "Sell"]).default("Rent"),
  propertyType: z.string().trim().min(1).max(60).default("Room"),
  unitCount: z.coerce.number().int().min(1).max(20).default(1),
  price: z.coerce.number().positive("Please enter monthly rent or price"),
  phone: z
    .string()
    .trim()
    .min(7, "Please enter a valid mobile number")
    .max(30),
  postTitle: z.string().trim().max(200).optional().or(z.literal("")),
  postTitleNe: z.string().trim().max(200).optional().or(z.literal("")),
  description: z.string().trim().max(4000).optional().or(z.literal("")),
  descriptionNe: z.string().trim().max(4000).optional().or(z.literal("")),
  address: z.string().trim().max(255).optional().or(z.literal("")),
  addressNe: z.string().trim().max(255).optional().or(z.literal("")),
  locationId: z.number().int().positive().nullable().optional(),
  coordinates: z
    .object({
      lat: z.number(),
      lng: z.number(),
    })
    .nullable()
    .optional(),
  isApproxLocation: z.boolean().default(true),
  facilities: z.array(z.string().trim().max(60)).max(20).default([]),
  rooms: z.coerce.number().int().min(0).max(50).nullable().optional(),
  bathrooms: z.string().trim().max(40).nullable().optional(),
  parking: z.string().trim().max(80).nullable().optional(),
  area: z.string().trim().max(80).optional().or(z.literal("")),
  khaliHuneDate: z.string().trim().nullable().optional(),
  imageUrls: z
    .array(z.string().url())
    .max(MAX_PROPERTY_PHOTOS, `Maximum ${MAX_PROPERTY_PHOTOS} photos allowed`)
    .default([]),
  videoUrl: z.string().trim().max(500).optional().or(z.literal("")),
});
export type CreatePropertyInput = z.input<typeof createPropertySchema>;
export type ParsedCreatePropertyInput = z.output<typeof createPropertySchema>;

export const claimGuestPropertySchema = z.object({
  pendingListingId: z.string().trim().min(1),
  claimToken: z.string().trim().min(16).max(128),
});
export type ClaimGuestPropertyInput = z.infer<typeof claimGuestPropertySchema>;

export const createPropertyRequestSchema = z.object({
  fullName: z.string().trim().min(2).max(160),
  email: z.string().trim().email().max(200),
  phone: z.string().trim().min(7).max(30),
  propertyType: z.string().trim().min(2).max(80),
  location: z.string().trim().min(2).max(200),
  budget: z.string().trim().min(1).max(100),
  numberOfRooms: z.coerce.number().int().min(0).max(50).nullable().optional(),
  numberOfPeople: z.string().trim().max(40).nullable().optional(),
  financing: z.boolean().default(false),
  area: z.string().trim().max(80).nullable().optional(),
  areaUnit: z.string().trim().max(40).nullable().optional(),
  additionalRequirements: z.string().trim().max(2000).nullable().optional(),
  coordinates: z.string().trim().max(200).nullable().optional(),
});
export type CreatePropertyRequestInput = z.infer<typeof createPropertyRequestSchema>;

export interface PropertyDto {
  id: string;
  title: string;
  titleEn: string;
  titleNe: string | null;
  description: string;
  descriptionEn: string;
  descriptionNe: string | null;
  address: string;
  addressEn: string;
  addressNe: string | null;
  action: string;
  propertyType: string;
  roomType: string | null;
  unitCount?: number;
  facilities?: string[];
  isApproxLocation?: boolean;
  /** True only for Admin, Field Agent, Owner, or Admin-approved Kalanki Office viewers */
  isExactLocationUnlocked?: boolean;
  price: number | null;
  rooms: number | null;
  bathrooms: string | null;
  parking: string | null;
  area: string | null;
  petsAllowed: string | null;
  waterTypes: string[];
  coordinates: { lat: number; lng: number } | null;
  images: string[];
  videos: string[];
  isFeatured: boolean;
  sold: boolean;
  khaliHuneDate: string | null;
  views: number;
  createdAt: string;
  /** Strictly null unless caller holds admin or field_agent capability */
  gharbetiName: string | null;
  gharbetiNumber: string | null;
  realAddress: string | null;
}

export interface PropertyRequestDto {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  propertyType: string;
  location: string;
  budget: string;
  numberOfRooms: number | null;
  numberOfPeople: string | null;
  additionalRequirements: string | null;
  status: string;
  hasPaid: boolean;
  createdAt: string;
}
