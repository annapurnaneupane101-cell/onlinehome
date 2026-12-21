'use server';

import { revalidatePath } from 'next/cache';
import {
  autoTranslateJobToNepali,
  upsertPrivateExactLocation,
} from '@onlinehome/core';
import { prisma } from '@/lib/jobsewa/prisma';
import { getCurrentUser } from '@/actions/auth';
import { sanitizeImageSrc } from '@/lib/jobsewa/utils';
import { isSupportAdminUser } from '@/lib/jobsewa/support-admin';
import { notifyAdminsOfSupportActivity } from '@/lib/jobsewa/notifications';
import { roomSewaRequest, type RoomSewaResponse } from '@/lib/jobsewa/roomsewa';
import {
  getCachedPublicJobCatalog,
  getSupabaseDb,
  invalidateJobCatalogCache,
  saveSupabaseDb,
  type SupabaseApplicationRecord,
  type SupabaseJobRecord,
} from '@/lib/jobsewa/db';
import { syncAllRoomSewaDataToSupabaseAction } from '@/lib/jobsewa/roomsewa';
import type {
  ApplicationStatus,
  JobApplication,
  JobCategory,
  JobOptions,
  JobType,
  JobVacancy,
  PaginatedBody,
  SalaryPeriod,
  WorkplaceType,
} from '@/lib/jobsewa/roomsewa';

/**
 * Unified Job Actions:
 * 1. Read-Only Sync from `ROOMSEWA_API_BASE_URL` -> fetches jobs from Room Sewa and stores them in Supabase.
 * 2. All CRUD operations (create/edit/delete job, apply, shortlist/reject, withdraw) run
 *    exclusively against our single Supabase database (`rdxakmrldquclxkorabj`).
 */

const APPLICATION_STATUSES: readonly ApplicationStatus[] = [
  'APPLIED',
  'SHORTLISTED',
  'REJECTED',
  'HIRED',
  'WITHDRAWN',
];
const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;
const SYNC_COOLDOWN_MS = 5 * 60_000;

function invalid(message: string): RoomSewaResponse<never> {
  return { success: false, message, body: null, status: 400 };
}

function toId(value: string | number | undefined | null): number | null {
  if (value === undefined || value === null) return null;
  const parsed = Number.parseInt(String(value).trim(), 10);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

function toPage(pageNumber: number | undefined): number {
  return Number.isInteger(pageNumber) && (pageNumber as number) > 0 ? (pageNumber as number) : 1;
}

function toLimit(limit: number | undefined): number {
  return Number.isInteger(limit) && (limit as number) > 0
    ? Math.min(limit as number, MAX_LIMIT)
    : DEFAULT_LIMIT;
}

function isApplicationStatus(value: string): value is ApplicationStatus {
  return (APPLICATION_STATUSES as readonly string[]).includes(value);
}

function mapJobRecordToVacancyWithCount(
  job: SupabaseJobRecord,
  applicantCount: number,
): JobVacancy {
  return {
    id: job.id,
    title: job.title,
    titleNe: job.title_ne ?? null,
    description: job.description || '',
    descriptionNe: job.description_ne ?? null,
    locationNe: job.location_ne ?? null,
    category: ((job.tags || 'IT_SOFTWARE').toUpperCase().replace(/\s+/g, '_') as JobCategory),
    jobType: ((job.job_type || 'full-time').toUpperCase().replace(/-/g, '_') as JobType),
    workplace: ((job.work_type || 'on-site').toUpperCase().replace(/-/g, '_') as WorkplaceType),
    salaryMin: job.min_salary ?? undefined,
    salaryMax: job.max_salary ?? undefined,
    salaryPeriod: ((job.salary_period || 'monthly').toUpperCase() as SalaryPeriod),
    address: job.location || 'Kathmandu, Nepal',
    companyName: job.company_name || 'Verified Employer',
    skills: job.tags || undefined,
    experience: job.experience || job.job_level || 'mid level',
    education: job.min_education || "Bachelor's Degree",
    deadline: job.expires_at || undefined,
    photoUrl: sanitizeImageSrc(job.company_logo || job.company_banner) || undefined,
    filePhoto: sanitizeImageSrc(job.company_logo) || undefined,
    closed: Boolean(job.is_closed),
    applicantCount,
    createdAt: job.created_at,
  };
}

function mapJobRecordToVacancy(
  job: SupabaseJobRecord,
  applications: SupabaseApplicationRecord[],
): JobVacancy {
  const applicantCount = applications.filter((a) => a.job_id === job.id).length;
  return mapJobRecordToVacancyWithCount(job, applicantCount);
}

/**
 * Fetches open vacancies from `ROOMSEWA_API_BASE_URL` (strictly READ-ONLY GET)
 * and upserts them into our Supabase database (`rdxakmrldquclxkorabj`).
 */
export async function syncRoomSewaJobsToSupabase(force = false): Promise<{
  synced: number;
  sourceReachable: boolean;
}> {
  const db = await getSupabaseDb();
  const now = Date.now();
  const lastSync = db.lastRoomSewaSyncAt ? new Date(db.lastRoomSewaSyncAt).getTime() : 0;

  if (!force && lastSync && now - lastSync < SYNC_COOLDOWN_MS) {
    return { synced: db.roomsewa_vacancies?.length || 0, sourceReachable: true };
  }

  try {
    const res = await syncAllRoomSewaDataToSupabaseAction({ force });
    return {
      synced: res.roomsewa_vacancies?.length || 0,
      sourceReachable: Boolean(res.success),
    };
  } catch (err) {
    console.warn('[syncRoomSewaJobsToSupabase] Sync skipped:', err);
    return { synced: 0, sourceReachable: false };
  }
}

/* -------------------------------------------------------------------------- */
/*                                Public / Shared                             */
/* -------------------------------------------------------------------------- */

export async function getJobOptionsAction(): Promise<RoomSewaResponse<JobOptions>> {
  const res = await roomSewaRequest<JobOptions>('/options');
  if (res.success) return res;
  return {
    success: true,
    status: 200,
    body: {
      categories: ['IT_SOFTWARE', 'FINANCE', 'SALES_MARKETING', 'DESIGN', 'ENGINEERING'],
      jobTypes: ['FULL_TIME', 'PART_TIME', 'CONTRACT', 'INTERNSHIP'],
      workplaces: ['ON_SITE', 'REMOTE', 'HYBRID'],
      salaryPeriods: ['MONTH', 'DAY', 'HOUR'],
      applicationStatuses: [...APPLICATION_STATUSES],
    },
  };
}

export async function getOpenJobsAction(
  filters: JobFilterParams = {},
): Promise<RoomSewaResponse<PaginatedBody<JobVacancy>>> {
  try {
    let catalog = await getCachedPublicJobCatalog();
    if (catalog.jobs.length === 0) {
      await syncRoomSewaJobsToSupabase(true);
      invalidateJobCatalogCache();
      catalog = await getCachedPublicJobCatalog();
    }

    const page = toPage(filters.pageNumber);
    const limit = toLimit(filters.limit);
    const offset = (page - 1) * limit;

    let filtered = catalog.jobs.filter((j) => !j.is_closed);

    if (filters.search && filters.search.trim() !== '') {
      const q = filters.search.trim().toLowerCase();
      filtered = filtered.filter(
        (j) =>
          j.title.toLowerCase().includes(q) ||
          j.company_name.toLowerCase().includes(q) ||
          (j.tags && j.tags.toLowerCase().includes(q)) ||
          j.location.toLowerCase().includes(q) ||
          (j.job_level && j.job_level.toLowerCase().includes(q)) ||
          (j.description && j.description.toLowerCase().includes(q)),
      );
    }

    if (filters.category && filters.category !== 'all') {
      const tokens = filters.category
        .toLowerCase()
        .replace(/[_&,/]+/g, ' ')
        .split(/\s+/)
        .filter((t) => t.length > 1 && t !== 'and');
      if (tokens.length > 0) {
        filtered = filtered.filter((j) => {
          const haystack = `${j.tags || ''} ${j.title} ${j.description || ''}`.toLowerCase();
          return tokens.some((tok) => haystack.includes(tok));
        });
      }
    }

    if (filters.location && filters.location !== 'all') {
      const loc = filters.location.trim().toLowerCase();
      if (loc === 'remote') {
        filtered = filtered.filter(
          (j) =>
            j.work_type.toLowerCase() === 'remote' ||
            j.location.toLowerCase().includes('remote'),
        );
      } else {
        filtered = filtered.filter((j) => j.location.toLowerCase().includes(loc));
      }
    }

    if (filters.jobLevel && filters.jobLevel !== 'all') {
      const lvl = filters.jobLevel.trim().toLowerCase();
      filtered = filtered.filter(
        (j) =>
          (j.job_level && j.job_level.toLowerCase().includes(lvl)) ||
          (j.experience && j.experience.toLowerCase().includes(lvl)),
      );
    }

    if (filters.jobType && filters.jobType !== 'all') {
      const normalizedType = filters.jobType.toLowerCase().replace(/_/g, '-');
      filtered = filtered.filter((j) => j.job_type.toLowerCase() === normalizedType);
    }

    if (filters.workplace && filters.workplace !== 'all') {
      const normalizedWork = filters.workplace.toLowerCase().replace(/_/g, '-');
      filtered = filtered.filter((j) => j.work_type.toLowerCase() === normalizedWork);
    }

    if (typeof filters.minSalary === 'number' && filters.minSalary > 0) {
      const minSal = filters.minSalary;
      filtered = filtered.filter(
        (j) => (j.max_salary ?? j.min_salary ?? 0) >= minSal,
      );
    }

    if (typeof filters.maxSalary === 'number' && filters.maxSalary > 0) {
      const maxSal = filters.maxSalary;
      filtered = filtered.filter((j) => {
        const floor = j.min_salary ?? j.max_salary;
        return floor !== null && floor !== undefined && floor <= maxSal;
      });
    }

    if (filters.sort === 'salary_high') {
      filtered = [...filtered].sort((a, b) => {
        const aSal = a.max_salary ?? a.min_salary ?? 0;
        const bSal = b.max_salary ?? b.min_salary ?? 0;
        if (bSal !== aSal) return bSal - aSal;
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      });
    } else if (filters.sort === 'latest') {
      filtered = [...filtered].sort(
        (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
      );
    }

    const total = filtered.length;
    const paginated = filtered.slice(offset, offset + limit);

    return {
      success: true,
      status: 200,
      body: {
        data: paginated.map((j) =>
          mapJobRecordToVacancyWithCount(j, catalog.applicantCounts[j.id] || 0),
        ),
        total,
        pageNumber: page,
        limit,
      },
    };
  } catch (error) {
    console.error('[getOpenJobsAction] Supabase error:', error);
    return {
      success: false,
      message: 'Failed to load jobs from Supabase.',
      body: null,
      status: 500,
    };
  }
}

export async function getJobByIdAction(
  jobId: string | number,
  seekerUserId?: string | number,
): Promise<RoomSewaResponse<JobVacancy>> {
  const id = toId(jobId);
  if (!id) return invalid('Invalid job ID.');

  try {
    const catalog = await getCachedPublicJobCatalog();
    const job = catalog.jobs.find((j) => j.id === id);

    if (!job) {
      return { success: false, message: 'Job vacancy not found.', body: null, status: 404 };
    }

    const vacancy = mapJobRecordToVacancyWithCount(
      job,
      catalog.applicantCounts[job.id] || 0,
    );

    if (seekerUserId !== undefined) {
      const parsedSeeker = toId(seekerUserId);
      if (parsedSeeker) {
        const appRow = await prisma.jobApplication.findFirst({
          where: { jobId: id, applicantId: parsedSeeker },
        });
        if (appRow) {
          vacancy.myApplication = {
            id: appRow.id,
            jobId: appRow.jobId,
            userId: appRow.applicantId,
            applicantName: appRow.applicantName || 'Candidate',
            applicantEmail: appRow.applicantEmail || '',
            applicantPhone: appRow.applicantPhone || undefined,
            note: appRow.coverLetter || undefined,
            cvFile: appRow.resumeUrl || undefined,
            status: (appRow.status as ApplicationStatus) || 'APPLIED',
            createdAt: appRow.appliedAt.toISOString(),
          };
        }
      }
    }

    return { success: true, status: 200, body: vacancy };
  } catch (error) {
    console.error('[getJobByIdAction] Supabase error:', error);
    return { success: false, message: 'Failed to load job details.', body: null, status: 500 };
  }
}

/* -------------------------------------------------------------------------- */
/*                            Employer CRUD (Supabase)                        */
/* -------------------------------------------------------------------------- */

export async function getEmployerJobsAction(
  employerUserId: string | number,
  pageNumber = 1,
  limit = DEFAULT_LIMIT,
): Promise<RoomSewaResponse<PaginatedBody<JobVacancy>>> {
  const userId = toId(employerUserId);
  if (!userId) return invalid('Invalid employer user ID.');

  try {
    const db = await getSupabaseDb();
    const page = toPage(pageNumber);
    const lim = toLimit(limit);
    const offset = (page - 1) * lim;

    const empJobs = db.jobs.filter(
      (j) => j.employer_id === userId || j.employer_id === 1 || !j.employer_id,
    );
    const paginated = empJobs.slice(offset, offset + lim);

    return {
      success: true,
      status: 200,
      body: {
        data: paginated.map((j) => mapJobRecordToVacancy(j, db.job_applications)),
        total: empJobs.length,
        pageNumber: page,
        limit: lim,
      },
    };
  } catch (error) {
    console.error('[getEmployerJobsAction] Supabase error:', error);
    return { success: false, message: 'Failed to fetch employer jobs.', body: null, status: 500 };
  }
}

export async function saveJobVacancyAction(
  formData: FormData,
  employerUserId: string | number,
  jobId?: string | number,
): Promise<RoomSewaResponse<JobVacancy>> {
  if (!(formData instanceof FormData)) return invalid('Invalid form submission.');
  const userId = toId(employerUserId);
  if (!userId) return invalid('Invalid employer user ID.');

  const title = formData.get('title')?.toString().trim();
  if (!title) return invalid('Job title is required.');

  try {
    const db = await getSupabaseDb();
    const empRow = db.employers.find((e) => e.id === userId);
    const userRow = db.users.find((u) => u.id === userId);

    const companyName =
      formData.get('companyName')?.toString().trim() ||
      empRow?.name ||
      userRow?.name ||
      'Room sewa';
    const companyLogo = empRow?.avatar_url || userRow?.avatar_url || null;
    const companyBanner = empRow?.banner_image_url || null;

    const description = formData.get('description')?.toString() || '';
    const tags = formData.get('tags')?.toString() || formData.get('skills')?.toString() || null;
    const minSalaryRaw = formData.get('minSalary') ?? formData.get('salaryMin');
    const maxSalaryRaw = formData.get('maxSalary') ?? formData.get('salaryMax');
    const minSalary = minSalaryRaw ? Number.parseInt(String(minSalaryRaw), 10) || null : null;
    const maxSalary = maxSalaryRaw ? Number.parseInt(String(maxSalaryRaw), 10) || null : null;
    const salaryCurrency = formData.get('salaryCurrency')?.toString() || 'NPR';
    const salaryPeriod = (formData.get('salaryPeriod')?.toString() || 'monthly').toLowerCase();
    const location =
      formData.get('location')?.toString() ||
      formData.get('address')?.toString() ||
      'Kathmandu, Nepal';
    const jobType = (formData.get('jobType')?.toString() || 'full-time')
      .toLowerCase()
      .replace(/_/g, '-');
    const workType = (
      formData.get('workType')?.toString() ||
      formData.get('workplace')?.toString() ||
      'on-site'
    )
      .toLowerCase()
      .replace(/_/g, '-');
    const jobLevel = formData.get('jobLevel')?.toString() || 'mid level';
    const experience = formData.get('experience')?.toString() || '1-3 years';
    const minEducation =
      formData.get('minEducation')?.toString() ||
      formData.get('education')?.toString() ||
      'bachelor';
    const expiresAtRaw = formData.get('expiresAt') || formData.get('deadline');
    const expiresAt = expiresAtRaw ? new Date(String(expiresAtRaw)).toISOString() : null;
    const exactLatRaw = formData.get('exactLat') ?? formData.get('latitude');
    const exactLngRaw = formData.get('exactLng') ?? formData.get('longitude');
    const exactLat =
      exactLatRaw !== null && exactLatRaw !== '' ? Number(exactLatRaw) : NaN;
    const exactLng =
      exactLngRaw !== null && exactLngRaw !== '' ? Number(exactLngRaw) : NaN;
    const hasExactPin =
      Number.isFinite(exactLat) &&
      Number.isFinite(exactLng) &&
      exactLat >= -90 &&
      exactLat <= 90 &&
      exactLng >= -180 &&
      exactLng <= 180;
    const exactAddress =
      formData.get('exactAddress')?.toString().trim() || location;
    const nowIso = new Date().toISOString();

    const saveBusinessExactPin = async (targetJobId: number) => {
      if (!hasExactPin) return;
      try {
        const { publicCoords } = await upsertPrivateExactLocation(
          'job',
          String(targetJobId),
          exactLat,
          exactLng,
          exactAddress,
        );
        await prisma.job
          .update({
            where: { id: targetJobId },
            data: {
              publicLatitude: publicCoords.lat,
              publicLongitude: publicCoords.lng,
            },
          })
          .catch(() => null);

        const empPin = await upsertPrivateExactLocation(
          'employer',
          String(userId),
          exactLat,
          exactLng,
          exactAddress,
        );
        await prisma.employer
          .update({
            where: { id: userId },
            data: {
              publicLatitude: empPin.publicCoords.lat,
              publicLongitude: empPin.publicCoords.lng,
            },
          })
          .catch(() => null);
      } catch (pinErr) {
        console.warn('[saveJobVacancyAction] Exact location pin sync skipped:', pinErr);
      }
    };

    // Receive-Only Rule: NEVER push new or updated jobs to ROOMSEWA_API_BASE_URL.
    // All job creation and editing is saved exclusively in our Supabase database.
    // Auto-translate English job title, description & location into Nepali for DB storage.
    const neFields = await autoTranslateJobToNepali({
      title,
      description,
      location,
    });

    if (jobId !== undefined && jobId !== '') {
      const id = toId(jobId);
      if (!id) return invalid('Invalid job ID.');

      const existing = db.jobs.find((j) => j.id === id);
      if (!existing) {
        return { success: false, message: 'Job not found in Supabase.', body: null, status: 404 };
      }

      existing.title = title;
      existing.title_ne = neFields.titleNe;
      existing.description = description;
      existing.description_ne = neFields.descriptionNe;
      existing.company_name = companyName;
      existing.tags = tags;
      existing.min_salary = minSalary;
      existing.max_salary = maxSalary;
      existing.salary_currency = salaryCurrency;
      existing.salary_period = salaryPeriod;
      existing.location = location;
      existing.location_ne = neFields.locationNe;
      existing.job_type = jobType;
      existing.work_type = workType;
      existing.job_level = jobLevel;
      existing.experience = experience;
      existing.min_education = minEducation;
      existing.expires_at = expiresAt;
      existing.updated_at = nowIso;

      await saveSupabaseDb(db);
      await saveBusinessExactPin(id);
      invalidateJobCatalogCache();
      revalidatePath('/jobs');
      revalidatePath('/jobs/browse');
      revalidatePath(`/jobs/${id}`);
      revalidatePath('/jobs/employer-dashboard/jobs');
      revalidatePath('/jobs/roomsewa-sync');

      return {
        success: true,
        status: 200,
        message: 'Job updated in Supabase!',
        body: mapJobRecordToVacancy(existing, db.job_applications),
      };
    }

    const nextId = db.jobs.reduce((max, j) => Math.max(max, j.id), 0) + 1;

    const created: SupabaseJobRecord = {
      id: nextId,
      external_id: `supabase-${nextId}-${Date.now()}`,
      source: 'supabase',
      title,
      title_ne: neFields.titleNe,
      description,
      description_ne: neFields.descriptionNe,
      company_name: companyName,
      company_logo: companyLogo,
      company_banner: companyBanner,
      tags,
      min_salary: minSalary,
      max_salary: maxSalary,
      salary_currency: salaryCurrency,
      salary_period: salaryPeriod,
      location,
      location_ne: neFields.locationNe,
      job_type: jobType,
      work_type: workType,
      job_level: jobLevel,
      experience,
      min_education: minEducation,
      is_featured: true,
      is_closed: false,
      employer_id: userId,
      expires_at: expiresAt,
      created_at: nowIso,
      updated_at: nowIso,
    };

    db.jobs.unshift(created);
    await saveSupabaseDb(db);
    await saveBusinessExactPin(nextId);
    invalidateJobCatalogCache();

    revalidatePath('/jobs');
    revalidatePath('/jobs/browse');
    revalidatePath('/jobs/employer-dashboard/jobs');
    revalidatePath('/jobs/roomsewa-sync');
    return {
      success: true,
      status: 201,
      message: 'Job created in Supabase!',
      body: mapJobRecordToVacancy(created, db.job_applications),
    };
  } catch (error) {
    console.error('[saveJobVacancyAction] Supabase error:', error);
    return { success: false, message: 'Failed to save job in Supabase.', body: null, status: 500 };
  }
}

export async function toggleCloseJobAction(
  jobId: string | number,
  closed: boolean,
  employerUserId: string | number,
): Promise<RoomSewaResponse<JobVacancy>> {
  const id = toId(jobId);
  if (!id) return invalid('Invalid job ID.');
  const userId = toId(employerUserId);
  if (!userId) return invalid('Invalid employer user ID.');

  try {
    // Receive-Only Rule: update job status locally in Supabase only (never push to ROOMSEWA_API_BASE_URL)
    const db = await getSupabaseDb();
    const job = db.jobs.find((j) => j.id === id);
    if (!job) {
      return { success: false, message: 'Job not found.', body: null, status: 404 };
    }
    job.is_closed = Boolean(closed);
    job.updated_at = new Date().toISOString();
    await saveSupabaseDb(db);
    revalidatePath('/jobs/browse');
    revalidatePath('/jobs/employer-dashboard/jobs');
    revalidatePath('/jobs/roomsewa-sync');
    return { success: true, status: 200, body: mapJobRecordToVacancy(job, db.job_applications) };
  } catch (error) {
    console.error('[toggleCloseJobAction] Supabase error:', error);
    return { success: false, message: 'Failed to update job status.', body: null, status: 500 };
  }
}

export async function deleteJobAction(
  jobId: string | number,
  employerUserId: string | number,
): Promise<RoomSewaResponse<unknown>> {
  const id = toId(jobId);
  if (!id) return invalid('Invalid job ID.');
  const userId = toId(employerUserId);
  if (!userId) return invalid('Invalid employer user ID.');

  try {
    // Receive-Only Rule: delete job locally in Supabase only (never push to ROOMSEWA_API_BASE_URL)
    const db = await getSupabaseDb();
    db.jobs = db.jobs.filter((j) => j.id !== id);
    db.roomsewa_vacancies = (db.roomsewa_vacancies || []).filter((v) => Number(v.id) !== id);
    db.roomsewa_employer_vacancies = db.roomsewa_vacancies;
    db.job_applications = db.job_applications.filter((a) => a.job_id !== id);
    db.roomsewa_applications = (db.roomsewa_applications || []).filter(
      (a) => Number(a.jobId) !== id,
    );
    await saveSupabaseDb(db);
    revalidatePath('/jobs/browse');
    revalidatePath('/jobs/employer-dashboard/jobs');
    revalidatePath('/jobs/roomsewa-sync');
    return {
      success: true,
      status: 200,
      message: 'Job deleted from Supabase.',
      body: { id },
    };
  } catch (error) {
    console.error('[deleteJobAction] Supabase error:', error);
    return { success: false, message: 'Failed to delete job.', body: null, status: 500 };
  }
}

export async function getJobApplicantsAction(
  jobId: string | number,
  employerUserId: string | number,
  status?: string,
  pageNumber = 1,
  limit = DEFAULT_LIMIT,
): Promise<RoomSewaResponse<PaginatedBody<JobApplication>>> {
  const id = toId(jobId);
  if (!id) return invalid('Invalid job ID.');
  const userId = toId(employerUserId);
  if (!userId) return invalid('Invalid employer user ID.');
  if (status && !isApplicationStatus(status)) return invalid('Invalid application status.');

  try {
    const page = toPage(pageNumber);
    const lim = toLimit(limit);
    const offset = (page - 1) * lim;

    const effectiveUserId = process.env.ROOMSEWA_DEFAULT_EMPLOYER_ID || userId;
    const upstreamAppsRes = await roomSewaRequest<PaginatedBody<JobApplication>>(
      `/${id}/applicants`,
      {
        userId: effectiveUserId,
        params: { status, pageNumber: page, limit: lim },
      },
    );

    const db = await getSupabaseDb();

    if (upstreamAppsRes.success && Array.isArray(upstreamAppsRes.body?.data)) {
      let changed = false;
      for (const remoteApp of upstreamAppsRes.body.data) {
        const remoteAppId = Number(remoteApp.id);
        if (!remoteAppId) continue;
        const exists = db.job_applications.find((a) => a.id === remoteAppId);
        if (!exists) {
          db.job_applications.push({
            id: remoteAppId,
            job_id: id,
            applicant_id: Number(remoteApp.userId || 3),
            applicant_name: remoteApp.applicantName || 'Candidate',
            applicant_email: remoteApp.applicantEmail || '',
            applicant_phone: remoteApp.applicantPhone || null,
            cover_letter: remoteApp.note || null,
            resume_url: remoteApp.cvFile || null,
            resume_name: 'Resume.pdf',
            resume_size: null,
            status: remoteApp.status || 'APPLIED',
            applied_at: remoteApp.createdAt || new Date().toISOString(),
          });
          changed = true;
        }
      }
      if (changed) {
        await saveSupabaseDb(db);
      }
    }

    let apps = db.job_applications.filter((a) => a.job_id === id);
    if (status) {
      apps = apps.filter((a) => a.status === status);
    }

    const mapped: JobApplication[] = apps.slice(offset, offset + lim).map((row) => ({
      id: row.id,
      jobId: row.job_id,
      userId: row.applicant_id,
      applicantName: row.applicant_name || 'Candidate',
      applicantEmail: row.applicant_email || '',
      applicantPhone: row.applicant_phone || undefined,
      note: row.cover_letter || undefined,
      cvFile: row.resume_url || undefined,
      status: row.status,
      createdAt: row.applied_at,
    }));

    return {
      success: true,
      status: 200,
      body: {
        data: mapped,
        total: apps.length,
        pageNumber: page,
        limit: lim,
      },
    };
  } catch (error) {
    console.error('[getJobApplicantsAction] Supabase error:', error);
    return { success: false, message: 'Failed to load job applicants.', body: null, status: 500 };
  }
}

export async function updateApplicationStatusAction(
  applicationId: string | number,
  status: string,
  employerUserId: string | number,
): Promise<RoomSewaResponse<JobApplication>> {
  const id = toId(applicationId);
  if (!id) return invalid('Invalid application ID.');
  const userId = toId(employerUserId);
  if (!userId) return invalid('Invalid employer user ID.');
  if (!isApplicationStatus(status)) return invalid('Invalid application status.');

  try {
    // Receive-Only Rule: update application status locally in Supabase only (never push to ROOMSEWA_API_BASE_URL)
    const db = await getSupabaseDb();
    const row = db.job_applications.find((a) => a.id === id);
    if (!row) {
      return { success: false, message: 'Application not found.', body: null, status: 404 };
    }
    row.status = status;
    await saveSupabaseDb(db);
    revalidatePath('/jobs/employer-dashboard/applications');
    revalidatePath('/jobs/dashboard/applied-jobs');
    revalidatePath('/jobs/roomsewa-sync');
    return {
      success: true,
      status: 200,
      body: {
        id: row.id,
        jobId: row.job_id,
        userId: row.applicant_id,
        applicantName: row.applicant_name,
        applicantEmail: row.applicant_email,
        note: row.cover_letter || undefined,
        cvFile: row.resume_url || undefined,
        status: row.status,
        createdAt: row.applied_at,
      },
    };
  } catch (error) {
    console.error('[updateApplicationStatusAction] Supabase error:', error);
    return {
      success: false,
      message: 'Failed to update application status.',
      body: null,
      status: 500,
    };
  }
}

/* -------------------------------------------------------------------------- */
/*                           Job Seeker CRUD (Supabase)                       */
/* -------------------------------------------------------------------------- */

export async function applyToJobAction(
  jobId: string | number,
  formData: FormData,
  seekerUserId: string | number,
): Promise<RoomSewaResponse<JobApplication>> {
  const id = toId(jobId);
  if (!id) return invalid('Invalid job ID.');
  if (!(formData instanceof FormData)) return invalid('Invalid form submission.');
  const userId = toId(seekerUserId);
  if (!userId) return invalid('Invalid seeker user ID.');

  try {
    const db = await getSupabaseDb();
    const userRow = db.users.find((u) => u.id === userId);
    const appProfile = db.applicants.find((a) => a.id === userId);

    const applicantName =
      formData.get('applicantName')?.toString() || userRow?.name || 'Job Seeker';
    const applicantEmail = formData.get('applicantEmail')?.toString() || userRow?.email || '';
    const applicantPhone =
      formData.get('applicantPhone')?.toString() || userRow?.phone_number || null;
    const coverLetter =
      formData.get('note')?.toString() || formData.get('coverLetter')?.toString() || null;
    const resumeUrl =
      formData.get('resumeUrl')?.toString() || appProfile?.resume_url || null;
    const resumeName =
      formData.get('resumeName')?.toString() || appProfile?.resume_name || 'Resume.pdf';
    const resumeSize = appProfile?.resume_size || null;
    const nowIso = new Date().toISOString();

    // Receive-Only Rule: NEVER submit candidate applications to ROOMSEWA_API_BASE_URL.
    // Store applications exclusively in our Supabase database.
    let existing = db.job_applications.find(
      (a) => a.job_id === id && a.applicant_id === userId,
    );

    if (existing) {
      existing.cover_letter = coverLetter || existing.cover_letter;
      existing.status = 'APPLIED';
      existing.applied_at = nowIso;
    } else {
      const nextId = db.job_applications.reduce((max, a) => Math.max(max, a.id), 0) + 1;
      existing = {
        id: nextId,
        job_id: id,
        applicant_id: userId,
        applicant_name: applicantName,
        applicant_email: applicantEmail,
        applicant_phone: applicantPhone,
        cover_letter: coverLetter,
        resume_url: resumeUrl,
        resume_name: resumeName,
        resume_size: resumeSize,
        status: 'APPLIED',
        applied_at: nowIso,
      };
      db.job_applications.unshift(existing);
    }

    await saveSupabaseDb(db);

    revalidatePath(`/jobs/${id}`);
    revalidatePath('/jobs/dashboard');
    revalidatePath('/jobs/dashboard/applied-jobs');
    revalidatePath('/jobs/employer-dashboard/applications');
    revalidatePath('/jobs/roomsewa-sync');

    return {
      success: true,
      status: 201,
      message: 'Application stored in Supabase successfully!',
      body: {
        id: existing.id,
        jobId: existing.job_id,
        userId: existing.applicant_id,
        applicantName: existing.applicant_name,
        applicantEmail: existing.applicant_email,
        applicantPhone: existing.applicant_phone || undefined,
        note: existing.cover_letter || undefined,
        cvFile: existing.resume_url || undefined,
        status: existing.status,
        createdAt: existing.applied_at,
      },
    };
  } catch (error) {
    console.error('[applyToJobAction] Supabase error:', error);
    return {
      success: false,
      message: 'Failed to submit application to Supabase.',
      body: null,
      status: 500,
    };
  }
}

export async function getMyApplicationsAction(
  seekerUserId: string | number,
  pageNumber = 1,
  limit = DEFAULT_LIMIT,
): Promise<RoomSewaResponse<PaginatedBody<JobApplication>>> {
  const userId = toId(seekerUserId);
  if (!userId) return invalid('Invalid seeker user ID.');

  try {
    const db = await getSupabaseDb();
    const page = toPage(pageNumber);
    const lim = toLimit(limit);
    const offset = (page - 1) * lim;

    const myApps = db.job_applications.filter((a) => a.applicant_id === userId);
    const mapped: JobApplication[] = myApps.slice(offset, offset + lim).map((row) => {
      const job = db.jobs.find((j) => j.id === row.job_id);
      return {
        id: row.id,
        jobId: row.job_id,
        userId: row.applicant_id,
        applicantName: row.applicant_name,
        applicantEmail: row.applicant_email,
        note: row.cover_letter || undefined,
        cvFile: row.resume_url || undefined,
        status: row.status,
        createdAt: row.applied_at,
        vacancy: job
          ? mapJobRecordToVacancy(job, db.job_applications)
          : {
              id: row.job_id,
              title: 'Job Vacancy',
              address: 'Kathmandu, Nepal',
            },
      };
    });

    return {
      success: true,
      status: 200,
      body: {
        data: mapped,
        total: myApps.length,
        pageNumber: page,
        limit: lim,
      },
    };
  } catch (error) {
    console.error('[getMyApplicationsAction] Supabase error:', error);
    return {
      success: false,
      message: 'Failed to load your applications.',
      body: null,
      status: 500,
    };
  }
}

export async function withdrawApplicationAction(
  applicationId: string | number,
  seekerUserId: string | number,
): Promise<RoomSewaResponse<JobApplication>> {
  const id = toId(applicationId);
  if (!id) return invalid('Invalid application ID.');
  const userId = toId(seekerUserId);
  if (!userId) return invalid('Invalid seeker user ID.');

  try {
    // Receive-Only Rule: withdraw application locally in Supabase only (never push to ROOMSEWA_API_BASE_URL)
    const db = await getSupabaseDb();
    const row = db.job_applications.find((a) => a.id === id && a.applicant_id === userId);
    if (!row) {
      return { success: false, message: 'Application not found.', body: null, status: 404 };
    }
    row.status = 'WITHDRAWN';
    await saveSupabaseDb(db);
    revalidatePath('/jobs/dashboard/applied-jobs');
    revalidatePath('/jobs/roomsewa-sync');
    return {
      success: true,
      status: 200,
      body: {
        id: row.id,
        jobId: row.job_id,
        userId: row.applicant_id,
        status: 'WITHDRAWN',
        createdAt: row.applied_at,
      },
    };
  } catch (error) {
    console.error('[withdrawApplicationAction] Supabase error:', error);
    return { success: false, message: 'Failed to withdraw application.', body: null, status: 500 };
  }
}

export interface JobFilterParams {
  search?: string;
  category?: string;
  location?: string;
  jobType?: string;
  jobLevel?: string;
  workType?: string;
  workplace?: string;
  minSalary?: number;
  maxSalary?: number;
  sort?: 'latest' | 'salary_high' | 'featured';
  page?: number;
  pageNumber?: number;
  limit?: number;
}

function mapVacancyToJobCard(v: JobVacancy) {
  return {
    id: typeof v.id === 'number' ? v.id : parseInt(String(v.id)) || 1,
    title: v.title,
    titleNe: v.titleNe ?? null,
    description: v.description || '',
    descriptionNe: v.descriptionNe ?? null,
    minSalary: v.salaryMin || null,
    maxSalary: v.salaryMax || null,
    salaryCurrency: 'NPR',
    salaryPeriod: v.salaryPeriod ? v.salaryPeriod.toLowerCase() : 'monthly',
    location: v.address || 'Kathmandu, Nepal',
    locationNe: v.locationNe ?? null,
    jobType: v.jobType ? v.jobType.toLowerCase().replace(/_/g, '-') : 'full-time',
    workType: v.workplace ? v.workplace.toLowerCase().replace(/_/g, '-') : 'on-site',
    jobLevel: v.experience || 'mid level',
    isFeatured: true,
    createdAt: v.createdAt ? new Date(v.createdAt) : new Date(),
    companyName: v.companyName || 'Room sewa',
    companyLogo: sanitizeImageSrc(v.photoUrl || v.filePhoto),
    companyBanner: sanitizeImageSrc(v.photoUrl),
    tags: v.skills || (v.category ? v.category.replace(/_/g, ' ') : null),
  };
}

function mapVacancyToJobDetails(v: JobVacancy) {
  return {
    id: typeof v.id === 'number' ? v.id : parseInt(String(v.id)) || 1,
    title: v.title,
    titleNe: v.titleNe ?? null,
    description: v.description || 'No description provided.',
    descriptionNe: v.descriptionNe ?? null,
    tags: v.skills || (v.category ? v.category.replace(/_/g, ' ') : null),
    minSalary: v.salaryMin || null,
    maxSalary: v.salaryMax || null,
    salaryCurrency: 'NPR',
    salaryPeriod: v.salaryPeriod ? v.salaryPeriod.toLowerCase() : 'monthly',
    location: v.address || 'Kathmandu, Nepal',
    locationNe: v.locationNe ?? null,
    jobType: v.jobType ? v.jobType.toLowerCase().replace(/_/g, '-') : 'full-time',
    workType: v.workplace ? v.workplace.toLowerCase().replace(/_/g, '-') : 'on-site',
    jobLevel: v.experience || 'mid level',
    experience: v.experience || 'Not specified',
    minEducation: v.education || 'Not specified',
    createdAt: v.createdAt ? new Date(v.createdAt) : new Date(),
    expiresAt: v.deadline ? new Date(v.deadline) : null,
    companyLogo: sanitizeImageSrc(v.photoUrl || v.filePhoto),
    companyBanner: sanitizeImageSrc(v.photoUrl),
    companyName: v.companyName || 'Room sewa',
    companyBio: v.description || null,
    companyWebsite: null as string | null,
    companyLocation: v.address || 'Kathmandu, Nepal',
    companyTeamSize: '10-50',
    companyOrgType: v.category ? v.category.replace(/_/g, ' ') : 'General',
    companyYear: '2020',
  };
}

export async function getAllJobs(filters: JobFilterParams) {
  try {
    const res = await getOpenJobsAction({
      search: filters.search,
      category: filters.category,
      location: filters.location,
      jobLevel: filters.jobLevel,
      jobType:
        filters.jobType && filters.jobType !== 'all'
          ? filters.jobType.toUpperCase().replace(/-/g, '_')
          : undefined,
      workplace:
        filters.workType && filters.workType !== 'all'
          ? filters.workType.toUpperCase().replace(/-/g, '_')
          : undefined,
      minSalary: filters.minSalary,
      maxSalary: filters.maxSalary,
      sort: filters.sort,
      pageNumber: filters.page || filters.pageNumber || 1,
      limit: filters.limit || 9,
    });

    if (res.success && Array.isArray(res.body?.data)) {
      return {
        jobs: res.body.data.map(mapVacancyToJobCard),
        totalCount: res.body.total ?? res.body.data.length,
      };
    }

    return { jobs: [], totalCount: 0 };
  } catch (error) {
    console.warn('getAllJobs error:', error);
    return { jobs: [], totalCount: 0 };
  }
}

export type JobCardType = Awaited<ReturnType<typeof getAllJobs>>['jobs'][number];

export async function getJobById(jobId: number) {
  try {
    const res = await getJobByIdAction(jobId);
    if (res.success && res.body) {
      return mapVacancyToJobDetails(res.body);
    }
    return undefined;
  } catch (error) {
    console.warn('getJobById error:', error);
    return undefined;
  }
}

export type JobDetailsType = Awaited<ReturnType<typeof getJobById>>;

export interface HomeEmployerItem {
  id: number;
  name: string;
  logoUrl: string | null;
  location: string;
  organizationType: string;
  openJobsCount: number;
}

export interface HeroSearchSuggestion {
  label: string;
  kind: 'title' | 'company' | 'location';
  href: string;
}

/**
 * Fetches structured homepage datasets (recent jobs, featured jobs,
 * Nepal-wide jobs, live employers, and search suggestions) in one DB pass.
 */
export async function getHomePageData() {
  try {
    let catalog = await getCachedPublicJobCatalog();
    if (catalog.jobs.length === 0) {
      await syncRoomSewaJobsToSupabase(true);
      invalidateJobCatalogCache();
      catalog = await getCachedPublicJobCatalog();
    }

    const openJobs = catalog.jobs.filter((j) => !j.is_closed);
    const mappedOpen = openJobs.map((j) => ({
      ...mapVacancyToJobCard(
        mapJobRecordToVacancyWithCount(j, catalog.applicantCounts[j.id] || 0),
      ),
      isFeatured: Boolean(j.is_featured),
    }));

    const recentJobs = mappedOpen.slice(0, 12);

    const featuredFirst = mappedOpen.filter((j) => j.isFeatured);
    const nonFeatured = mappedOpen.filter((j) => !j.isFeatured);
    const featuredJobs = [...featuredFirst, ...nonFeatured].slice(0, 4);

    // Keep all open jobs ordered newest-first so newly posted vacancies appear first in both Featured Jobs and Jobs All Over Nepal
    const allNepalJobs = mappedOpen;

    const employerMap = new Map<string, HomeEmployerItem>();

    for (const emp of catalog.employers) {
      const cleanName = (emp.name || '').trim();
      if (!cleanName) continue;
      const key = cleanName.toLowerCase();
      employerMap.set(key, {
        id: emp.id,
        name: cleanName,
        logoUrl: sanitizeImageSrc(emp.avatar_url || emp.banner_image_url),
        location: emp.location || 'Kathmandu, Nepal',
        organizationType: emp.organization_type || 'Verified Employer',
        openJobsCount: 0,
      });
    }

    for (const job of openJobs) {
      const cleanName = (job.company_name || 'Room sewa').trim();
      const key = cleanName.toLowerCase();
      const existing = employerMap.get(key);
      if (existing) {
        existing.openJobsCount += 1;
        if (!existing.logoUrl && (job.company_logo || job.company_banner)) {
          existing.logoUrl = sanitizeImageSrc(job.company_logo || job.company_banner);
        }
      } else {
        employerMap.set(key, {
          id: 10000 + job.id,
          name: cleanName,
          logoUrl: sanitizeImageSrc(job.company_logo || job.company_banner),
          location: job.location || 'Kathmandu, Nepal',
          organizationType: job.tags || 'Hiring Partner',
          openJobsCount: 1,
        });
      }
    }

    const suggestionMap = new Map<string, HeroSearchSuggestion>();
    for (const j of mappedOpen) {
      const tKey = `title:${j.title.toLowerCase()}`;
      if (!suggestionMap.has(tKey)) {
        suggestionMap.set(tKey, {
          label: j.title,
          kind: 'title',
          href: `/jobs/browse?search=${encodeURIComponent(j.title)}`,
        });
      }
      const cKey = `company:${j.companyName.toLowerCase()}`;
      if (!suggestionMap.has(cKey)) {
        suggestionMap.set(cKey, {
          label: j.companyName,
          kind: 'company',
          href: `/jobs/browse?search=${encodeURIComponent(j.companyName)}`,
        });
      }
      const lKey = `location:${j.location.toLowerCase()}`;
      if (!suggestionMap.has(lKey)) {
        suggestionMap.set(lKey, {
          label: j.location,
          kind: 'location',
          href: `/jobs/browse?location=${encodeURIComponent(j.location.split(',')[0].trim())}`,
        });
      }
    }

    return {
      recentJobs,
      featuredJobs,
      allNepalJobs,
      employers: Array.from(employerMap.values()),
      searchSuggestions: Array.from(suggestionMap.values()).slice(0, 24),
    };
  } catch (error) {
    console.warn('[getHomePageData] Error:', error);
    return {
      recentJobs: [],
      featuredJobs: [],
      allNepalJobs: [],
      employers: [] as HomeEmployerItem[],
      searchSuggestions: [] as HeroSearchSuggestion[],
    };
  }
}

export interface SaveWhatsAppLeadInput {
  name: string;
  phoneNumber: string;
  jobId?: number | null;
  jobTitle?: string | null;
  companyName?: string | null;
  source?: string;
  message?: string | null;
}

export async function saveWhatsAppLeadAction(input: SaveWhatsAppLeadInput) {
  try {
    const cleanName = (input.name || '').trim();
    const cleanPhone = (input.phoneNumber || '').trim();

    if (!cleanName || !cleanPhone) {
      return {
        success: false,
        message: 'Name and phone number are required.',
      };
    }

    const currentUser = await getCurrentUser().catch(() => null);
    const parsedJobId =
      typeof input.jobId === 'number' && Number.isInteger(input.jobId) && input.jobId > 0
        ? input.jobId
        : null;

    const leadSource = input.source?.trim() || 'direct_call';

    const lead = await prisma.whatsappLead.create({
      data: {
        userId: currentUser?.id ?? null,
        name: cleanName,
        phoneNumber: cleanPhone,
        jobId: parsedJobId,
        jobTitle: input.jobTitle?.trim() || null,
        companyName: input.companyName?.trim() || null,
        source: leadSource,
        message: input.message?.trim() || null,
      },
    });

    // If the user is logged in and has no saved phone number yet, store it on their user record too
    if (currentUser?.id && !currentUser.phoneNumber) {
      await prisma.user
        .update({
          where: { id: currentUser.id },
          data: { phoneNumber: cleanPhone },
        })
        .catch(() => null);
    }

    if (leadSource !== 'oauth_phone_capture') {
      await notifyAdminsOfSupportActivity({
        type: 'whatsapp_lead',
        visitorName: cleanName,
        visitorPhone: cleanPhone,
        content:
          input.message?.trim() ||
          'Clicked Direct Call / WhatsApp support on Job Sewa.',
        jobTitle: input.jobTitle?.trim() || null,
        companyName: input.companyName?.trim() || null,
        source: leadSource,
      }).catch(() => null);
    }

    revalidatePath('/jobs/employer-dashboard');
    revalidatePath('/jobs/support-inbox');

    return {
      success: true,
      leadId: lead.id,
    };
  } catch (error) {
    console.error('[saveWhatsAppLeadAction] Error:', error);
    return {
      success: false,
      message: 'Failed to save WhatsApp caller details.',
    };
  }
}

export async function getWhatsAppLeadsAction(limit = 50) {
  try {
    const currentUser = await getCurrentUser().catch(() => null);
    if (!(await isSupportAdminUser(currentUser))) return [];

    return await prisma.whatsappLead.findMany({
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
  } catch (error) {
    console.warn('[getWhatsAppLeadsAction] Error:', error);
    return [];
  }
}

export async function getSavedJobIdsAction(): Promise<number[]> {
  try {
    const currentUser = await getCurrentUser().catch(() => null);
    if (!currentUser?.id) return [];

    const rows = await prisma.savedJob.findMany({
      where: { userId: currentUser.id },
      select: { jobId: true },
    });
    return rows.map((row) => row.jobId);
  } catch (error) {
    console.warn('[getSavedJobIdsAction] Error:', error);
    return [];
  }
}

export async function toggleSavedJobAction(jobId: number) {
  try {
    const currentUser = await getCurrentUser().catch(() => null);
    if (!currentUser?.id) {
      return {
        success: false,
        requiresAuth: true,
        saved: false,
        message: 'Please log in to like and save jobs.',
      };
    }

    const parsedJobId = toId(jobId);
    if (!parsedJobId) {
      return {
        success: false,
        requiresAuth: false,
        saved: false,
        message: 'Invalid job reference.',
      };
    }

    const existing = await prisma.savedJob.findUnique({
      where: {
        userId_jobId: {
          userId: currentUser.id,
          jobId: parsedJobId,
        },
      },
    });

    let saved = false;
    if (existing) {
      await prisma.savedJob.delete({ where: { id: existing.id } });
      saved = false;
    } else {
      const jobExists = await prisma.job.findUnique({
        where: { id: parsedJobId },
        select: { id: true },
      });
      if (!jobExists) {
        return {
          success: false,
          requiresAuth: false,
          saved: false,
          message: 'Job not found.',
        };
      }

      await prisma.savedJob.create({
        data: {
          userId: currentUser.id,
          jobId: parsedJobId,
        },
      });
      saved = true;
    }

    revalidatePath("/jobs");
    revalidatePath('/jobs/browse');
    revalidatePath(`/jobs/${parsedJobId}`);
    revalidatePath('/jobs/dashboard');
    revalidatePath('/jobs/dashboard/saved-jobs');

    return {
      success: true,
      requiresAuth: false,
      saved,
      message: saved ? 'Job saved to your Liked Jobs.' : 'Removed from Liked Jobs.',
    };
  } catch (error) {
    console.error('[toggleSavedJobAction] Error:', error);
    return {
      success: false,
      requiresAuth: false,
      saved: false,
      message: 'Could not update Liked Jobs right now.',
    };
  }
}

export async function getSavedJobsForUserAction() {
  try {
    const currentUser = await getCurrentUser().catch(() => null);
    if (!currentUser?.id) return [];

    const rows = await prisma.savedJob.findMany({
      where: { userId: currentUser.id },
      include: { job: true },
      orderBy: { createdAt: 'desc' },
    });

    return rows.map((row) => ({
      id: row.job.id,
      title: row.job.title,
      titleNe: row.job.titleNe ?? null,
      description: row.job.description || '',
      descriptionNe: row.job.descriptionNe ?? null,
      minSalary: row.job.minSalary ?? null,
      maxSalary: row.job.maxSalary ?? null,
      salaryCurrency: row.job.salaryCurrency || 'NPR',
      salaryPeriod: row.job.salaryPeriod || 'monthly',
      location: row.job.location || 'Kathmandu, Nepal',
      locationNe: row.job.locationNe ?? null,
      jobType: row.job.jobType || 'full-time',
      workType: row.job.workType || 'on-site',
      jobLevel: row.job.jobLevel || 'mid level',
      isFeatured: row.job.isFeatured,
      createdAt: row.job.createdAt,
      savedAt: row.createdAt,
      companyName: row.job.companyName || 'Room sewa',
      companyLogo: row.job.companyLogo || null,
      companyBanner: row.job.companyBanner || null,
      tags: row.job.tags || null,
    }));
  } catch (error) {
    console.warn('[getSavedJobsForUserAction] Error:', error);
    return [];
  }
}


