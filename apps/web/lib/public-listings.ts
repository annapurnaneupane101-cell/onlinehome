import { unstable_cache } from "next/cache";
import { createClient } from "@supabase/supabase-js";
import { prisma } from "@onlinehome/db";
import { extractYouTubeVideos } from "@onlinehome/schemas";

/**
 * Safe public columns for Supabase queries.
 * Strictly excludes private landlord contact fields (`gharbeti_number`, `real_address_`, `gharbeti_name`).
 */
export const PUBLIC_LISTING_SELECT =
  "id, created_at, post_title, post_title_ne, propertyType, action, address, address_ne, full_address, coordinates, price, rooms, bathrooms, parking, area, description, description_ne, sold, isFeatured, petsAllowed, waterType, roomType, unit_count, facilities, is_approx_location, views, khali_hune_date, active, fullName, profileImage, phone, listingImages(url, listing_id), listingVideos(url, listing_id)";

export interface PublicListingItem {
  id: string;
  created_at: string;
  post_title: string | null;
  post_title_ne: string | null;
  propertyType: string | null;
  action: string;
  address: string | null;
  address_ne: string | null;
  full_address: string | null;
  coordinates: unknown;
  price: number | null;
  rooms: number | null;
  bathrooms: string | null;
  parking: string | null;
  area: string | null;
  description: string | null;
  description_ne: string | null;
  sold: boolean;
  isFeatured: boolean;
  petsAllowed: string | null;
  waterType: string[];
  roomType: string | null;
  unit_count: number;
  facilities: string[];
  is_approx_location: boolean;
  views: number;
  khali_hune_date: string | null;
  active: boolean;
  fullName: string | null;
  profileImage: string | null;
  phone: string | null;
  listingImages: Array<{ url: string; listing_id: string }>;
  listingVideos: Array<{ url: string; listing_id: string }>;
  hasVideo: boolean;
}

function getServerSupabasePublicClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_API_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function cleanActionValue(raw?: string | null): string {
  const cleaned = (raw || "Rent").replace(/^'|'::.*$/g, "").trim();
  if (/sell|sale/i.test(cleaned)) return "Sell";
  if (/rent/i.test(cleaned)) return "Rent";
  return cleaned || "Rent";
}

function serializeRawListing(row: Record<string, unknown>): PublicListingItem {
  const idStr = String(row.id ?? "");
  const rawImages = Array.isArray(row.listingImages)
    ? (row.listingImages as Array<{ url?: string | null }>)
    : [];
  const images = rawImages
    .map((img) => (typeof img?.url === "string" ? img.url.trim() : ""))
    .filter(Boolean)
    .map((url) => ({ url, listing_id: idStr }));

  const rawVideos = Array.isArray(row.listingVideos)
    ? (row.listingVideos as Array<{ url?: string | null }>)
    : [];
  const desc = typeof row.description === "string" ? row.description : null;
  const descNe =
    typeof row.description_ne === "string" ? row.description_ne : null;

  const parsedVideos = extractYouTubeVideos(
    rawVideos.map((v) => v?.url),
    desc,
    descNe,
  );
  const videos = parsedVideos.map((v) => ({
    url: v.watchUrl,
    listing_id: idStr,
  }));

  const createdRaw = row.created_at;
  const createdAt =
    createdRaw instanceof Date
      ? createdRaw.toISOString()
      : typeof createdRaw === "string"
        ? createdRaw
        : new Date().toISOString();

  const khaliRaw = row.khali_hune_date;
  const khaliDate =
    khaliRaw instanceof Date
      ? khaliRaw.toISOString()
      : typeof khaliRaw === "string"
        ? khaliRaw
        : null;

  return {
    id: idStr,
    created_at: createdAt,
    post_title: typeof row.post_title === "string" ? row.post_title : null,
    post_title_ne:
      typeof row.post_title_ne === "string" ? row.post_title_ne : null,
    propertyType:
      typeof row.propertyType === "string" && row.propertyType
        ? row.propertyType
        : "House",
    action: cleanActionValue(typeof row.action === "string" ? row.action : null),
    address: typeof row.address === "string" ? row.address : null,
    address_ne: typeof row.address_ne === "string" ? row.address_ne : null,
    full_address:
      typeof row.full_address === "string" ? row.full_address : null,
    coordinates: row.coordinates ?? null,
    price:
      row.price !== null && row.price !== undefined && !Number.isNaN(Number(row.price))
        ? Number(row.price)
        : null,
    rooms:
      row.rooms !== null && row.rooms !== undefined && !Number.isNaN(Number(row.rooms))
        ? Number(row.rooms)
        : null,
    bathrooms:
      row.bathrooms !== null && row.bathrooms !== undefined
        ? String(row.bathrooms)
        : null,
    parking: typeof row.parking === "string" ? row.parking : null,
    area: typeof row.area === "string" ? row.area : null,
    description: desc,
    description_ne: descNe,
    sold: Boolean(row.sold),
    isFeatured: Boolean(row.isFeatured),
    petsAllowed: typeof row.petsAllowed === "string" ? row.petsAllowed : null,
    waterType: Array.isArray(row.waterType)
      ? row.waterType.map(String)
      : [],
    roomType: typeof row.roomType === "string" ? row.roomType : null,
    unit_count:
      typeof row.unit_count === "number" && Number.isFinite(row.unit_count)
        ? row.unit_count
        : 1,
    facilities: Array.isArray(row.facilities)
      ? row.facilities.map(String)
      : [],
    is_approx_location: row.is_approx_location !== false,
    views:
      row.views !== null && row.views !== undefined && !Number.isNaN(Number(row.views))
        ? Number(row.views)
        : 0,
    khali_hune_date: khaliDate,
    active: row.active !== false,
    fullName:
      typeof row.fullName === "string" && row.fullName
        ? row.fullName
        : "OnlineHome Nepal",
    profileImage:
      typeof row.profileImage === "string" ? row.profileImage : null,
    // Public desk phone only (never gharbeti_number or real_address_)
    phone:
      typeof row.phone === "string" && row.phone.trim()
        ? row.phone.trim()
        : "9851331644",
    listingImages: images,
    listingVideos: videos,
    hasVideo: videos.length > 0,
  };
}

async function fetchHomepageListingsUncached(
  primaryAction: string,
  propertyType: string,
) {
  let rawRows: Array<Record<string, unknown>> = [];

  // 1. Primary: Ultra-fast HTTPS Supabase PostgREST (immune to PgBouncer / dev Prisma hot-reload)
  const supabase = getServerSupabasePublicClient();
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from("listing")
        .select(PUBLIC_LISTING_SELECT)
        .eq("active", true)
        .order("isFeatured", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(100);

      if (!error && Array.isArray(data)) {
        rawRows = data as unknown as Array<Record<string, unknown>>;
      } else if (error) {
        console.warn("[getInitialHomepageListings] Supabase REST warning:", error.message);
      }
    } catch (err) {
      console.warn("[getInitialHomepageListings] Supabase REST error:", err);
    }
  }

  // 2. Fallback: Prisma direct DB query if Supabase REST returned nothing
  if (rawRows.length === 0) {
    try {
      const rows = await prisma.listing.findMany({
        where: {
          active: true,
          OR: [{ sold: false }, { sold: null }],
          listingImages: {
            some: {
              AND: [{ url: { not: null } }, { url: { not: "" } }],
            },
          },
        },
        orderBy: [{ isFeatured: "desc" }, { created_at: "desc" }],
        take: 100,
        include: {
          listingImages: { select: { url: true }, orderBy: { id: "asc" } },
          listingVideos: { select: { url: true }, orderBy: { id: "asc" } },
        },
      });
      rawRows = rows as unknown as Array<Record<string, unknown>>;
    } catch (err) {
      console.warn("[getInitialHomepageListings] Prisma fallback error:", err);
    }
  }

  const allItems = rawRows
    .map(serializeRawListing)
    .filter((item) => !item.sold && item.listingImages.length > 0);
  const featuredListings = allItems.filter((item) => item.isFeatured).slice(0, 12);

  let scoped = allItems;
  if (propertyType && propertyType !== "All") {
    scoped = scoped.filter((item) => item.propertyType === propertyType);
  }

  if (primaryAction === "All") {
    return {
      primaryListings: scoped,
      secondaryListings: [] as PublicListingItem[],
      featuredListings,
    };
  }

  const primaryListings = scoped.filter((item) => item.action === primaryAction);
  const secondaryListings = scoped.filter((item) => item.action !== primaryAction);

  return {
    primaryListings,
    secondaryListings,
    featuredListings,
  };
}

export const getInitialHomepageListings = unstable_cache(
  fetchHomepageListingsUncached,
  ["onlinehome-homepage-listings-v4"],
  { revalidate: 60, tags: ["onlinehome-listings"] },
);

/**
 * Fetches a single public listing safely on the server.
 * Uses ultra-fast Supabase PostgREST with safe explicit columns + Prisma fallback.
 * Strictly excludes private landlord fields (`gharbeti_number`, `real_address_`, `gharbeti_name`).
 */
export async function getPublicListingDetailById(
  rawId: string,
  options: { incrementViews?: boolean } = {},
): Promise<PublicListingItem | null> {
  const cleanId = String(rawId || "").trim();
  if (!cleanId || !/^\d+$/.test(cleanId)) {
    return null;
  }

  let rawRow: Record<string, unknown> | null = null;
  const supabase = getServerSupabasePublicClient();

  if (supabase) {
    try {
      const { data, error } = await supabase
        .from("listing")
        .select(PUBLIC_LISTING_SELECT)
        .eq("id", cleanId)
        .eq("active", true)
        .maybeSingle();

      if (!error && data) {
        rawRow = data as unknown as Record<string, unknown>;
      } else if (error) {
        console.warn("[getPublicListingDetailById] Supabase REST warning:", error.message);
      }
    } catch (err) {
      console.warn("[getPublicListingDetailById] Supabase REST error:", err);
    }
  }

  if (!rawRow) {
    try {
      const id = BigInt(cleanId);
      const row = await prisma.listing.findFirst({
        where: { id, active: true },
        include: {
          listingImages: { select: { url: true }, orderBy: { id: "asc" } },
          listingVideos: { select: { url: true }, orderBy: { id: "asc" } },
        },
      });
      if (row) {
        rawRow = row as unknown as Record<string, unknown>;
      }
    } catch (err) {
      console.warn("[getPublicListingDetailById] Prisma fallback error:", err);
    }
  }

  if (!rawRow) return null;

  const serialized = serializeRawListing(rawRow);

  if (options.incrementViews) {
    const nextViews = serialized.views + 1;
    serialized.views = nextViews;
    if (supabase) {
      void supabase
        .from("listing")
        .update({ views: nextViews })
        .eq("id", cleanId)
        .then(() => null, () => null);
    }
  }

  return serialized;
}
