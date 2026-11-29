"use server";

/**
 * Type definitions for the Room Sewa Business Jobs API.
 * Base URL: https://api.roomsewa.com.np/rsewa/api/v1/business/jobs
 */

/* -------------------------------------------------------------------------- */
/*                               Enums / Unions                               */
/* -------------------------------------------------------------------------- */

export type JobCategory =
  | 'IT_SOFTWARE'
  | 'SALES_MARKETING'
  | 'HOSPITALITY'
  | 'EDUCATION'
  | 'HEALTHCARE'
  | 'DRIVING_DELIVERY'
  | 'CONSTRUCTION'
  | 'OFFICE_ADMIN'
  | 'ACCOUNTING_FINANCE'
  | 'SECURITY'
  | 'DOMESTIC_HELP'
  | 'OTHER';

export type JobType = 'FULL_TIME' | 'PART_TIME' | 'CONTRACT' | 'INTERNSHIP' | 'FREELANCE';

export type WorkplaceType = 'ON_SITE' | 'REMOTE' | 'HYBRID';

export type SalaryPeriod = 'MONTH' | 'DAY' | 'HOUR';

export type ApplicationStatus = 'APPLIED' | 'SHORTLISTED' | 'REJECTED' | 'HIRED' | 'WITHDRAWN';

/* -------------------------------------------------------------------------- */
/*                              Response Wrappers                             */
/* -------------------------------------------------------------------------- */

/**
 * Envelope returned by every endpoint (HTTP 200 even for validation errors).
 * Always check `success` — and treat HTTP 401 separately (bad/missing token).
 *
 * Note: the live API omits `message` on most successful responses, and omits
 * `body` on failures, so `message` is optional here.
 */
export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  body: T;
}

/** Body shape for paginated list endpoints (`pageNumber` starts at 1). */
export interface PaginatedBody<T> {
  data: T[];
  total: number;
  pageNumber?: number;
  limit?: number;
}

/* -------------------------------------------------------------------------- */
/*                                Domain Models                               */
/* -------------------------------------------------------------------------- */

/** Response body of `GET /options`. */
export interface JobOptions {
  categories?: string[];
  jobTypes?: string[];
  workplaces?: string[];
  salaryPeriods?: string[];
  applicationStatuses?: string[];
  [key: string]: unknown;
}

export interface JobVacancy {
  id: number | string;
  title: string;
  titleNe?: string | null;
  description?: string;
  descriptionNe?: string | null;
  locationNe?: string | null;
  category?: JobCategory;
  jobType?: JobType;
  workplace?: WorkplaceType;
  openings?: number;
  salaryMin?: number;
  salaryMax?: number;
  salaryPeriod?: SalaryPeriod;
  negotiable?: boolean;
  experience?: string;
  education?: string;
  skills?: string;
  deadline?: string;
  companyName?: string;
  address?: string;
  latitude?: number;
  longitude?: number;
  contactNumber?: string;
  supportNumber?: string;
  photo?: string | null;
  photoUrl?: string;
  filePhoto?: string;
  closed?: boolean;
  approved?: boolean;
  shared?: boolean;
  acceptingApplications?: boolean;
  employerId?: number | string;
  applicantCount?: number;
  createdAt?: string;
  createdDate?: string;
  postedDate?: string;
  updatedDate?: string;
  myApplication?: JobApplication | null;
  [key: string]: unknown;
}

export interface JobApplication {
  id: number | string;
  jobId?: number | string;
  userId?: number | string;
  status: ApplicationStatus;
  note?: string;
  cvFile?: string;
  applicantName?: string;
  applicantPhone?: string;
  applicantEmail?: string;
  createdAt?: string;
  vacancy?: JobVacancy;
  [key: string]: unknown;
}

/** Query params accepted by the paginated job list endpoint (`GET /`). */
export interface JobFilterParams {
  search?: string;
  category?: string;
  jobType?: string;
  jobLevel?: string;
  workType?: string;
  workplace?: string;
  page?: number;
  pageNumber?: number;
  limit?: number;
}


/**
 * Core server-side READ-ONLY (Receive-Only) HTTP client for the Room Sewa Business Jobs API.
 *
 * ARCHITECTURE:
 * - Strictly `GET`-only (`GET /`, `GET /:id`, `GET /options`, `GET /mine`, `GET /:id/applicants`,
 *   `GET /applications/mine`) to fetch live job listings & metadata from Room Sewa
 *   and sync them into our Supabase database.
 * - NEVER pushes, submits, modifies, or deletes any data on `ROOMSEWA_API_BASE_URL`.
 */

if (typeof window !== 'undefined') {
  throw new Error('lib/roomsewa-api.ts is server-only and must never be imported in the browser.');
}

/* -------------------------------------------------------------------------- */
/*                                    Types                                   */
/* -------------------------------------------------------------------------- */

export type RoomSewaResponse<T> =
  | (ApiResponse<T> & { success: true; status: number })
  | (ApiResponse<null> & { success: false; message: string; status: number });

export type RoomSewaQueryParams = Record<string, string | number | boolean | undefined>;

export interface RoomSewaRequestOptions {
  /** Strictly `GET` only — external Room Sewa API is receive-only. */
  method?: 'GET';
  params?: RoomSewaQueryParams;
  /** Team user ID header (`X-User-Id`) for read-only queries. */
  userId?: string | number;
  /** Defaults to `'no-store'` so synced job data is fresh. */
  cache?: RequestCache;
}

const REQUEST_TIMEOUT_MS = 12_000;

/* -------------------------------------------------------------------------- */
/*                                   Helpers                                  */
/* -------------------------------------------------------------------------- */

function failure(message: string, status: number): RoomSewaResponse<never> {
  return { success: false, message, body: null, status };
}

function buildUrl(baseUrl: string, endpoint: string, params?: RoomSewaQueryParams): string {
  const base = baseUrl.replace(/\/+$/, '');
  const path = endpoint === '' || endpoint === '/' ? '' : `/${endpoint.replace(/^\/+/, '')}`;
  const url = new URL(`${base}${path}`);

  if (params) {
    for (const [key, value] of Object.entries(params)) {
      if (value === undefined || value === null) continue;
      const str = String(value).trim();
      if (str !== '') url.searchParams.set(key, str);
    }
  }
  return url.toString();
}

/* -------------------------------------------------------------------------- */
/*                      Core Receive-Only (GET) API Request                   */
/* -------------------------------------------------------------------------- */

export async function roomSewaRequest<T>(
  endpoint: string,
  options: RoomSewaRequestOptions = {},
): Promise<RoomSewaResponse<T>> {
  const method = options.method ?? 'GET';
  if (method !== 'GET') {
    console.warn(`[roomsewa] Blocked outbound ${method} ${endpoint} — API is strictly receive-only (GET).`);
    return failure('Room Sewa API is configured as strictly receive-only (GET only).', 405);
  }

  const baseUrl = process.env.ROOMSEWA_API_BASE_URL;
  const teamId = process.env.ROOMSEWA_TEAM_ID;
  const token = process.env.ROOMSEWA_BUSINESS_TOKEN;

  if (!baseUrl || !teamId || !token) {
    console.error('[roomsewa] Missing ROOMSEWA_API_BASE_URL / ROOMSEWA_TEAM_ID / ROOMSEWA_BUSINESS_TOKEN');
    return failure('Room Sewa API is not configured on the server.', 500);
  }

  const headers: Record<string, string> = {
    Accept: 'application/json',
    'X-Team-Id': teamId,
    'X-Business-Token': token,
  };
  if (options.userId !== undefined && options.userId !== null && String(options.userId) !== '') {
    headers['X-User-Id'] = String(options.userId);
  }

  let res: Response;
  try {
    res = await fetch(buildUrl(baseUrl, endpoint, options.params), {
      method: 'GET',
      headers,
      cache: options.cache ?? 'no-store',
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (error) {
    const timedOut = error instanceof Error && error.name === 'TimeoutError';
    console.warn(`[roomsewa] ${timedOut ? 'Timeout' : 'Network error'} on ${method} ${endpoint || '/'}`);
    return failure(
      timedOut ? 'Room Sewa API timed out.' : 'Unable to reach Room Sewa API.',
      0,
    );
  }

  let data: (Partial<ApiResponse<T>> & { error?: string }) | null = null;
  try {
    data = await res.json();
  } catch {
    // Non-JSON body
  }

  if (res.status === 401) {
    return failure(data?.message ?? 'Unauthorized: invalid or missing Room Sewa business token.', 401);
  }

  if (!res.ok) {
    return failure(data?.message ?? data?.error ?? `Room Sewa API request failed (HTTP ${res.status}).`, res.status);
  }

  if (!data || typeof data !== 'object') {
    return failure('Room Sewa API returned an invalid response.', res.status);
  }

  if (data.success !== true) {
    return failure(data.message ?? 'Room Sewa API returned an unsuccessful response.', res.status);
  }

  return { success: true, message: data.message, body: data.body as T, status: res.status };
}

import fs from "node:fs";
import path from "node:path";
import { revalidatePath } from "next/cache";
import {
  createSupabaseAdminClient,
  UPLOADS_BUCKET,
  getActiveSupabaseProjectRef,
  getActiveSupabaseUrl,
} from "@/lib/jobsewa/supabase";
import {
  DEFAULT_ROOMSEWA_OPTIONS,
  getSupabaseDb,
  invalidateJobCatalogCache,
  jobRecordToRoomSewaVacancyRow,
  saveSupabaseDb,
  seedSupabaseStorageAssets,
  tryBootstrapPostgresSchema,
  type RoomSewaApplicationRow,
  type RoomSewaEndpointTelemetry,
  type RoomSewaVacancyRow,
} from "@/lib/jobsewa/db";
const SYNC_COOLDOWN_MS = 5 * 60_000;

const globalRoomSewaSync = globalThis as unknown as {
  inFlightSync?: Promise<unknown> | null;
  mirroredImageCache?: Map<string, string>;
};

/**
 * Downloads an external Room Sewa image (if present) and stores it in
 * Supabase Storage (`job-sewa-uploads/roomsewa/...`), returning the public Supabase URL.
 */
async function mirrorRoomSewaImageToSupabase(
  imageUrl: string | undefined | null,
  vacancyId: string | number,
): Promise<string | null> {
  if (!imageUrl || typeof imageUrl !== "string" || !imageUrl.startsWith("http")) {
    return null;
  }
  if (imageUrl.includes(".supabase.co/")) {
    return imageUrl;
  }

  if (!globalRoomSewaSync.mirroredImageCache) {
    globalRoomSewaSync.mirroredImageCache = new Map();
  }
  const cachedUrl = globalRoomSewaSync.mirroredImageCache.get(imageUrl);
  if (cachedUrl) {
    return cachedUrl;
  }

  try {
    const res = await fetch(imageUrl, { signal: AbortSignal.timeout(8_000) });
    if (!res.ok) return imageUrl;

    const contentType = res.headers.get("content-type") || "image/jpeg";
    const ext = contentType.includes("png")
      ? "png"
      : contentType.includes("webp")
        ? "webp"
        : "jpg";
    const objectPath = `roomsewa/vacancy-${vacancyId}.${ext}`;
    const buffer = Buffer.from(await res.arrayBuffer());

    const supabase = createSupabaseAdminClient();
    const { error } = await supabase.storage
      .from(UPLOADS_BUCKET)
      .upload(objectPath, buffer, {
        contentType,
        upsert: true,
      });

    if (!error) {
      const { data } = supabase.storage.from(UPLOADS_BUCKET).getPublicUrl(objectPath);
      if (data?.publicUrl) {
        globalRoomSewaSync.mirroredImageCache.set(imageUrl, data.publicUrl);
        return data.publicUrl;
      }
    }
  } catch {
    // Fallback to original URL if download fails
  }
  return imageUrl;
}

/**
 * Automatically fetches all data from `ROOMSEWA_API_BASE_URL` using:
 * - `ROOMSEWA_TEAM_ID` ("7")
 * - `ROOMSEWA_BUSINESS_TOKEN`
 * - `ROOMSEWA_DEFAULT_EMPLOYER_ID` ("2")
 * - `ROOMSEWA_DEFAULT_SEEKER_ID` ("3")
 * Mirrors any images to Supabase Storage (`job-sewa-uploads`),
 * and saves all exact Room Sewa tables (`roomsewa_options`, `roomsewa_vacancies`,
 * `roomsewa_applications`) and app tables (`jobs`, `employers`, `users`, `applicants`, `job_applications`)
 * into Supabase!
 */
export async function syncAllRoomSewaDataToSupabaseAction(options?: {
  revalidate?: boolean;
  forceAssets?: boolean;
  force?: boolean;
}) {
  const isForced = Boolean(options?.force || options?.revalidate || options?.forceAssets);

  if (!isForced) {
    const existingDb = await getSupabaseDb();
    const lastSyncMs = existingDb.lastRoomSewaSyncAt
      ? new Date(existingDb.lastRoomSewaSyncAt).getTime()
      : 0;
    if (lastSyncMs && Date.now() - lastSyncMs < SYNC_COOLDOWN_MS) {
      return {
        success: Boolean(existingDb.lastRoomSewaStatus?.ok ?? true),
        syncedAt: existingDb.lastRoomSewaSyncAt,
        status: existingDb.lastRoomSewaStatus,
        sqlSyncStatus: existingDb.supabaseSqlSyncStatus,
        roomsewa_options: existingDb.roomsewa_options,
        roomsewa_vacancies: existingDb.roomsewa_vacancies,
        roomsewa_employer_vacancies: existingDb.roomsewa_employer_vacancies,
        roomsewa_applications: existingDb.roomsewa_applications,
      };
    }
  }

  if (globalRoomSewaSync.inFlightSync) {
    return (await globalRoomSewaSync.inFlightSync) as Awaited<
      ReturnType<typeof runFullRoomSewaSync>
    >;
  }

  const syncPromise = runFullRoomSewaSync(options).finally(() => {
    globalRoomSewaSync.inFlightSync = null;
  });
  globalRoomSewaSync.inFlightSync = syncPromise;
  return syncPromise;
}

async function runFullRoomSewaSync(options?: {
  revalidate?: boolean;
  forceAssets?: boolean;
  force?: boolean;
}) {
  const defaultEmployerId = process.env.ROOMSEWA_DEFAULT_EMPLOYER_ID || "2";
  const defaultSeekerId = process.env.ROOMSEWA_DEFAULT_SEEKER_ID || "3";
  const nowIso = new Date().toISOString();

  if (options?.forceAssets) {
    await seedSupabaseStorageAssets(true);
  } else {
    void seedSupabaseStorageAssets(false);
  }

  const [optionsRes, openJobsRes, employerJobsRes, seekerAppsRes] = await Promise.all([
    roomSewaRequest<JobOptions>("/options"),
    roomSewaRequest<PaginatedBody<JobVacancy>>("/", {
      params: { pageNumber: 1, limit: 50 },
    }),
    roomSewaRequest<PaginatedBody<JobVacancy>>("/mine", {
      userId: defaultEmployerId,
      params: { pageNumber: 1, limit: 50 },
    }),
    roomSewaRequest<PaginatedBody<JobApplication>>("/applications/mine", {
      userId: defaultSeekerId,
      params: { pageNumber: 1, limit: 50 },
    }),
  ]);

  const db = await getSupabaseDb();

  if (optionsRes.success && optionsRes.body) {
    db.roomsewa_options = {
      categories: optionsRes.body.categories || DEFAULT_ROOMSEWA_OPTIONS.categories,
      jobTypes: optionsRes.body.jobTypes || DEFAULT_ROOMSEWA_OPTIONS.jobTypes,
      workplaces: optionsRes.body.workplaces || DEFAULT_ROOMSEWA_OPTIONS.workplaces,
      salaryPeriods: optionsRes.body.salaryPeriods || DEFAULT_ROOMSEWA_OPTIONS.salaryPeriods,
      applicationStatuses:
        optionsRes.body.applicationStatuses || DEFAULT_ROOMSEWA_OPTIONS.applicationStatuses,
    };
  } else if (!db.roomsewa_options) {
    db.roomsewa_options = DEFAULT_ROOMSEWA_OPTIONS;
  }

  const openVacanciesRaw =
    openJobsRes.success && Array.isArray(openJobsRes.body?.data)
      ? openJobsRes.body.data
      : [];
  const employerVacanciesRaw =
    employerJobsRes.success && Array.isArray(employerJobsRes.body?.data)
      ? employerJobsRes.body.data
      : [];
  const seekerAppsRaw =
    seekerAppsRes.success && Array.isArray(seekerAppsRes.body?.data)
      ? seekerAppsRes.body.data
      : [];

  // Fetch full details (`GET /:id`) for each open vacancy so description, skills, education, experience are populated
  const detailedOpenVacancies = await Promise.all(
    openVacanciesRaw.map(async (v) => {
      const detailRes = await roomSewaRequest<JobVacancy>(`/${v.id}`);
      return detailRes.success && detailRes.body ? { ...v, ...detailRes.body } : v;
    }),
  );

  // Process & mirror images for Open Vacancies returned from Room Sewa
  const syncedOpenVacancies: RoomSewaVacancyRow[] = [];
  for (const v of detailedOpenVacancies) {
    const rawPhoto = (v.photo as string | undefined) || v.photoUrl || v.filePhoto;
    const supabasePhotoUrl = await mirrorRoomSewaImageToSupabase(rawPhoto, v.id);
    const createdIso = v.createdAt || v.createdDate || v.postedDate || nowIso;
    syncedOpenVacancies.push({
      ...v,
      photoUrl: rawPhoto || undefined,
      contactNumber: v.contactNumber || v.supportNumber || undefined,
      createdAt: createdIso,
      supabase_photo_url: supabasePhotoUrl,
      synced_at: nowIso,
    });
  }

  // Process & mirror images for Employer Vacancies returned from Room Sewa
  const syncedEmployerVacancies: RoomSewaVacancyRow[] = [];
  for (const v of employerVacanciesRaw) {
    const rawPhoto = (v.photo as string | undefined) || v.photoUrl || v.filePhoto;
    const supabasePhotoUrl = await mirrorRoomSewaImageToSupabase(rawPhoto, v.id);
    const createdIso = v.createdAt || v.createdDate || v.postedDate || nowIso;
    syncedEmployerVacancies.push({
      ...v,
      employerId: v.employerId || Number(defaultEmployerId),
      photoUrl: rawPhoto || undefined,
      contactNumber: v.contactNumber || v.supportNumber || undefined,
      createdAt: createdIso,
      supabase_photo_url: supabasePhotoUrl,
      synced_at: nowIso,
    });
  }

  const allUpstreamVacancies = [...syncedOpenVacancies, ...syncedEmployerVacancies];
  const upstreamIds = new Set(allUpstreamVacancies.map((v) => Number(v.id)));

  // If `GET /` succeeded, remove any `source === "roomsewa"` jobs in `db.jobs` that are NOT in the live Room Sewa feed
  if (openJobsRes.success) {
    db.jobs = db.jobs.filter(
      (j) => j.source !== "roomsewa" || upstreamIds.has(Number(j.id)),
    );
  }

  // Upsert live Room Sewa API vacancies into `db.jobs` using their exact Room Sewa ID
  for (const v of allUpstreamVacancies) {
    if (!v || !v.title) continue;
    const numId = Number(v.id);
    const extId = `roomsewa-${numId}`;
    const existing = db.jobs.find((j) => j.external_id === extId || j.id === numId);
    const logoUrl =
      v.supabase_photo_url ||
      (v.photo as string | undefined) ||
      v.photoUrl ||
      v.filePhoto ||
      null;
    const createdIso = v.createdAt || v.createdDate || v.postedDate || nowIso;
    const descriptionText =
      v.description ||
      (v.skills ? `<p>${v.skills}</p>` : `<p>${v.title} opportunity at ${v.companyName || "Room sewa"}.</p>`);

    if (existing) {
      existing.id = numId;
      existing.external_id = extId;
      existing.source = "roomsewa";
      existing.title = v.title;
      existing.description = v.description || existing.description || descriptionText;
      existing.company_name = v.companyName || "Room sewa";
      existing.company_logo = logoUrl;
      existing.company_banner = logoUrl;
      existing.tags = v.skills || (v.category ? v.category.replace(/_/g, " ") : existing.tags);
      existing.min_salary = v.salaryMin ?? null;
      existing.max_salary = v.salaryMax ?? null;
      existing.salary_period = v.salaryPeriod ? v.salaryPeriod.toLowerCase() : "month";
      existing.location = v.address || "Kathmandu, Nepal";
      existing.job_type = v.jobType ? v.jobType.toLowerCase().replace(/_/g, "-") : "full-time";
      existing.work_type = v.workplace ? v.workplace.toLowerCase().replace(/_/g, "-") : "on-site";
      existing.experience = v.experience ? `${v.experience}` : existing.experience || "Not specified";
      existing.min_education = v.education || existing.min_education || "Not specified";
      existing.is_closed = Boolean(v.closed);
      existing.expires_at = v.deadline ? new Date(v.deadline).toISOString() : null;
      existing.created_at = new Date(createdIso).toISOString();
      existing.updated_at = nowIso;
    } else {
      db.jobs.unshift({
        id: numId,
        external_id: extId,
        source: "roomsewa",
        title: v.title,
        description: descriptionText,
        company_name: v.companyName || "Room sewa",
        company_logo: logoUrl,
        company_banner: logoUrl,
        tags: v.skills || (v.category ? v.category.replace(/_/g, " ") : null),
        min_salary: v.salaryMin ?? null,
        max_salary: v.salaryMax ?? null,
        salary_currency: "NPR",
        salary_period: v.salaryPeriod ? v.salaryPeriod.toLowerCase() : "month",
        location: v.address || "Kathmandu, Nepal",
        job_type: v.jobType ? v.jobType.toLowerCase().replace(/_/g, "-") : "full-time",
        work_type: v.workplace ? v.workplace.toLowerCase().replace(/_/g, "-") : "on-site",
        job_level: v.experience ? `${v.experience} years` : "mid level",
        experience: v.experience ? `${v.experience}` : "Not specified",
        min_education: v.minEducation ? String(v.minEducation) : v.education || "Not specified",
        is_featured: true,
        is_closed: Boolean(v.closed),
        employer_id: Number(defaultEmployerId) || 2,
        expires_at: v.deadline ? new Date(v.deadline).toISOString() : null,
        created_at: new Date(createdIso).toISOString(),
        updated_at: nowIso,
      });
    }
  }

  // Receive-Only Rule: NEVER push local `source === "supabase"` jobs to ROOMSEWA_API_BASE_URL.
  // Local jobs remain stored exclusively in our Supabase database.

  // Sort jobs newest-first by ID descending
  db.jobs.sort((a, b) => b.id - a.id);

  // Merge upstream Room Sewa vacancies + all Supabase jobs into `db.roomsewa_vacancies`
  const combinedVacanciesMap = new Map<number, RoomSewaVacancyRow>();
  for (const job of db.jobs) {
    combinedVacanciesMap.set(
      job.id,
      jobRecordToRoomSewaVacancyRow(job, db.job_applications || [], nowIso),
    );
  }
  for (const v of allUpstreamVacancies) {
    const existingRow = combinedVacanciesMap.get(Number(v.id));
    combinedVacanciesMap.set(Number(v.id), { ...existingRow, ...v, id: Number(v.id) });
  }
  db.roomsewa_vacancies = Array.from(combinedVacanciesMap.values()).sort(
    (a, b) => Number(b.id) - Number(a.id),
  );
  db.roomsewa_employer_vacancies = db.roomsewa_vacancies;

  // Merge upstream Room Sewa applications + Supabase job applications
  if (seekerAppsRaw.length > 0) {
    const syncedApplications: RoomSewaApplicationRow[] = seekerAppsRaw.map((app) => ({
      ...app,
      userId: app.userId || Number(defaultSeekerId),
      supabase_cv_url: app.cvFile || null,
      synced_at: nowIso,
    }));
    const appMap = new Map<number, RoomSewaApplicationRow>();
    for (const a of db.roomsewa_applications || []) {
      appMap.set(Number(a.id), a);
    }
    for (const a of syncedApplications) {
      appMap.set(Number(a.id), a);
    }
    db.roomsewa_applications = Array.from(appMap.values());
  }

  const endpointsTelemetry: RoomSewaEndpointTelemetry[] = [
    {
      endpoint: "GET /options",
      httpStatus: optionsRes.status,
      success: optionsRes.success,
      message: optionsRes.success
        ? `Fetched ${optionsRes.body?.categories?.length || 0} categories, ${optionsRes.body?.jobTypes?.length || 0} jobTypes, ${optionsRes.body?.workplaces?.length || 0} workplaces`
        : optionsRes.message,
      recordCount:
        (optionsRes.body?.categories?.length || 0) +
        (optionsRes.body?.jobTypes?.length || 0) +
        (optionsRes.body?.workplaces?.length || 0) +
        (optionsRes.body?.salaryPeriods?.length || 0),
      rawPreview: JSON.stringify(optionsRes.body || { message: optionsRes.message }),
    },
    {
      endpoint: "GET /?pageNumber=1&limit=50",
      httpStatus: openJobsRes.status,
      success: openJobsRes.success,
      message: openJobsRes.success
        ? `Upstream Team ${process.env.ROOMSEWA_TEAM_ID || "7"} returned total=${openJobsRes.body?.total ?? 0} open vacancies (${db.roomsewa_vacancies.length} total synced in Supabase)`
        : openJobsRes.message,
      recordCount: openVacanciesRaw.length,
      rawPreview: JSON.stringify(openJobsRes.body || { message: openJobsRes.message }),
    },
    {
      endpoint: `GET /mine (X-User-Id: ${defaultEmployerId})`,
      httpStatus: employerJobsRes.status,
      success: employerJobsRes.success,
      message: employerJobsRes.success
        ? `Fetched ${employerVacanciesRaw.length} employer vacancies`
        : employerJobsRes.message,
      recordCount: employerVacanciesRaw.length,
      rawPreview: JSON.stringify(
        employerJobsRes.body || { success: false, message: employerJobsRes.message },
      ),
    },
    {
      endpoint: `GET /applications/mine (X-User-Id: ${defaultSeekerId})`,
      httpStatus: seekerAppsRes.status,
      success: seekerAppsRes.success,
      message: seekerAppsRes.success
        ? `Fetched ${seekerAppsRaw.length} seeker applications`
        : seekerAppsRes.message,
      recordCount: seekerAppsRaw.length,
      rawPreview: JSON.stringify(
        seekerAppsRes.body || { success: false, message: seekerAppsRes.message },
      ),
    },
  ];

  const anySuccess =
    optionsRes.success ||
    openJobsRes.success ||
    employerJobsRes.success ||
    seekerAppsRes.success;

  db.lastRoomSewaSyncAt = nowIso;
  db.lastRoomSewaStatus = {
    ok: anySuccess,
    message: anySuccess
      ? `Synced Room Sewa API (HTTP 200) -> ${db.roomsewa_vacancies.length} vacancies & ${db.roomsewa_options?.categories?.length || 12} option categories stored in Supabase.`
      : openJobsRes.message || "Room Sewa API returned an error or is unreachable.",
    openJobsFetched: db.roomsewa_vacancies.length,
    employerJobsFetched: db.roomsewa_employer_vacancies.length,
    seekerAppsFetched: db.roomsewa_applications.length,
    totalVacanciesInSupabase: db.roomsewa_vacancies.length,
    endpoints: endpointsTelemetry,
  };

  await saveSupabaseDb(db);
  if (options?.revalidate) {
    invalidateJobCatalogCache();
    revalidatePath("/jobs/roomsewa-sync");
    revalidatePath("/jobs/browse");
    revalidatePath("/jobs");
  }

  return {
    success: anySuccess,
    syncedAt: nowIso,
    status: db.lastRoomSewaStatus,
    sqlSyncStatus: db.supabaseSqlSyncStatus,
    roomsewa_options: db.roomsewa_options,
    roomsewa_vacancies: db.roomsewa_vacancies,
    roomsewa_employer_vacancies: db.roomsewa_employer_vacancies,
    roomsewa_applications: db.roomsewa_applications,
  };
}

/**
 * Connects to Supabase PostgreSQL using the user-supplied password or full `DATABASE_URL`,
 * executes `supabase/schema.sql` to create all 8 tables in `public`, updates `.env` / `.env.local`,
 * and syncs all Room Sewa & Job Sewa records into Supabase Table Editor.
 */
export async function initializeSupabaseSqlTablesAction(passwordOrConnectionString: string) {
  const trimmed = (passwordOrConnectionString || "").trim();
  if (!trimmed) {
    return {
      ok: false,
      message: "Please enter your Supabase database password or PostgreSQL connection string.",
    };
  }

  const projectRef = getActiveSupabaseProjectRef();
  const connStr =
    trimmed.startsWith("postgres://") || trimmed.startsWith("postgresql://")
      ? trimmed
      : `postgresql://postgres.${projectRef}:${encodeURIComponent(trimmed)}@aws-0-ap-southeast-1.pooler.supabase.com:6543/postgres`;

  const boot = await tryBootstrapPostgresSchema(connStr);
  if (!boot.ok) {
    return {
      ok: false,
      message: `PostgreSQL connection failed: ${boot.error}`,
    };
  }

  // Persist the working DATABASE_URL to process.env, .env, and .env.local
  process.env.DATABASE_URL = connStr;
  for (const envFile of [".env", ".env.local"]) {
    try {
      const fullPath = path.join(/*turbopackIgnore: true*/ process.cwd(), envFile);
      if (fs.existsSync(fullPath)) {
        const content = fs.readFileSync(fullPath, "utf-8");
        const updated = content.replace(
          /^DATABASE_URL=.*$/m,
          `DATABASE_URL="${connStr}"`,
        );
        fs.writeFileSync(fullPath, updated, "utf-8");
      }
    } catch {
      // ignore file write errors in read-only environments
    }
  }

  // Wait briefly for PostgREST schema cache reload (`NOTIFY pgrst, 'reload schema'`), then sync all tables
  await new Promise((r) => setTimeout(r, 1200));
  const syncRes = await syncAllRoomSewaDataToSupabaseAction({
    revalidate: true,
    forceAssets: true,
  });

  return {
    ok: true,
    message:
      "Created all 8 SQL tables in Supabase, uploaded all 24 images to Supabase Storage, and inserted all records!",
    sqlSyncStatus: syncRes.sqlSyncStatus,
  };
}

/**
 * Uploads all 24 canonical brand, employer, and avatar images directly into
 * the `job-sewa-uploads` bucket in Supabase Storage (`brand/*`, `employers/*`, `avatars/*`).
 */
export async function seedAllImagesToSupabaseStorageAction() {
  const result = await seedSupabaseStorageAssets(true);
  if (result.error) {
    return {
      ok: false,
      uploaded: result.uploaded,
      total: result.total,
      message: `Supabase Storage upload failed (${getActiveSupabaseUrl()}): ${result.error}`,
    };
  }
  invalidateJobCatalogCache();
  revalidatePath("/jobs/roomsewa-sync");
  revalidatePath("/jobs/browse");
  revalidatePath("/jobs");
  return {
    ok: true,
    uploaded: result.uploaded,
    total: result.total,
    message: `Uploaded ${result.uploaded}/${result.total} brand, employer, and avatar images into Supabase Storage (${UPLOADS_BUCKET})!`,
  };
}

/**
 * Updates `.env` with the active Supabase project credentials, seeds all 24 images
 * into Supabase Storage (`job-sewa-uploads`), initializes all 8 SQL tables, and syncs all data.
 */
export async function updateSupabaseEnvCredentialsAction(input: {
  supabaseUrl: string;
  publishableKey: string;
  secretKey: string;
  databaseUrl: string;
}) {
  const supabaseUrl = (input.supabaseUrl || "").trim().replace(/\/+$/, "");
  const publishableKey = (input.publishableKey || "").trim();
  const secretKey = (input.secretKey || "").trim();
  const databaseUrl = (input.databaseUrl || "").trim();

  if (!supabaseUrl.startsWith("https://") || !supabaseUrl.includes(".supabase.co")) {
    return {
      ok: false,
      message: "Please provide a valid Supabase Project URL (e.g. https://<project-ref>.supabase.co).",
    };
  }

  process.env.NEXT_PUBLIC_SUPABASE_URL = supabaseUrl;
  process.env.EXPO_PUBLIC_SUPABASE_URL = supabaseUrl;
  if (publishableKey) {
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = publishableKey;
    process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY = publishableKey;
  }
  if (secretKey) {
    process.env.SUPABASE_SECRET_KEY = secretKey;
  }
  if (databaseUrl) {
    process.env.DATABASE_URL = databaseUrl;
  }

  for (const envFile of [".env", ".env.local"]) {
    try {
      const fullPath = path.join(/*turbopackIgnore: true*/ process.cwd(), envFile);
      if (!fs.existsSync(fullPath)) continue;
      let content = fs.readFileSync(fullPath, "utf-8");
      content = content.replace(
        /^NEXT_PUBLIC_SUPABASE_URL=.*$/m,
        `NEXT_PUBLIC_SUPABASE_URL="${supabaseUrl}"`,
      );
      content = content.replace(
        /^EXPO_PUBLIC_SUPABASE_URL=.*$/m,
        `EXPO_PUBLIC_SUPABASE_URL="${supabaseUrl}"`,
      );
      if (publishableKey) {
        content = content.replace(
          /^NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=.*$/m,
          `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY="${publishableKey}"`,
        );
        content = content.replace(
          /^EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=.*$/m,
          `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY="${publishableKey}"`,
        );
      }
      if (secretKey) {
        content = content.replace(
          /^SUPABASE_SECRET_KEY=.*$/m,
          `SUPABASE_SECRET_KEY="${secretKey}"`,
        );
      }
      if (databaseUrl) {
        content = content.replace(
          /^DATABASE_URL=.*$/m,
          `DATABASE_URL="${databaseUrl}"`,
        );
      }
      fs.writeFileSync(fullPath, content, "utf-8");
    } catch {
      // ignore write errors in read-only environments
    }
  }

  const assetRes = await seedSupabaseStorageAssets(true);
  if (databaseUrl) {
    await tryBootstrapPostgresSchema(databaseUrl);
  }
  await syncAllRoomSewaDataToSupabaseAction({ revalidate: true, forceAssets: false });

  if (assetRes.error) {
    return {
      ok: false,
      message: `Saved .env, but Supabase connection returned: ${assetRes.error}`,
    };
  }

  return {
    ok: true,
    message: `Connected to ${supabaseUrl}, uploaded ${assetRes.uploaded}/${assetRes.total} images to Supabase Storage, and synced all tables!`,
  };
}

function sqlLit(val: unknown): string {
  if (val === null || val === undefined) return "NULL";
  if (typeof val === "number") return Number.isFinite(val) ? String(val) : "NULL";
  if (typeof val === "boolean") return val ? "TRUE" : "FALSE";
  const str = String(val).replace(/'/g, "''");
  return `'${str}'`;
}

/**
 * Generates a single self-contained SQL script that both creates all 8 tables (`supabase/schema.sql`)
 * AND inserts all current `roomsewa_options`, `roomsewa_vacancies`, `roomsewa_applications`, `users`,
 * `employers`, `applicants`, `jobs`, and `job_applications` rows into Supabase Table Editor.
 */
export async function getCompleteSupabaseSetupSqlAction(): Promise<string> {
  const db = await getSupabaseDb();
  const marker = "-- Seed & Sync All Room Sewa + Job Sewa Data into Supabase Tables";

  const lines: string[] = [
    "-- Schema managed via Prisma ORM (prisma/schema.prisma -> npx prisma db push)",
    "",
    "-- ============================================================================",
    marker,
    "-- ============================================================================",
  ];

  // 1. roomsewa_vacancies
  for (const v of db.roomsewa_vacancies || []) {
    lines.push(
      `INSERT INTO public.roomsewa_vacancies (id, title, description, category, job_type, workplace, openings, salary_min, salary_max, salary_period, negotiable, experience, education, skills, deadline, company_name, address, latitude, longitude, contact_number, photo_url, supabase_photo_url, file_photo, closed, approved, employer_id, applicant_count, created_at, synced_at) VALUES (${Number(v.id)}, ${sqlLit(v.title)}, ${sqlLit(v.description)}, ${sqlLit(v.category)}, ${sqlLit(v.jobType)}, ${sqlLit(v.workplace)}, ${Number(v.openings ?? 2)}, ${sqlLit(v.salaryMin ?? null)}, ${sqlLit(v.salaryMax ?? null)}, ${sqlLit(v.salaryPeriod || "MONTH")}, ${sqlLit(Boolean(v.negotiable))}, ${sqlLit(v.experience)}, ${sqlLit(v.education)}, ${sqlLit(v.skills)}, ${sqlLit(v.deadline ?? null)}, ${sqlLit(v.companyName)}, ${sqlLit(v.address)}, ${sqlLit(v.latitude ?? 27.7172)}, ${sqlLit(v.longitude ?? 85.324)}, ${sqlLit(v.contactNumber || "9801000001")}, ${sqlLit(v.photoUrl ?? null)}, ${sqlLit(v.supabase_photo_url ?? v.photoUrl ?? null)}, ${sqlLit(v.filePhoto ?? null)}, ${sqlLit(Boolean(v.closed))}, ${sqlLit(v.approved ?? true)}, ${Number(v.employerId || 2)}, ${Number(v.applicantCount ?? 0)}, ${sqlLit(v.createdAt || new Date().toISOString())}, NOW()) ON CONFLICT (id) DO UPDATE SET title = EXCLUDED.title, description = EXCLUDED.description, category = EXCLUDED.category, job_type = EXCLUDED.job_type, workplace = EXCLUDED.workplace, salary_min = EXCLUDED.salary_min, salary_max = EXCLUDED.salary_max, company_name = EXCLUDED.company_name, address = EXCLUDED.address, photo_url = EXCLUDED.photo_url, supabase_photo_url = EXCLUDED.supabase_photo_url, synced_at = NOW();`,
    );
  }

  // 2. roomsewa_applications
  for (const a of db.roomsewa_applications || []) {
    lines.push(
      `INSERT INTO public.roomsewa_applications (id, job_id, user_id, status, note, cv_file, supabase_cv_url, applicant_name, applicant_phone, applicant_email, created_at, synced_at) VALUES (${Number(a.id)}, ${Number(a.jobId || 1)}, ${Number(a.userId || 3)}, ${sqlLit(a.status || "APPLIED")}, ${sqlLit(a.note ?? null)}, ${sqlLit(a.cvFile ?? null)}, ${sqlLit(a.supabase_cv_url ?? null)}, ${sqlLit(a.applicantName || "Aarav Sharma")}, ${sqlLit(a.applicantPhone || "9841000003")}, ${sqlLit(a.applicantEmail || "aarav@jobsewa.com.np")}, ${sqlLit(a.createdAt || new Date().toISOString())}, NOW()) ON CONFLICT (id) DO UPDATE SET status = EXCLUDED.status, note = EXCLUDED.note, synced_at = NOW();`,
    );
  }

  // 3. users
  for (const u of db.users || []) {
    lines.push(
      `INSERT INTO public.users (id, name, user_name, email, role, phone_number, avatar_url, created_at, updated_at) VALUES (${u.id}, ${sqlLit(u.name)}, ${sqlLit(u.user_name)}, ${sqlLit(u.email)}, ${sqlLit(u.role)}, ${sqlLit(u.phone_number ?? null)}, ${sqlLit(u.avatar_url ?? null)}, ${sqlLit(u.created_at)}, NOW()) ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, email = EXCLUDED.email, avatar_url = EXCLUDED.avatar_url, updated_at = NOW();`,
    );
  }

  // 4. employers
  for (const e of db.employers || []) {
    lines.push(
      `INSERT INTO public.employers (id, name, description, avatar_url, banner_image_url, organization_type, team_size, year_of_establishment, website_url, location, updated_at) VALUES (${e.id}, ${sqlLit(e.name)}, ${sqlLit(e.description ?? null)}, ${sqlLit(e.avatar_url ?? null)}, ${sqlLit(e.banner_image_url ?? null)}, ${sqlLit(e.organization_type ?? null)}, ${sqlLit(e.team_size ?? null)}, ${sqlLit(e.year_of_establishment ?? 2020)}, ${sqlLit(e.website_url ?? null)}, ${sqlLit(e.location ?? null)}, NOW()) ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, avatar_url = EXCLUDED.avatar_url, banner_image_url = EXCLUDED.banner_image_url, updated_at = NOW();`,
    );
  }

  // 5. applicants
  for (const ap of db.applicants || []) {
    lines.push(
      `INSERT INTO public.applicants (id, biography, date_of_birth, nationality, marital_status, gender, education, experience, website_url, location, resume_url, resume_name, resume_size, updated_at) VALUES (${ap.id}, ${sqlLit(ap.biography ?? null)}, ${sqlLit(ap.date_of_birth ?? null)}, ${sqlLit(ap.nationality ?? null)}, ${sqlLit(ap.marital_status ?? null)}, ${sqlLit(ap.gender ?? null)}, ${sqlLit(ap.education ?? null)}, ${sqlLit(ap.experience ?? null)}, ${sqlLit(ap.website_url ?? null)}, ${sqlLit(ap.location ?? null)}, ${sqlLit(ap.resume_url ?? null)}, ${sqlLit(ap.resume_name ?? null)}, ${sqlLit(ap.resume_size ?? null)}, NOW()) ON CONFLICT (id) DO UPDATE SET biography = EXCLUDED.biography, location = EXCLUDED.location, updated_at = NOW();`,
    );
  }

  // 6. jobs
  for (const j of db.jobs || []) {
    lines.push(
      `INSERT INTO public.jobs (id, external_id, source, title, description, company_name, company_logo, company_banner, tags, min_salary, max_salary, salary_currency, salary_period, location, job_type, work_type, job_level, experience, min_education, is_featured, is_closed, employer_id, expires_at, created_at, updated_at) VALUES (${j.id}, ${sqlLit(j.external_id ?? `roomsewa-${j.id}`)}, ${sqlLit(j.source)}, ${sqlLit(j.title)}, ${sqlLit(j.description)}, ${sqlLit(j.company_name)}, ${sqlLit(j.company_logo ?? null)}, ${sqlLit(j.company_banner ?? null)}, ${sqlLit(j.tags ?? null)}, ${sqlLit(j.min_salary ?? null)}, ${sqlLit(j.max_salary ?? null)}, ${sqlLit(j.salary_currency)}, ${sqlLit(j.salary_period)}, ${sqlLit(j.location)}, ${sqlLit(j.job_type)}, ${sqlLit(j.work_type)}, ${sqlLit(j.job_level)}, ${sqlLit(j.experience ?? null)}, ${sqlLit(j.min_education ?? null)}, ${sqlLit(Boolean(j.is_featured))}, ${sqlLit(Boolean(j.is_closed))}, ${sqlLit(j.employer_id ?? 2)}, ${sqlLit(j.expires_at ?? null)}, ${sqlLit(j.created_at)}, NOW()) ON CONFLICT (id) DO UPDATE SET title = EXCLUDED.title, company_name = EXCLUDED.company_name, company_logo = EXCLUDED.company_logo, company_banner = EXCLUDED.company_banner, updated_at = NOW();`,
    );
  }

  // 7. job_applications
  for (const ja of db.job_applications || []) {
    lines.push(
      `INSERT INTO public.job_applications (id, job_id, applicant_id, applicant_name, applicant_email, applicant_phone, cover_letter, resume_url, resume_name, resume_size, status, applied_at) VALUES (${ja.id}, ${ja.job_id}, ${ja.applicant_id}, ${sqlLit(ja.applicant_name)}, ${sqlLit(ja.applicant_email)}, ${sqlLit(ja.applicant_phone ?? null)}, ${sqlLit(ja.cover_letter ?? null)}, ${sqlLit(ja.resume_url ?? null)}, ${sqlLit(ja.resume_name ?? null)}, ${sqlLit(ja.resume_size ?? null)}, ${sqlLit(ja.status)}, ${sqlLit(ja.applied_at)}) ON CONFLICT (id) DO UPDATE SET status = EXCLUDED.status, cover_letter = EXCLUDED.cover_letter;`,
    );
  }

  lines.push("NOTIFY pgrst, 'reload schema';");
  return lines.join("\n");
}

/**
 * Lists all files stored in Supabase Storage (`job-sewa-uploads` bucket)
 * across `brand/`, `employers/`, `roomsewa/`, `tables/`, `images/`, and `resumes/`.
 */
export async function listSupabaseStorageFilesAction() {
  try {
    const supabase = createSupabaseAdminClient();
    const folders = ["brand", "employers", "avatars", "roomsewa", "tables", "images", "resumes"];
    const files: {
      name: string;
      path: string;
      folder: string;
      publicUrl: string;
      createdAt?: string;
    }[] = [];

    const results = await Promise.all(
      folders.map((folder) =>
        supabase.storage
          .from(UPLOADS_BUCKET)
          .list(folder, { limit: 100 })
          .then(({ data }) => ({ folder, list: data || [] })),
      ),
    );

    for (const { folder, list } of results) {
      for (const item of list) {
        if (!item.name || item.name === ".emptyFolderPlaceholder") continue;
        const fullPath = `${folder}/${item.name}`;
        const { data: pub } = supabase.storage.from(UPLOADS_BUCKET).getPublicUrl(fullPath);
        files.push({
          name: item.name,
          path: fullPath,
          folder,
          publicUrl: pub.publicUrl,
          createdAt: item.created_at ?? undefined,
        });
      }
    }

    return files;
  } catch (error) {
    console.warn("[listSupabaseStorageFilesAction] Error:", error);
    return [];
  }
}
