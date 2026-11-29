import "server-only";

import fs from "node:fs";
import path from "node:path";
import { revalidateTag, unstable_cache } from "next/cache";
import { prisma } from "@/lib/jobsewa/prisma";
import {
  createSupabaseAdminClient,
  SEED_STORAGE_ASSETS,
  UPLOADS_BUCKET,
  getActiveSupabaseProjectRef,
  getActiveSupabaseUrl,
  getSupabaseStorageUrl,
} from "@/lib/jobsewa/supabase";
import type {
  JobApplication,
  JobCategory,
  JobOptions,
  JobType,
  JobVacancy,
  SalaryPeriod,
  WorkplaceType,
} from "@/lib/jobsewa/roomsewa";

export interface SupabaseUserRecord {
  id: number;
  auth_user_id?: string | null;
  name: string;
  user_name: string;
  email: string;
  password_hash?: string | null;
  role: "applicant" | "employer";
  phone_number?: string | null;
  avatar_url?: string | null;
  created_at: string;
  updated_at: string;
}

export interface SupabaseEmployerRecord {
  id: number;
  name: string;
  description?: string | null;
  avatar_url?: string | null;
  banner_image_url?: string | null;
  organization_type?: string | null;
  team_size?: string | null;
  year_of_establishment?: number | null;
  website_url?: string | null;
  location?: string | null;
  updated_at: string;
}

export interface SupabaseApplicantRecord {
  id: number;
  biography?: string | null;
  date_of_birth?: string | null;
  nationality?: string | null;
  marital_status?: string | null;
  gender?: string | null;
  education?: string | null;
  experience?: string | null;
  website_url?: string | null;
  location?: string | null;
  resume_url?: string | null;
  resume_name?: string | null;
  resume_size?: number | null;
  updated_at: string;
}

export interface SupabaseJobRecord {
  id: number;
  external_id?: string | null;
  source: "roomsewa" | "supabase" | "seed";
  title: string;
  title_ne?: string | null;
  description: string;
  description_ne?: string | null;
  company_name: string;
  company_logo?: string | null;
  company_banner?: string | null;
  tags?: string | null;
  min_salary?: number | null;
  max_salary?: number | null;
  salary_currency: string;
  salary_period: string;
  location: string;
  location_ne?: string | null;
  job_type: string;
  work_type: string;
  job_level: string;
  experience?: string | null;
  min_education?: string | null;
  is_featured: boolean;
  is_closed: boolean;
  employer_id?: number | null;
  expires_at?: string | null;
  created_at: string;
  updated_at: string;
}

export interface SupabaseApplicationRecord {
  id: number;
  job_id: number;
  applicant_id: number;
  applicant_name: string;
  applicant_email: string;
  applicant_phone?: string | null;
  cover_letter?: string | null;
  resume_url?: string | null;
  resume_name?: string | null;
  resume_size?: number | null;
  status: "APPLIED" | "SHORTLISTED" | "REJECTED" | "HIRED" | "WITHDRAWN";
  applied_at: string;
}

export interface RoomSewaVacancyRow extends JobVacancy {
  supabase_photo_url?: string | null;
  synced_at: string;
}

export interface RoomSewaApplicationRow extends JobApplication {
  supabase_cv_url?: string | null;
  synced_at: string;
}

export interface RoomSewaEndpointTelemetry {
  endpoint: string;
  httpStatus: number;
  success: boolean;
  message?: string;
  recordCount: number;
  rawPreview?: string;
}

export interface SupabaseSqlSyncStatus {
  tablesReady: boolean;
  pgConnected: boolean;
  lastSyncedAt: string;
  error?: string | null;
  pgError?: string | null;
  tablesSynced: string[];
}

export interface SupabaseDatabaseState {
  users: SupabaseUserRecord[];
  employers: SupabaseEmployerRecord[];
  applicants: SupabaseApplicantRecord[];
  jobs: SupabaseJobRecord[];
  job_applications: SupabaseApplicationRecord[];
  roomsewa_vacancies: RoomSewaVacancyRow[];
  roomsewa_employer_vacancies: RoomSewaVacancyRow[];
  roomsewa_applications: RoomSewaApplicationRow[];
  roomsewa_options: JobOptions | null;
  lastRoomSewaSyncAt?: string | null;
  lastRoomSewaStatus?: {
    ok: boolean;
    message: string;
    openJobsFetched: number;
    employerJobsFetched: number;
    seekerAppsFetched: number;
    totalVacanciesInSupabase?: number;
    endpoints?: RoomSewaEndpointTelemetry[];
  } | null;
  supabaseSqlSyncStatus?: SupabaseSqlSyncStatus | null;
}

export const DEFAULT_ROOMSEWA_OPTIONS: JobOptions = {
  categories: [
    "IT_SOFTWARE",
    "SALES_MARKETING",
    "HOSPITALITY",
    "EDUCATION",
    "HEALTHCARE",
    "DRIVING_DELIVERY",
    "CONSTRUCTION",
    "OFFICE_ADMIN",
    "ACCOUNTING_FINANCE",
    "SECURITY",
    "DOMESTIC_HELP",
    "OTHER",
  ],
  jobTypes: ["FULL_TIME", "PART_TIME", "CONTRACT", "INTERNSHIP", "FREELANCE"],
  workplaces: ["ON_SITE", "REMOTE", "HYBRID"],
  salaryPeriods: ["MONTH", "DAY", "HOUR"],
  applicationStatuses: ["APPLIED", "SHORTLISTED", "REJECTED", "HIRED", "WITHDRAWN"],
};

const globalDiag = globalThis as unknown as {
  pgConnected?: boolean;
  pgLastError?: string | null;
  lastRoomSewaSyncAt?: string | null;
  lastRoomSewaStatus?: SupabaseDatabaseState["lastRoomSewaStatus"];
};

function inferRoomSewaCategory(title: string, tags?: string | null): JobCategory {
  const combined = `${title} ${tags || ""}`.toLowerCase();
  if (combined.includes("account") || combined.includes("finance") || combined.includes("bank"))
    return "ACCOUNTING_FINANCE";
  if (combined.includes("sales") || combined.includes("marketing")) return "SALES_MARKETING";
  if (combined.includes("hospitality") || combined.includes("hotel") || combined.includes("chef"))
    return "HOSPITALITY";
  if (combined.includes("teach") || combined.includes("education")) return "EDUCATION";
  if (combined.includes("health") || combined.includes("nurse")) return "HEALTHCARE";
  if (combined.includes("driver") || combined.includes("delivery")) return "DRIVING_DELIVERY";
  if (combined.includes("civil") || combined.includes("construction")) return "CONSTRUCTION";
  if (combined.includes("admin") || combined.includes("hr")) return "OFFICE_ADMIN";
  if (combined.includes("security") || combined.includes("guard")) return "SECURITY";
  return "IT_SOFTWARE";
}

function inferRoomSewaJobType(jobType: string): JobType {
  const norm = (jobType || "").toUpperCase().replace(/-/g, "_");
  if (norm === "PART_TIME") return "PART_TIME";
  if (norm === "CONTRACT") return "CONTRACT";
  if (norm === "INTERNSHIP") return "INTERNSHIP";
  if (norm === "FREELANCE") return "FREELANCE";
  return "FULL_TIME";
}

function inferRoomSewaWorkplace(workType: string): WorkplaceType {
  const norm = (workType || "").toUpperCase().replace(/-/g, "_");
  if (norm === "REMOTE") return "REMOTE";
  if (norm === "HYBRID") return "HYBRID";
  return "ON_SITE";
}

function inferRoomSewaSalaryPeriod(period: string): SalaryPeriod {
  const norm = (period || "").toUpperCase();
  if (norm.startsWith("HOUR")) return "HOUR";
  if (norm.startsWith("DAY")) return "DAY";
  return "MONTH";
}

export function jobRecordToRoomSewaVacancyRow(
  job: SupabaseJobRecord,
  applications: SupabaseApplicationRecord[],
  syncedAt?: string,
): RoomSewaVacancyRow {
  const defaultEmployerId = Number(process.env.ROOMSEWA_DEFAULT_EMPLOYER_ID) || 2;
  const applicantCount = applications.filter((a) => a.job_id === job.id).length;
  const logoUrl = job.company_logo || job.company_banner || null;

  return {
    id: job.id,
    title: job.title,
    description: job.description,
    category: inferRoomSewaCategory(job.title, job.tags),
    jobType: inferRoomSewaJobType(job.job_type),
    workplace: inferRoomSewaWorkplace(job.work_type),
    openings: 2,
    salaryMin: job.min_salary ?? undefined,
    salaryMax: job.max_salary ?? undefined,
    salaryPeriod: inferRoomSewaSalaryPeriod(job.salary_period),
    negotiable: false,
    experience: job.experience || job.job_level || "2+ Years",
    education: job.min_education || "bachelor",
    skills: job.tags || "Software Engineering, TypeScript, Nepal",
    deadline: job.expires_at || undefined,
    companyName: job.company_name,
    address: job.location || "Kathmandu, Nepal",
    latitude: 27.7172,
    longitude: 85.324,
    contactNumber: "9801000001",
    photoUrl: logoUrl || undefined,
    supabase_photo_url: logoUrl,
    filePhoto: job.company_banner || logoUrl || undefined,
    closed: Boolean(job.is_closed),
    approved: true,
    employerId: job.employer_id || defaultEmployerId,
    applicantCount,
    createdAt: job.created_at,
    synced_at: syncedAt || job.updated_at || new Date().toISOString(),
  };
}

export function applicationRecordToRoomSewaApplicationRow(
  app: SupabaseApplicationRecord,
  syncedAt?: string,
): RoomSewaApplicationRow {
  const defaultSeekerId = Number(process.env.ROOMSEWA_DEFAULT_SEEKER_ID) || 3;
  return {
    id: app.id,
    jobId: app.job_id,
    userId: app.applicant_id || defaultSeekerId,
    status: app.status,
    note: app.cover_letter || undefined,
    cvFile: app.resume_url || undefined,
    supabase_cv_url: app.resume_url || null,
    applicantName: app.applicant_name,
    applicantPhone: app.applicant_phone || "9841000002",
    applicantEmail: app.applicant_email,
    createdAt: app.applied_at,
    synced_at: syncedAt || app.applied_at || new Date().toISOString(),
  };
}

export async function seedSupabaseStorageAssets(
  force = false,
): Promise<{ uploaded: number; total: number; error?: string }> {
  const total = SEED_STORAGE_ASSETS.length;
  try {
    const supabase = createSupabaseAdminClient();
    let uploaded = 0;
    for (const asset of SEED_STORAGE_ASSETS) {
      const absPath = path.join(
        /*turbopackIgnore: true*/ process.cwd(),
        "public",
        "seed-assets",
        asset.objectPath,
      );
      if (!fs.existsSync(absPath)) continue;
      const fileBuffer = fs.readFileSync(absPath);
      const { error } = await supabase.storage
        .from(UPLOADS_BUCKET)
        .upload(asset.objectPath, fileBuffer, {
          contentType: asset.contentType,
          upsert: force,
        });
      if (!error) uploaded += 1;
    }
    return { uploaded, total };
  } catch (err) {
    return {
      uploaded: 0,
      total,
      error: err instanceof Error ? err.message : "Failed to upload seed assets.",
    };
  }
}

export function getSupabaseConnectionDiagnostics() {
  return {
    projectRef: getActiveSupabaseProjectRef(),
    supabaseUrl: getActiveSupabaseUrl(),
    storageReachable: true,
    storageError: null,
    pgConnected: globalDiag.pgConnected ?? true,
    pgError: globalDiag.pgLastError ?? null,
  };
}

export async function tryBootstrapPostgresSchema(
  _connectionString?: string,
): Promise<{
  ok: boolean;
  connected: boolean;
  error?: string | null;
}> {
  try {
    await prisma.$queryRaw`SELECT 1`;
    globalDiag.pgConnected = true;
    globalDiag.pgLastError = null;
    return { ok: true, connected: true, error: null };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Prisma connection error";
    globalDiag.pgConnected = false;
    globalDiag.pgLastError = msg;
    return { ok: false, connected: false, error: msg };
  }
}

export const JOB_CATALOG_CACHE_TAG = "jobsewa-jobs";

export function invalidateJobCatalogCache(): void {
  try {
    revalidateTag(JOB_CATALOG_CACHE_TAG, "max");
  } catch {
    // Safe no-op outside Next.js request context
  }
}

export interface PublicJobCatalog {
  jobs: SupabaseJobRecord[];
  employers: Pick<
    SupabaseEmployerRecord,
    "id" | "name" | "avatar_url" | "banner_image_url" | "organization_type" | "location"
  >[];
  applicantCounts: Record<number, number>;
}

async function fetchPublicJobCatalogUncached(): Promise<PublicJobCatalog> {
  try {
    const [jobs, employers, appGroups] = await Promise.all([
      prisma.job.findMany({ orderBy: { createdAt: "desc" } }),
      prisma.employer.findMany({
        orderBy: { id: "asc" },
        select: {
          id: true,
          name: true,
          avatarUrl: true,
          bannerImageUrl: true,
          organizationType: true,
          location: true,
        },
      }),
      prisma.jobApplication.groupBy({
        by: ["jobId"],
        _count: { _all: true },
      }),
    ]);

    const applicantCounts: Record<number, number> = {};
    for (const g of appGroups) {
      applicantCounts[g.jobId] = g._count._all;
    }

    return {
      jobs: jobs.map((j) => ({
        id: j.id,
        external_id: j.externalId,
        source: (j.source as "roomsewa" | "supabase" | "seed") || "supabase",
        title: j.title,
        title_ne: j.titleNe,
        description: j.description,
        description_ne: j.descriptionNe,
        company_name: j.companyName,
        company_logo: j.companyLogo,
        company_banner: j.companyBanner,
        tags: j.tags,
        min_salary: j.minSalary,
        max_salary: j.maxSalary,
        salary_currency: j.salaryCurrency,
        salary_period: j.salaryPeriod,
        location: j.location,
        location_ne: j.locationNe,
        job_type: j.jobType,
        work_type: j.workType,
        job_level: j.jobLevel,
        experience: j.experience,
        min_education: j.minEducation,
        is_featured: j.isFeatured,
        is_closed: j.isClosed,
        employer_id: j.employerId,
        expires_at: j.expiresAt?.toISOString() || null,
        created_at: j.createdAt.toISOString(),
        updated_at: j.updatedAt.toISOString(),
      })),
      employers: employers.map((e) => ({
        id: e.id,
        name: e.name || "Verified Employer",
        avatar_url: e.avatarUrl,
        banner_image_url: e.bannerImageUrl,
        organization_type: e.organizationType,
        location: e.location,
      })),
      applicantCounts,
    };
  } catch (err) {
    console.warn("[getCachedPublicJobCatalog] Prisma error:", err);
    return { jobs: [], employers: [], applicantCounts: {} };
  }
}

/**
 * Lean, 60-second cached public catalog of jobs, employers, and applicant counts.
 * Avoids scanning private `users`, `applicants`, or full `job_applications` rows on public views.
 */
export const getCachedPublicJobCatalog = unstable_cache(
  fetchPublicJobCatalogUncached,
  ["jobsewa-public-catalog-v2"],
  { revalidate: 60, tags: [JOB_CATALOG_CACHE_TAG] },
);

/**
 * Loads the application state directly from PostgreSQL via Prisma ORM.
 */
export async function getSupabaseDb(): Promise<SupabaseDatabaseState> {
  try {
    const [users, employers, applicants, jobs, jobApps, optionRow] = await Promise.all([
      prisma.user.findMany({ orderBy: { id: "asc" } }),
      prisma.employer.findMany({ orderBy: { id: "asc" } }),
      prisma.applicant.findMany({ orderBy: { id: "asc" } }),
      prisma.job.findMany({ orderBy: { createdAt: "desc" } }),
      prisma.jobApplication.findMany({ orderBy: { appliedAt: "desc" } }),
      prisma.roomsewaOption.findFirst({ where: { id: 1 } }),
    ]);

    globalDiag.pgConnected = true;
    globalDiag.pgLastError = null;

    const mappedJobs: SupabaseJobRecord[] = jobs.map((j) => ({
      id: j.id,
      external_id: j.externalId,
      source: (j.source as "roomsewa" | "supabase" | "seed") || "supabase",
      title: j.title,
      title_ne: j.titleNe,
      description: j.description,
      description_ne: j.descriptionNe,
      company_name: j.companyName,
      company_logo: j.companyLogo,
      company_banner: j.companyBanner,
      tags: j.tags,
      min_salary: j.minSalary,
      max_salary: j.maxSalary,
      salary_currency: j.salaryCurrency,
      salary_period: j.salaryPeriod,
      location: j.location,
      location_ne: j.locationNe,
      job_type: j.jobType,
      work_type: j.workType,
      job_level: j.jobLevel,
      experience: j.experience,
      min_education: j.minEducation,
      is_featured: j.isFeatured,
      is_closed: j.isClosed,
      employer_id: j.employerId,
      expires_at: j.expiresAt?.toISOString() || null,
      created_at: j.createdAt.toISOString(),
      updated_at: j.updatedAt.toISOString(),
    }));

    const mappedApps: SupabaseApplicationRecord[] = jobApps.map((a) => ({
      id: a.id,
      job_id: a.jobId,
      applicant_id: a.applicantId,
      applicant_name: a.applicantName || "Candidate",
      applicant_email: a.applicantEmail || "",
      applicant_phone: a.applicantPhone,
      cover_letter: a.coverLetter,
      resume_url: a.resumeUrl,
      resume_name: a.resumeName,
      resume_size: a.resumeSize,
      status: (a.status as SupabaseApplicationRecord["status"]) || "APPLIED",
      applied_at: a.appliedAt.toISOString(),
    }));

    const vacancies = mappedJobs.map((j) => jobRecordToRoomSewaVacancyRow(j, mappedApps));
    const rsApps = mappedApps.map((a) => applicationRecordToRoomSewaApplicationRow(a));

    return {
      users: users.map((u) => ({
        id: u.id,
        auth_user_id: u.authUserId,
        name: u.name,
        user_name: u.userName,
        email: u.email,
        password_hash: u.passwordHash,
        role: u.role === "employer" ? "employer" : "applicant",
        phone_number: u.phoneNumber,
        avatar_url: u.avatarUrl,
        created_at: u.createdAt.toISOString(),
        updated_at: u.updatedAt.toISOString(),
      })),
      employers: employers.map((e) => ({
        id: e.id,
        name: e.name || "Verified Employer",
        description: e.description,
        avatar_url: e.avatarUrl,
        banner_image_url: e.bannerImageUrl,
        organization_type: e.organizationType,
        team_size: e.teamSize,
        year_of_establishment: e.yearOfEstablishment,
        website_url: e.websiteUrl,
        location: e.location,
        updated_at: e.updatedAt.toISOString(),
      })),
      applicants: applicants.map((a) => ({
        id: a.id,
        biography: a.biography,
        date_of_birth: a.dateOfBirth,
        nationality: a.nationality,
        marital_status: a.maritalStatus,
        gender: a.gender,
        education: a.education,
        experience: a.experience,
        website_url: a.websiteUrl,
        location: a.location,
        resume_url: a.resumeUrl,
        resume_name: a.resumeName,
        resume_size: a.resumeSize,
        updated_at: a.updatedAt.toISOString(),
      })),
      jobs: mappedJobs,
      job_applications: mappedApps,
      roomsewa_vacancies: vacancies,
      roomsewa_employer_vacancies: vacancies,
      roomsewa_applications: rsApps,
      roomsewa_options: optionRow
        ? {
            categories: (optionRow.categories as JobCategory[]) || DEFAULT_ROOMSEWA_OPTIONS.categories,
            jobTypes: (optionRow.jobTypes as JobType[]) || DEFAULT_ROOMSEWA_OPTIONS.jobTypes,
            workplaces:
              (optionRow.workplaces as WorkplaceType[]) || DEFAULT_ROOMSEWA_OPTIONS.workplaces,
            salaryPeriods:
              (optionRow.salaryPeriods as SalaryPeriod[]) ||
              DEFAULT_ROOMSEWA_OPTIONS.salaryPeriods,
            applicationStatuses:
              (optionRow.applicationStatuses as any[]) ||
              DEFAULT_ROOMSEWA_OPTIONS.applicationStatuses,
          }
        : DEFAULT_ROOMSEWA_OPTIONS,
      lastRoomSewaSyncAt: globalDiag.lastRoomSewaSyncAt ?? new Date().toISOString(),
      lastRoomSewaStatus: globalDiag.lastRoomSewaStatus ?? {
        ok: true,
        message: "Connected to PostgreSQL via Prisma ORM",
        openJobsFetched: mappedJobs.length,
        employerJobsFetched: mappedJobs.length,
        seekerAppsFetched: mappedApps.length,
        totalVacanciesInSupabase: mappedJobs.length,
      },
      supabaseSqlSyncStatus: {
        tablesReady: true,
        pgConnected: true,
        lastSyncedAt: new Date().toISOString(),
        tablesSynced: [
          "roomsewa_options",
          "roomsewa_vacancies",
          "roomsewa_applications",
          "users",
          "employers",
          "applicants",
          "jobs",
          "job_applications",
        ],
      },
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Database read error";
    globalDiag.pgConnected = false;
    globalDiag.pgLastError = msg;
    console.warn("[getSupabaseDb] Prisma error:", msg);
    return {
      users: [],
      employers: [],
      applicants: [],
      jobs: [],
      job_applications: [],
      roomsewa_vacancies: [],
      roomsewa_employer_vacancies: [],
      roomsewa_applications: [],
      roomsewa_options: DEFAULT_ROOMSEWA_OPTIONS,
      supabaseSqlSyncStatus: {
        tablesReady: false,
        pgConnected: false,
        lastSyncedAt: new Date().toISOString(),
        error: msg,
        pgError: msg,
        tablesSynced: [],
      },
    };
  }
}

export async function syncStateToSupabaseSqlTables(
  state: SupabaseDatabaseState,
): Promise<SupabaseSqlSyncStatus> {
  await saveSupabaseDb(state);
  return (
    state.supabaseSqlSyncStatus || {
      tablesReady: true,
      pgConnected: true,
      lastSyncedAt: new Date().toISOString(),
      tablesSynced: [
        "roomsewa_options",
        "roomsewa_vacancies",
        "roomsewa_applications",
        "users",
        "employers",
        "applicants",
        "jobs",
        "job_applications",
      ],
    }
  );
}

/**
 * Persists state changes directly to PostgreSQL via Prisma ORM (no JSON Storage snapshot).
 */
export async function saveSupabaseDb(state: SupabaseDatabaseState): Promise<void> {
  try {
    if (state.lastRoomSewaSyncAt) globalDiag.lastRoomSewaSyncAt = state.lastRoomSewaSyncAt;
    if (state.lastRoomSewaStatus) globalDiag.lastRoomSewaStatus = state.lastRoomSewaStatus;

    const opts = state.roomsewa_options || DEFAULT_ROOMSEWA_OPTIONS;
    await prisma.roomsewaOption.upsert({
      where: { id: 1 },
      update: {
        categories: (opts.categories || []) as any,
        jobTypes: (opts.jobTypes || []) as any,
        workplaces: (opts.workplaces || []) as any,
        salaryPeriods: (opts.salaryPeriods || []) as any,
        applicationStatuses: (opts.applicationStatuses || []) as any,
        syncedAt: new Date(),
      },
      create: {
        id: 1,
        categories: (opts.categories || []) as any,
        jobTypes: (opts.jobTypes || []) as any,
        workplaces: (opts.workplaces || []) as any,
        salaryPeriods: (opts.salaryPeriods || []) as any,
        applicationStatuses: (opts.applicationStatuses || []) as any,
      },
    });

    for (const j of state.jobs || []) {
      await prisma.job.upsert({
        where: { id: j.id },
        update: {
          externalId: j.external_id || `roomsewa-${j.id}`,
          source: j.source || "supabase",
          title: j.title,
          ...(j.title_ne !== undefined ? { titleNe: j.title_ne } : {}),
          description: j.description || "",
          ...(j.description_ne !== undefined ? { descriptionNe: j.description_ne } : {}),
          companyName: j.company_name || "Room sewa",
          companyLogo: j.company_logo || null,
          companyBanner: j.company_banner || null,
          tags: j.tags || null,
          minSalary: j.min_salary ?? null,
          maxSalary: j.max_salary ?? null,
          salaryCurrency: j.salary_currency || "NPR",
          salaryPeriod: j.salary_period || "monthly",
          location: j.location || "Kathmandu, Nepal",
          ...(j.location_ne !== undefined ? { locationNe: j.location_ne } : {}),
          jobType: j.job_type || "full-time",
          workType: j.work_type || "on-site",
          jobLevel: j.job_level || "mid level",
          experience: j.experience || null,
          minEducation: j.min_education || null,
          isFeatured: Boolean(j.is_featured),
          isClosed: Boolean(j.is_closed),
          employerId: j.employer_id ?? null,
          expiresAt: j.expires_at ? new Date(j.expires_at) : null,
        },
        create: {
          id: j.id,
          externalId: j.external_id || `roomsewa-${j.id}`,
          source: j.source || "supabase",
          title: j.title,
          titleNe: j.title_ne ?? null,
          description: j.description || "",
          descriptionNe: j.description_ne ?? null,
          companyName: j.company_name || "Room sewa",
          companyLogo: j.company_logo || null,
          companyBanner: j.company_banner || null,
          tags: j.tags || null,
          minSalary: j.min_salary ?? null,
          maxSalary: j.max_salary ?? null,
          salaryCurrency: j.salary_currency || "NPR",
          salaryPeriod: j.salary_period || "monthly",
          location: j.location || "Kathmandu, Nepal",
          locationNe: j.location_ne ?? null,
          jobType: j.job_type || "full-time",
          workType: j.work_type || "on-site",
          jobLevel: j.job_level || "mid level",
          experience: j.experience || null,
          minEducation: j.min_education || null,
          isFeatured: Boolean(j.is_featured),
          isClosed: Boolean(j.is_closed),
          employerId: j.employer_id ?? null,
          expiresAt: j.expires_at ? new Date(j.expires_at) : null,
        },
      });
    }

    for (const a of state.job_applications || []) {
      await prisma.jobApplication
        .upsert({
          where: { id: a.id },
          update: {
            jobId: a.job_id,
            applicantId: a.applicant_id,
            applicantName: a.applicant_name || "Candidate",
            applicantEmail: a.applicant_email || "",
            applicantPhone: a.applicant_phone || null,
            coverLetter: a.cover_letter || null,
            resumeUrl: a.resume_url || null,
            resumeName: a.resume_name || "Resume.pdf",
            resumeSize: a.resume_size ?? null,
            status: a.status || "APPLIED",
          },
          create: {
            id: a.id,
            jobId: a.job_id,
            applicantId: a.applicant_id,
            applicantName: a.applicant_name || "Candidate",
            applicantEmail: a.applicant_email || "",
            applicantPhone: a.applicant_phone || null,
            coverLetter: a.cover_letter || null,
            resumeUrl: a.resume_url || null,
            resumeName: a.resume_name || "Resume.pdf",
            resumeSize: a.resume_size ?? null,
            status: a.status || "APPLIED",
          },
        })
        .catch(() => null);
    }

    for (const e of state.employers || []) {
      await prisma.employer
        .upsert({
          where: { id: e.id },
          update: {
            name: e.name,
            description: e.description || null,
            avatarUrl: e.avatar_url || null,
            bannerImageUrl: e.banner_image_url || null,
            organizationType: e.organization_type || null,
            teamSize: e.team_size || null,
            yearOfEstablishment: e.year_of_establishment ?? null,
            websiteUrl: e.website_url || null,
            location: e.location || "Kathmandu, Nepal",
          },
          create: {
            id: e.id,
            name: e.name,
            description: e.description || null,
            avatarUrl: e.avatar_url || null,
            bannerImageUrl: e.banner_image_url || null,
            organizationType: e.organization_type || null,
            teamSize: e.team_size || null,
            yearOfEstablishment: e.year_of_establishment ?? null,
            websiteUrl: e.website_url || null,
            location: e.location || "Kathmandu, Nepal",
          },
        })
        .catch(() => null);
    }

    globalDiag.pgConnected = true;
    globalDiag.pgLastError = null;
    invalidateJobCatalogCache();
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Prisma save error";
    globalDiag.pgConnected = false;
    globalDiag.pgLastError = msg;
    console.warn("[saveSupabaseDb] Prisma error:", msg);
  }
}

export { getSupabaseStorageUrl };
