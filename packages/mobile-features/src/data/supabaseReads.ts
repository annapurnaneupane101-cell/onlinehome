import type { SupabaseClient } from "@supabase/supabase-js";
import type { OnlineHomeApiClient } from "@onlinehome/api-client";
import { pickLocalized, type Locale } from "@onlinehome/i18n";
import type {
  JobDto,
  JobQueryInput,
  PropertyDto,
  PropertyQueryInput,
  ServiceCategoryDto,
} from "@onlinehome/schemas";

/**
 * Strictly public, privacy-safe column whitelists for direct mobile Supabase reads.
 * NEVER include `gharbeti_number`, `real_address_`, `gharbeti_name`, `phone`, `createdBy`,
 * or applicant contact columns here — private contact gates stay strictly server-side in /api/v1/*.
 */
const LISTING_PUBLIC_SELECT_BILINGUAL =
  "id, created_at, post_title, post_title_ne, propertyType, action, address, full_address, address_ne, coordinates, price, rooms, bathrooms, parking, area, description, description_ne, sold, isFeatured, petsAllowed, waterType, roomType, active, khali_hune_date, views, listingImages(id, url), listingVideos(id, url)";

const LISTING_PUBLIC_SELECT_BASE =
  "id, created_at, post_title, propertyType, action, address, full_address, coordinates, price, rooms, bathrooms, parking, area, description, sold, isFeatured, petsAllowed, waterType, roomType, active, khali_hune_date, views, listingImages(id, url), listingVideos(id, url)";

const LISTING_LIST_SELECT_BILINGUAL =
  "id, created_at, post_title, post_title_ne, propertyType, action, address, full_address, address_ne, coordinates, price, rooms, bathrooms, parking, area, description, description_ne, sold, isFeatured, petsAllowed, waterType, roomType, active, khali_hune_date, views, listingImages!inner(id, url), listingVideos(id, url)";

const LISTING_LIST_SELECT_BASE =
  "id, created_at, post_title, propertyType, action, address, full_address, coordinates, price, rooms, bathrooms, parking, area, description, sold, isFeatured, petsAllowed, waterType, roomType, active, khali_hune_date, views, listingImages!inner(id, url), listingVideos(id, url)";

const JOB_PUBLIC_SELECT_BILINGUAL =
  "id, source, title, title_ne, description, description_ne, company_name, company_logo, tags, min_salary, max_salary, salary_currency, salary_period, location, location_ne, job_type, work_type, job_level, experience, min_education, is_featured, is_closed, employer_id, expires_at, created_at";

const JOB_PUBLIC_SELECT_BASE =
  "id, source, title, description, company_name, company_logo, tags, min_salary, max_salary, salary_currency, salary_period, location, job_type, work_type, job_level, experience, min_education, is_featured, is_closed, employer_id, expires_at, created_at";

const SERVICE_CATEGORY_PUBLIC_SELECT =
  "id, slug, name_en, name_ne, description_en, description_ne, icon_name, inspection_fee_npr, estimated_min_npr, estimated_max_npr, sort_order";

type AnyRow = Record<string, unknown>;

function parseCoordinates(raw: unknown): { lat: number; lng: number } | null {
  let obj: AnyRow | null = null;
  if (typeof raw === "string") {
    try {
      const parsed = JSON.parse(raw) as unknown;
      if (parsed && typeof parsed === "object") obj = parsed as AnyRow;
    } catch {
      return null;
    }
  } else if (raw && typeof raw === "object") {
    obj = raw as AnyRow;
  }
  if (!obj) return null;
  const lat = Number(obj.lat ?? obj.latitude);
  const lng = Number(obj.lng ?? obj.longitude);
  return Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : null;
}

function asString(v: unknown): string | null {
  return typeof v === "string" ? v : null;
}

function asNumber(v: unknown): number | null {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function sanitizePostgrestLike(raw: string): string {
  return raw.replace(/[,()*%]/g, " ").trim();
}

function mapListingRow(row: AnyRow, locale: Locale): PropertyDto {
  const addressEn =
    asString(row.address) || asString(row.full_address) || "Kathmandu, Nepal";
  const addressNe = asString(row.address_ne);
  const propType = asString(row.propertyType) || "House";
  const titleEn = asString(row.post_title) || `${propType} in ${addressEn}`;
  const titleNe = asString(row.post_title_ne);
  const descEn = asString(row.description) || "";
  const descNe = asString(row.description_ne);
  const rawAction = asString(row.action) || "Rent";
  const cleanAction = rawAction.replace(/^'|'::.*$/g, "");

  const rawImages = Array.isArray(row.listingImages) ? (row.listingImages as AnyRow[]) : [];
  const rawVideos = Array.isArray(row.listingVideos) ? (row.listingVideos as AnyRow[]) : [];

  const images = rawImages
    .slice()
    .sort((a, b) => Number(a.id ?? 0) - Number(b.id ?? 0))
    .map((img) => asString(img.url))
    .filter((u): u is string => Boolean(u));

  const videos = rawVideos
    .slice()
    .sort((a, b) => Number(a.id ?? 0) - Number(b.id ?? 0))
    .map((vid) => asString(vid.url))
    .filter((u): u is string => Boolean(u));

  const khaliRaw = asString(row.khali_hune_date);

  return {
    id: String(row.id),
    title: pickLocalized(titleEn, titleNe, locale),
    titleEn,
    titleNe,
    description: pickLocalized(descEn, descNe, locale),
    descriptionEn: descEn,
    descriptionNe: descNe,
    address: pickLocalized(addressEn, addressNe, locale),
    addressEn,
    addressNe,
    action: cleanAction,
    propertyType: propType,
    roomType: asString(row.roomType),
    price: asNumber(row.price),
    rooms: asNumber(row.rooms),
    bathrooms: asString(row.bathrooms),
    parking: asString(row.parking),
    area: asString(row.area),
    petsAllowed: asString(row.petsAllowed),
    waterTypes: Array.isArray(row.waterType) ? row.waterType.map(String) : [],
    coordinates: parseCoordinates(row.coordinates),
    images,
    videos,
    isFeatured: Boolean(row.isFeatured),
    sold: Boolean(row.sold),
    khaliHuneDate: khaliRaw ? khaliRaw.slice(0, 10) : null,
    views: asNumber(row.views) ?? 0,
    createdAt: asString(row.created_at) || new Date().toISOString(),
    // Strictly null on public reads (Contact Privacy Gate)
    gharbetiName: null,
    gharbetiNumber: null,
    realAddress: null,
  };
}

function mapJobRow(row: AnyRow, locale: Locale): JobDto {
  const titleEn = asString(row.title) || "Job Vacancy";
  const titleNe = asString(row.title_ne);
  const descEn = asString(row.description) || "";
  const descNe = asString(row.description_ne);
  const locEn = asString(row.location) || "Kathmandu, Nepal";
  const locNe = asString(row.location_ne);

  return {
    id: Number(row.id),
    source: asString(row.source) || "supabase",
    title: pickLocalized(titleEn, titleNe, locale),
    titleEn,
    titleNe,
    description: pickLocalized(descEn, descNe, locale),
    descriptionEn: descEn,
    descriptionNe: descNe,
    companyName: asString(row.company_name) || "Job Sewa Employer",
    companyLogo: asString(row.company_logo),
    tags: asString(row.tags),
    minSalary: asNumber(row.min_salary),
    maxSalary: asNumber(row.max_salary),
    salaryCurrency: asString(row.salary_currency) || "NPR",
    salaryPeriod: asString(row.salary_period) || "monthly",
    location: pickLocalized(locEn, locNe, locale),
    locationEn: locEn,
    locationNe: locNe,
    jobType: asString(row.job_type) || "full-time",
    workType: asString(row.work_type) || "on-site",
    jobLevel: asString(row.job_level) || "mid level",
    experience: asString(row.experience),
    minEducation: asString(row.min_education),
    isFeatured: Boolean(row.is_featured),
    isClosed: Boolean(row.is_closed),
    employerId: asNumber(row.employer_id),
    expiresAt: asString(row.expires_at),
    createdAt: asString(row.created_at) || new Date().toISOString(),
  };
}

function mapServiceCategoryRow(row: AnyRow, locale: Locale): ServiceCategoryDto {
  const nameEn = asString(row.name_en) || "Home Service";
  const nameNe = asString(row.name_ne) || nameEn;
  const descEn = asString(row.description_en);
  const descNe = asString(row.description_ne);

  return {
    id: Number(row.id),
    slug: asString(row.slug) || String(row.id),
    name: pickLocalized(nameEn, nameNe, locale),
    nameEn,
    nameNe,
    description: pickLocalized(descEn, descNe, locale) || null,
    descriptionEn: descEn,
    descriptionNe: descNe,
    iconName: asString(row.icon_name) || "wrench",
    inspectionFeeNpr: asNumber(row.inspection_fee_npr) ?? 500,
    estimatedMinNpr: asNumber(row.estimated_min_npr),
    estimatedMaxNpr: asNumber(row.estimated_max_npr),
    sortOrder: asNumber(row.sort_order) ?? 100,
  };
}

export interface MobilePublicDataClient {
  listProperties: (
    query?: Partial<PropertyQueryInput>,
  ) => Promise<{ data: PropertyDto[]; total: number; source: "supabase" | "api" }>;
  getPropertyById: (
    id: string,
  ) => Promise<{ data: PropertyDto; source: "supabase" | "api" }>;
  listJobs: (
    query?: Partial<JobQueryInput>,
  ) => Promise<{ data: JobDto[]; total: number; source: "supabase" | "api" }>;
  getJobById: (
    id: number,
  ) => Promise<{ data: JobDto; source: "supabase" | "api" }>;
  listServiceCategories: () => Promise<{
    data: ServiceCategoryDto[];
    source: "supabase" | "api";
  }>;
}

export function createMobilePublicDataClient({
  supabase,
  api,
  getLocale,
}: {
  supabase: SupabaseClient;
  api: OnlineHomeApiClient;
  getLocale: () => Locale;
}): MobilePublicDataClient {
  async function queryListingsDirect(
    selectCols: string,
    query: Partial<PropertyQueryInput>,
  ) {
    const limit = Math.min(Math.max(query.limit ?? 24, 1), 60);
    const page = Math.max(query.page ?? 1, 1);
    const from = (page - 1) * limit;
    const to = from + limit - 1;

    let req = supabase
      .from("listing")
      .select(selectCols, { count: "exact" })
      .eq("active", true)
      .or("sold.is.null,sold.eq.false");

    if (query.action && query.action !== "all") {
      req = req.ilike("action", `%${sanitizePostgrestLike(query.action)}%`);
    }
    if (query.propertyType && query.propertyType !== "All") {
      req = req.ilike("propertyType", `%${sanitizePostgrestLike(query.propertyType)}%`);
    }
    if (query.featured === "true") {
      req = req.eq("isFeatured", true);
    }
    if (query.minPrice !== undefined) {
      req = req.gte("price", query.minPrice);
    }
    if (query.maxPrice !== undefined) {
      req = req.lte("price", query.maxPrice);
    }
    if (query.minRooms !== undefined) {
      req = req.gte("rooms", query.minRooms);
    }
    if (query.search) {
      const term = sanitizePostgrestLike(query.search);
      if (term) {
        req = req.or(
          `post_title.ilike.%${term}%,address.ilike.%${term}%,full_address.ilike.%${term}%,description.ilike.%${term}%`,
        );
      }
    }

    return req
      .order("isFeatured", { ascending: false, nullsFirst: false })
      .order("created_at", { ascending: false })
      .range(from, to);
  }

  async function queryJobsDirect(selectCols: string, query: Partial<JobQueryInput>) {
    const limit = Math.min(Math.max(query.limit ?? 24, 1), 60);
    const page = Math.max(query.page ?? 1, 1);
    const from = (page - 1) * limit;
    const to = from + limit - 1;

    let req = supabase
      .from("jobs")
      .select(selectCols, { count: "exact" })
      .eq("is_closed", false);

    if (query.workType && query.workType !== "all") {
      const wt = sanitizePostgrestLike(query.workType);
      if (wt) {
        // Match either work_type or job_type because legacy imports vary between the two
        req = req.or(`work_type.ilike.%${wt}%,job_type.ilike.%${wt}%`);
      }
    }
    if (query.jobType && query.jobType !== "all") {
      const jt = sanitizePostgrestLike(query.jobType);
      if (jt) {
        req = req.or(`job_type.ilike.%${jt}%,work_type.ilike.%${jt}%`);
      }
    }
    if (query.search) {
      const term = sanitizePostgrestLike(query.search);
      if (term) {
        req = req.or(
          `title.ilike.%${term}%,company_name.ilike.%${term}%,location.ilike.%${term}%,tags.ilike.%${term}%,description.ilike.%${term}%`,
        );
      }
    }

    return req
      .order("is_featured", { ascending: false })
      .order("created_at", { ascending: false })
      .range(from, to);
  }

  return {
    async listProperties(query = {}) {
      const locale = getLocale();
      try {
        let res = await queryListingsDirect(LISTING_LIST_SELECT_BILINGUAL, query);
        if (res.error && (res.error.code === "42703" || res.error.message.includes("column"))) {
          res = await queryListingsDirect(LISTING_LIST_SELECT_BASE, query);
        }
        if (!res.error && Array.isArray(res.data)) {
          const rows = (res.data as unknown as AnyRow[])
            .map((r) => mapListingRow(r, locale))
            .filter((r) => r.images.length > 0);
          return { data: rows, total: res.count ?? rows.length, source: "supabase" };
        }
      } catch {
        // Fall back to /api/v1/properties
      }

      const apiRes = await api.properties.list(query);
      const filtered = apiRes.data.filter((r) => r.images.length > 0);
      return {
        data: filtered,
        total: apiRes.meta?.total ?? filtered.length,
        source: "api",
      };
    },

    async getPropertyById(id) {
      const locale = getLocale();
      try {
        let res = await supabase
          .from("listing")
          .select(LISTING_PUBLIC_SELECT_BILINGUAL)
          .eq("id", id)
          .maybeSingle();
        if (res.error && (res.error.code === "42703" || res.error.message.includes("column"))) {
          res = await supabase
            .from("listing")
            .select(LISTING_PUBLIC_SELECT_BASE)
            .eq("id", id)
            .maybeSingle();
        }
        if (!res.error && res.data) {
          return {
            data: mapListingRow(res.data as unknown as AnyRow, locale),
            source: "supabase",
          };
        }
      } catch {
        // Fall back to /api/v1/properties/:id
      }

      const apiRes = await api.properties.getById(id);
      return { data: apiRes.data, source: "api" };
    },

    async listJobs(query = {}) {
      const locale = getLocale();
      try {
        let res = await queryJobsDirect(JOB_PUBLIC_SELECT_BILINGUAL, query);
        if (res.error && (res.error.code === "42703" || res.error.message.includes("column"))) {
          res = await queryJobsDirect(JOB_PUBLIC_SELECT_BASE, query);
        }
        if (!res.error && Array.isArray(res.data)) {
          const rows = (res.data as unknown as AnyRow[]).map((r) => mapJobRow(r, locale));
          return { data: rows, total: res.count ?? rows.length, source: "supabase" };
        }
      } catch {
        // Fall back to /api/v1/jobs
      }

      const apiRes = await api.jobs.list(query);
      return {
        data: apiRes.data,
        total: apiRes.meta?.total ?? apiRes.data.length,
        source: "api",
      };
    },

    async getJobById(id) {
      const locale = getLocale();
      try {
        let res = await supabase
          .from("jobs")
          .select(JOB_PUBLIC_SELECT_BILINGUAL)
          .eq("id", id)
          .maybeSingle();
        if (res.error && (res.error.code === "42703" || res.error.message.includes("column"))) {
          res = await supabase
            .from("jobs")
            .select(JOB_PUBLIC_SELECT_BASE)
            .eq("id", id)
            .maybeSingle();
        }
        if (!res.error && res.data) {
          return {
            data: mapJobRow(res.data as unknown as AnyRow, locale),
            source: "supabase",
          };
        }
      } catch {
        // Fall back to /api/v1/jobs/:id
      }

      const apiRes = await api.jobs.getById(id);
      return { data: apiRes.data, source: "api" };
    },

    async listServiceCategories() {
      const locale = getLocale();
      try {
        const res = await supabase
          .from("service_categories")
          .select(SERVICE_CATEGORY_PUBLIC_SELECT)
          .eq("is_active", true)
          .order("sort_order", { ascending: true })
          .order("id", { ascending: true });

        if (!res.error && Array.isArray(res.data) && res.data.length > 0) {
          const rows = (res.data as unknown as AnyRow[]).map((r) =>
            mapServiceCategoryRow(r, locale),
          );
          return { data: rows, source: "supabase" };
        }
      } catch {
        // Fall back to /api/v1/maintenance/categories
      }

      const apiRes = await api.maintenance.categories();
      return { data: apiRes.data, source: "api" };
    },
  };
}
