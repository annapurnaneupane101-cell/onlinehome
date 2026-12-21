import crypto from "node:crypto";
import { prisma } from "@onlinehome/db";
import { pickLocalized } from "@onlinehome/i18n";
import type {
  ApplicantProfileDto,
  ApplicantProfileInput,
  ApplicationStatus,
  ApplyJobInput,
  CreateJobInput,
  JobApplicationDto,
  JobDto,
  JobQueryInput,
  Locale,
  UpdateJobInput,
} from "@onlinehome/schemas";
import { AppError } from "../errors";
import { assertCapability, enableSelfServiceCapability, type AuthContext } from "../auth/identity";
import {
  canViewExactLocation,
  getPrivateExactLocationMap,
  upsertPrivateExactLocation,
  type ExactLocationRecord,
} from "../locations/privacy";
import { autoTranslateJobToNepali } from "./translate-ne";

function serializeJob(
  row: {
    id: number;
    source: string;
    title: string;
    titleNe: string | null;
    description: string;
    descriptionNe: string | null;
    companyName: string;
    companyLogo: string | null;
    tags: string | null;
    minSalary: number | null;
    maxSalary: number | null;
    salaryCurrency: string;
    salaryPeriod: string;
    location: string;
    locationNe: string | null;
    publicLatitude?: number | null;
    publicLongitude?: number | null;
    jobType: string;
    workType: string;
    jobLevel: string;
    experience: string | null;
    minEducation: string | null;
    isFeatured: boolean;
    isClosed: boolean;
    employerId: number | null;
    expiresAt: Date | null;
    createdAt: Date;
    _count?: { applications: number };
  },
  locale: Locale,
  extras?: {
    isSaved?: boolean;
    hasApplied?: boolean;
    viewer?: AuthContext | null;
    exactRecord?: ExactLocationRecord | null;
  },
): JobDto {
  const showExact = canViewExactLocation(extras?.viewer ?? null, {
    employerId: row.employerId,
  });
  const publicCoords =
    typeof row.publicLatitude === "number" && typeof row.publicLongitude === "number"
      ? { lat: row.publicLatitude, lng: row.publicLongitude }
      : null;
  const effectiveCoords =
    showExact && extras?.exactRecord
      ? { lat: extras.exactRecord.lat, lng: extras.exactRecord.lng }
      : publicCoords;

  return {
    id: row.id,
    source: row.source,
    title: pickLocalized(row.title, row.titleNe, locale),
    titleEn: row.title,
    titleNe: row.titleNe,
    description: pickLocalized(row.description, row.descriptionNe, locale),
    descriptionEn: row.description,
    descriptionNe: row.descriptionNe,
    companyName: row.companyName,
    companyLogo: row.companyLogo,
    tags: row.tags,
    minSalary: row.minSalary,
    maxSalary: row.maxSalary,
    salaryCurrency: row.salaryCurrency,
    salaryPeriod: row.salaryPeriod,
    location: pickLocalized(row.location, row.locationNe, locale),
    locationEn: row.location,
    locationNe: row.locationNe,
    coordinates: effectiveCoords,
    exactAddress: showExact ? extras?.exactRecord?.exactAddress ?? null : null,
    isApproxLocation: showExact && Boolean(extras?.exactRecord) ? false : Boolean(effectiveCoords),
    isExactLocationUnlocked: showExact && Boolean(extras?.exactRecord),
    jobType: row.jobType,
    workType: row.workType,
    jobLevel: row.jobLevel,
    experience: row.experience,
    minEducation: row.minEducation,
    isFeatured: row.isFeatured,
    isClosed: row.isClosed,
    employerId: row.employerId,
    expiresAt: row.expiresAt?.toISOString() ?? null,
    createdAt: row.createdAt.toISOString(),
    applicationsCount: row._count?.applications,
    isSaved: extras?.isSaved,
    hasApplied: extras?.hasApplied,
  };
}

export async function listJobs(
  query: JobQueryInput,
  viewer: AuthContext | null,
  locale: Locale,
) {
  const page = query.page ?? 1;
  const limit = query.limit ?? 20;
  const skip = (page - 1) * limit;

  const andConditions: Record<string, unknown>[] = [{ isClosed: false }];

  if (query.jobType && query.jobType !== "all") {
    andConditions.push({
      OR: [
        { jobType: { equals: query.jobType, mode: "insensitive" } },
        { workType: { equals: query.jobType, mode: "insensitive" } },
      ],
    });
  }
  if (query.workType && query.workType !== "all") {
    andConditions.push({
      OR: [
        { workType: { equals: query.workType, mode: "insensitive" } },
        { jobType: { equals: query.workType, mode: "insensitive" } },
      ],
    });
  }
  if (query.jobLevel && query.jobLevel !== "all") {
    andConditions.push({
      jobLevel: { contains: query.jobLevel, mode: "insensitive" },
    });
  }
  if (query.featured === "true") {
    andConditions.push({ isFeatured: true });
  }
  if (query.location && query.location !== "all") {
    andConditions.push({
      OR: [
        { location: { contains: query.location, mode: "insensitive" } },
        { locationNe: { contains: query.location, mode: "insensitive" } },
      ],
    });
  }
  if (query.category && query.category !== "all") {
    const tokens = query.category
      .split(/[/,&]+/)
      .map((t) => t.trim())
      .filter((t) => t.length >= 2);
    if (tokens.length > 0) {
      andConditions.push({
        OR: tokens.flatMap((token) => [
          { title: { contains: token, mode: "insensitive" } },
          { titleNe: { contains: token, mode: "insensitive" } },
          { tags: { contains: token, mode: "insensitive" } },
          { description: { contains: token, mode: "insensitive" } },
        ]),
      });
    }
  }
  if (query.search) {
    const term = query.search.trim();
    if (term) {
      andConditions.push({
        OR: [
          { title: { contains: term, mode: "insensitive" } },
          { titleNe: { contains: term, mode: "insensitive" } },
          { companyName: { contains: term, mode: "insensitive" } },
          { location: { contains: term, mode: "insensitive" } },
          { tags: { contains: term, mode: "insensitive" } },
          { description: { contains: term, mode: "insensitive" } },
        ],
      });
    }
  }
  if (typeof query.minSalary === "number" && query.minSalary > 0) {
    andConditions.push({
      OR: [
        { maxSalary: { gte: query.minSalary } },
        { minSalary: { gte: query.minSalary } },
      ],
    });
  }
  if (typeof query.maxSalary === "number" && query.maxSalary > 0) {
    andConditions.push({
      OR: [
        { minSalary: { lte: query.maxSalary } },
        { maxSalary: { lte: query.maxSalary } },
      ],
    });
  }

  const where: Record<string, unknown> = { AND: andConditions };

  const orderBy =
    query.sort === "salary_high"
      ? [{ maxSalary: "desc" as const }, { minSalary: "desc" as const }, { createdAt: "desc" as const }]
      : query.sort === "latest"
        ? [{ createdAt: "desc" as const }]
        : [{ isFeatured: "desc" as const }, { createdAt: "desc" as const }];

  const [rows, total] = await Promise.all([
    prisma.job.findMany({
      where,
      include: { _count: { select: { applications: true } } },
      orderBy,
      skip,
      take: limit,
    }),
    prisma.job.count({ where }),
  ]);

  let savedIds = new Set<number>();
  let appliedIds = new Set<number>();

  if (viewer && rows.length > 0) {
    const jobIds = rows.map((r) => r.id);
    const [saved, applied] = await Promise.all([
      prisma.savedJob.findMany({
        where: { userId: viewer.jobUserId, jobId: { in: jobIds } },
        select: { jobId: true },
      }),
      prisma.jobApplication.findMany({
        where: { applicantId: viewer.jobUserId, jobId: { in: jobIds } },
        select: { jobId: true },
      }),
    ]);
    savedIds = new Set(saved.map((s) => s.jobId));
    appliedIds = new Set(applied.map((a) => a.jobId));
  }

  const exactJobMap = viewer
    ? await getPrivateExactLocationMap(
        "job",
        rows.map((r) => String(r.id)),
      )
    : new Map<string, ExactLocationRecord>();

  return {
    items: rows.map((row) =>
      serializeJob(row, locale, {
        isSaved: savedIds.has(row.id),
        hasApplied: appliedIds.has(row.id),
        viewer,
        exactRecord: exactJobMap.get(String(row.id)) ?? null,
      }),
    ),
    total,
    page,
    limit,
    hasMore: skip + rows.length < total,
  };
}

export async function getJobById(
  jobId: number,
  viewer: AuthContext | null,
  locale: Locale,
): Promise<JobDto> {
  const row = await prisma.job.findUnique({
    where: { id: jobId },
    include: { _count: { select: { applications: true } } },
  });
  if (!row) {
    throw new AppError(404, "NOT_FOUND", "Job vacancy not found.");
  }

  let isSaved = false;
  let hasApplied = false;
  if (viewer) {
    const [saved, applied] = await Promise.all([
      prisma.savedJob.findUnique({
        where: { userId_jobId: { userId: viewer.jobUserId, jobId } },
      }),
      prisma.jobApplication.findFirst({
        where: { applicantId: viewer.jobUserId, jobId },
        select: { id: true },
      }),
    ]);
    isSaved = Boolean(saved);
    hasApplied = Boolean(applied);
  }

  let exactRecord: ExactLocationRecord | null = null;
  if (viewer) {
    const exactMap = await getPrivateExactLocationMap("job", [String(row.id)]);
    exactRecord = exactMap.get(String(row.id)) ?? null;
    if (!exactRecord && row.employerId) {
      const empMap = await getPrivateExactLocationMap("employer", [String(row.employerId)]);
      exactRecord = empMap.get(String(row.employerId)) ?? null;
    }
  }

  return serializeJob(row, locale, { isSaved, hasApplied, viewer, exactRecord });
}

export async function createJob(
  auth: AuthContext,
  input: CreateJobInput,
  locale: Locale,
): Promise<JobDto> {
  if (!auth.isEmployer && !auth.isAdmin) {
    await enableSelfServiceCapability(auth, "employer");
  }

  const [employer, neFields] = await Promise.all([
    prisma.employer.findUnique({ where: { id: auth.jobUserId } }),
    autoTranslateJobToNepali({
      title: input.title,
      description: input.description,
      location: input.location,
      titleNe: input.titleNe,
      descriptionNe: input.descriptionNe,
      locationNe: input.locationNe,
    }),
  ]);

  // Local-only write (Receive-Only rule: NEVER push to ROOMSEWA_API_BASE_URL)
  const created = await prisma.job.create({
    data: {
      source: "supabase",
      title: input.title,
      titleNe: neFields.titleNe,
      description: input.description,
      descriptionNe: neFields.descriptionNe,
      companyName: input.companyName || employer?.name || auth.fullName,
      companyLogo: employer?.avatarUrl || auth.avatarUrl || null,
      tags: input.tags || null,
      minSalary: input.minSalary ?? null,
      maxSalary: input.maxSalary ?? null,
      salaryCurrency: input.salaryCurrency,
      salaryPeriod: input.salaryPeriod,
      location: input.location,
      locationNe: neFields.locationNe,
      locationId: input.locationId ?? null,
      jobType: input.jobType,
      workType: input.workType,
      jobLevel: input.jobLevel,
      experience: input.experience || null,
      minEducation: input.minEducation,
      employerId: auth.jobUserId,
      expiresAt: input.expiresAt ? new Date(input.expiresAt) : null,
      isFeatured: false,
      isClosed: false,
    },
    include: { _count: { select: { applications: true } } },
  });

  // Ensure default AGENCY_TRAINING unlock row exists (Free SME tier)
  await prisma.jobVacancyUnlock.upsert({
    where: {
      jobId_employerId: { jobId: created.id, employerId: auth.jobUserId },
    },
    update: {},
    create: {
      jobId: created.id,
      jobTitle: created.title,
      employerId: auth.jobUserId,
      employerName: created.companyName,
      employerEmail: auth.email,
      employerPhone: auth.phone,
      serviceMode: "AGENCY_TRAINING",
      isUnlocked: false,
      status: "AGENCY_HANDLED",
    },
  });

  let savedExact: ExactLocationRecord | null = null;
  let updatedRow = created;
  if (input.coordinates) {
    const exactAddr = input.exactAddress?.trim() || input.location;
    const { publicCoords } = await upsertPrivateExactLocation(
      "job",
      String(created.id),
      input.coordinates.lat,
      input.coordinates.lng,
      exactAddr,
    );
    savedExact = {
      lat: input.coordinates.lat,
      lng: input.coordinates.lng,
      exactAddress: exactAddr,
    };
    updatedRow = await prisma.job.update({
      where: { id: created.id },
      data: {
        publicLatitude: publicCoords.lat,
        publicLongitude: publicCoords.lng,
      },
      include: { _count: { select: { applications: true } } },
    });

    // Also persist exact business coordinates on the employer profile
    const { publicCoords: empPublic } = await upsertPrivateExactLocation(
      "employer",
      String(auth.jobUserId),
      input.coordinates.lat,
      input.coordinates.lng,
      exactAddr,
    );
    await prisma.employer
      .upsert({
        where: { id: auth.jobUserId },
        update: {
          location: input.location,
          publicLatitude: empPublic.lat,
          publicLongitude: empPublic.lng,
        },
        create: {
          id: auth.jobUserId,
          name: created.companyName,
          location: input.location,
          publicLatitude: empPublic.lat,
          publicLongitude: empPublic.lng,
        },
      })
      .catch(() => null);
  }

  return serializeJob(updatedRow, locale, { viewer: auth, exactRecord: savedExact });
}

export async function applyToJob(
  auth: AuthContext | null,
  jobId: number,
  input: ApplyJobInput,
) {
  const job = await prisma.job.findUnique({ where: { id: jobId } });
  if (!job || job.isClosed) {
    throw new AppError(404, "NOT_FOUND", "Job vacancy is closed or does not exist.");
  }

  const cleanPhone = input.applicantPhone.trim();
  const cleanDigits = cleanPhone.replace(/\D/g, "").slice(-10);
  const cleanName = input.applicantName.trim() || auth?.fullName || "Job Seeker";
  const providedEmail = (input.applicantEmail || "").trim().toLowerCase();
  const combinedNotes = [
    input.jobNeed?.trim() ? `Job Need: ${input.jobNeed.trim()}` : "",
    input.applicantExperience?.trim() ? `Experience: ${input.applicantExperience.trim()}` : "",
    input.applicantLocation?.trim() ? `Location: ${input.applicantLocation.trim()}` : "",
    input.coverLetter?.trim() || "",
  ]
    .filter(Boolean)
    .join(" | ");

  let applicantUserId: number;
  let applicantEmail: string;

  if (auth) {
    applicantUserId = auth.jobUserId;
    applicantEmail = providedEmail || auth.email;

    await prisma.user
      .update({
        where: { id: applicantUserId },
        data: {
          ...(!auth.phone && cleanPhone ? { phoneNumber: cleanPhone } : {}),
        },
      })
      .catch(() => null);
  } else {
    const fallbackEmail = `seeker_${cleanDigits || Date.now()}@jobsewa.com.np`;
    const effectiveEmail = providedEmail || fallbackEmail;

    let userRow = await prisma.user.findFirst({
      where: {
        OR: [
          ...(cleanDigits.length >= 7 ? [{ phoneNumber: { contains: cleanDigits } }] : []),
          ...(providedEmail
            ? [{ email: { equals: providedEmail, mode: "insensitive" as const } }]
            : [{ email: { equals: fallbackEmail, mode: "insensitive" as const } }]),
        ],
      },
    });

    if (!userRow) {
      const maxRow = await prisma.user.aggregate({ _max: { id: true } });
      const nextId = (maxRow._max.id || 0) + 1;
      const baseSlug =
        cleanName
          .toLowerCase()
          .replace(/[^a-z0-9_]+/g, "_")
          .replace(/^_+|_+$/g, "")
          .slice(0, 18) || "seeker";
      const randomPasswordHash = crypto.randomBytes(32).toString("hex");

      userRow = await prisma.user.create({
        data: {
          id: nextId,
          name: cleanName,
          userName: `${baseSlug}_${nextId}`,
          email: effectiveEmail,
          passwordHash: randomPasswordHash,
          role: "applicant",
          phoneNumber: cleanPhone,
        },
      });
    } else {
      userRow = await prisma.user.update({
        where: { id: userRow.id },
        data: {
          ...(!userRow.phoneNumber && cleanPhone ? { phoneNumber: cleanPhone } : {}),
          ...((!userRow.name || userRow.name === "Job Seeker") && cleanName
            ? { name: cleanName }
            : {}),
        },
      });
    }

    applicantUserId = userRow.id;
    applicantEmail = providedEmail || userRow.email;
  }

  await prisma.applicant
    .upsert({
      where: { id: applicantUserId },
      update: {
        ...(input.applicantLocation?.trim() ? { location: input.applicantLocation.trim() } : {}),
        ...(input.applicantExperience?.trim()
          ? { experience: input.applicantExperience.trim() }
          : {}),
        ...(combinedNotes ? { biography: combinedNotes } : {}),
        ...(input.resumeUrl ? { resumeUrl: input.resumeUrl } : {}),
        ...(input.resumeName ? { resumeName: input.resumeName } : {}),
      },
      create: {
        id: applicantUserId,
        location: input.applicantLocation?.trim() || "Kathmandu, Nepal",
        experience: input.applicantExperience?.trim() || null,
        biography: combinedNotes || null,
        resumeUrl: input.resumeUrl || null,
        resumeName: input.resumeName || null,
      },
    })
    .catch(() => null);

  const existing = await prisma.jobApplication.findFirst({
    where: { jobId, applicantId: applicantUserId },
  });
  if (existing) {
    if (auth) {
      throw new AppError(409, "CONFLICT", "You have already applied to this job.");
    }
    const updated = await prisma.jobApplication.update({
      where: { id: existing.id },
      data: {
        applicantName: cleanName,
        applicantPhone: cleanPhone,
        ...(combinedNotes ? { coverLetter: combinedNotes } : {}),
      },
    });
    return {
      id: updated.id,
      jobId: updated.jobId,
      status: updated.status,
      appliedAt: updated.appliedAt.toISOString(),
    };
  }

  const application = await prisma.$transaction(async (tx) => {
    const app = await tx.jobApplication.create({
      data: {
        jobId,
        applicantId: applicantUserId,
        applicantName: cleanName,
        applicantPhone: cleanPhone,
        applicantEmail,
        coverLetter: combinedNotes || null,
        resumeUrl: input.resumeUrl || null,
        resumeName: input.resumeName || null,
        status: "APPLIED",
      },
    });

    await tx.agencyCandidateTrack.create({
      data: {
        applicationId: app.id,
        jobId,
        applicantId: applicantUserId,
        stage: "NEW_APPLICANT",
        trainingFeePaid: false,
      },
    });

    return app;
  });

  // Also record in whatsapp_leads so Kalanki Support Inbox sees all free callback requests
  await prisma.whatsappLead
    .create({
      data: {
        userId: applicantUserId,
        name: cleanName,
        phoneNumber: cleanPhone,
        jobId,
        jobTitle: job.title,
        companyName: job.companyName,
        source: auth ? "app_free_apply" : "guest_free_apply",
        message: combinedNotes || `Applied for ${job.title}`,
      },
    })
    .catch(() => null);

  return {
    id: application.id,
    jobId: application.jobId,
    status: application.status,
    appliedAt: application.appliedAt.toISOString(),
  };
}

export async function toggleSaveJob(auth: AuthContext, jobId: number) {
  const existing = await prisma.savedJob.findUnique({
    where: { userId_jobId: { userId: auth.jobUserId, jobId } },
  });

  if (existing) {
    await prisma.savedJob.delete({ where: { id: existing.id } });
    return { saved: false, jobId };
  }

  await prisma.savedJob.create({
    data: { userId: auth.jobUserId, jobId },
  });
  return { saved: true, jobId };
}

export async function listSavedJobs(auth: AuthContext, locale: Locale): Promise<JobDto[]> {
  const rows = await prisma.savedJob.findMany({
    where: { userId: auth.jobUserId },
    include: {
      job: { include: { _count: { select: { applications: true } } } },
    },
    orderBy: { createdAt: "desc" },
  });

  return rows.map((r) => serializeJob(r.job, locale, { isSaved: true }));
}

export async function listMyApplications(
  auth: AuthContext,
  locale: Locale,
): Promise<JobApplicationDto[]> {
  const apps = await prisma.jobApplication.findMany({
    where: { applicantId: auth.jobUserId },
    include: { job: true },
    orderBy: { appliedAt: "desc" },
  });

  const tracks = await prisma.agencyCandidateTrack.findMany({
    where: { applicationId: { in: apps.map((a) => a.id) } },
  });
  const trackMap = new Map(tracks.map((t) => [t.applicationId, t]));

  return apps.map((app) => {
    const track = trackMap.get(app.id);
    return {
      id: app.id,
      jobId: app.jobId,
      jobTitle: pickLocalized(app.job.title, app.job.titleNe, locale),
      companyName: app.job.companyName,
      applicantId: app.applicantId,
      applicantName: app.applicantName || auth.fullName,
      applicantEmail: app.applicantEmail,
      applicantPhone: app.applicantPhone,
      isContactUnlocked: true,
      coverLetter: app.coverLetter,
      resumeUrl: app.resumeUrl,
      resumeName: app.resumeName,
      status: app.status,
      appliedAt: app.appliedAt.toISOString(),
      trainingStage: track?.stage ?? "NEW_APPLICANT",
      trainingFeePaid: Boolean(track?.trainingFeePaid),
    };
  });
}

export async function listEmployerJobs(auth: AuthContext, locale: Locale) {
  assertCapability(auth, "employer", "admin");
  const rows = await prisma.job.findMany({
    where: auth.isAdmin ? {} : { employerId: auth.jobUserId },
    include: { _count: { select: { applications: true } } },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  const unlocks = await prisma.jobVacancyUnlock.findMany({
    where: {
      jobId: { in: rows.map((r) => r.id) },
      ...(auth.isAdmin ? {} : { employerId: auth.jobUserId }),
    },
  });
  const unlockMap = new Map(unlocks.map((u) => [u.jobId, u]));

  return rows.map((row) => ({
    ...serializeJob(row, locale),
    unlock: unlockMap.get(row.id)
      ? {
          id: unlockMap.get(row.id)!.id,
          serviceMode: unlockMap.get(row.id)!.serviceMode,
          isUnlocked: unlockMap.get(row.id)!.isUnlocked,
          status: unlockMap.get(row.id)!.status,
        }
      : { id: null, serviceMode: "AGENCY_TRAINING", isUnlocked: false, status: "AGENCY_HANDLED" },
  }));
}

/**
 * STRICT APPLICANT PRIVACY GATE:
 * Raw applicantPhone / applicantEmail are ONLY returned if:
 *  - Caller holds `admin`, `field_agent`, or `support_admin` capability, OR
 *  - `job_vacancy_unlocks.isUnlocked === true` for `(jobId, employerId)`.
 */
export async function listEmployerApplications(
  auth: AuthContext,
  locale: Locale,
  filterJobId?: number,
): Promise<JobApplicationDto[]> {
  assertCapability(auth, "employer", "field_agent", "support_admin", "admin");
  const isStaff = auth.isAdmin || auth.isFieldAgent || auth.isSupportAdmin;

  const employerJobs = await prisma.job.findMany({
    where: {
      ...(isStaff ? {} : { employerId: auth.jobUserId }),
      ...(filterJobId ? { id: filterJobId } : {}),
    },
    select: { id: true },
  });

  const jobIds = employerJobs.map((j) => j.id);
  if (jobIds.length === 0) return [];

  const [apps, unlocks, tracks] = await Promise.all([
    prisma.jobApplication.findMany({
      where: { jobId: { in: jobIds } },
      include: { job: true },
      orderBy: { appliedAt: "desc" },
      take: 200,
    }),
    prisma.jobVacancyUnlock.findMany({
      where: {
        jobId: { in: jobIds },
        ...(isStaff ? {} : { employerId: auth.jobUserId }),
        isUnlocked: true,
      },
    }),
    prisma.agencyCandidateTrack.findMany({
      where: { jobId: { in: jobIds } },
    }),
  ]);

  const unlockedJobIds = new Set(unlocks.map((u) => u.jobId));
  const trackMap = new Map(tracks.map((t) => [t.applicationId, t]));

  return apps.map((app) => {
    const canSeeContact = isStaff || unlockedJobIds.has(app.jobId);
    const track = trackMap.get(app.id);
    return {
      id: app.id,
      jobId: app.jobId,
      jobTitle: pickLocalized(app.job.title, app.job.titleNe, locale),
      companyName: app.job.companyName,
      applicantId: app.applicantId,
      applicantName: app.applicantName || "Candidate",
      applicantEmail: canSeeContact ? app.applicantEmail : null,
      applicantPhone: canSeeContact ? app.applicantPhone : null,
      isContactUnlocked: canSeeContact,
      coverLetter: app.coverLetter,
      resumeUrl: canSeeContact ? app.resumeUrl : null,
      resumeName: app.resumeName,
      status: app.status,
      appliedAt: app.appliedAt.toISOString(),
      trainingStage: track?.stage ?? "NEW_APPLICANT",
      trainingFeePaid: Boolean(track?.trainingFeePaid),
    };
  });
}

export async function updateJob(
  auth: AuthContext,
  jobId: number,
  input: UpdateJobInput,
  locale: Locale,
): Promise<JobDto> {
  assertCapability(auth, "employer", "admin");
  const existing = await prisma.job.findUnique({ where: { id: jobId } });
  if (!existing) {
    throw new AppError(404, "NOT_FOUND", "Job vacancy not found.");
  }
  if (!auth.isAdmin && existing.employerId !== auth.jobUserId) {
    throw new AppError(403, "FORBIDDEN", "You can only edit your own job vacancies.");
  }

  const needsNeRefresh =
    input.title !== undefined ||
    input.description !== undefined ||
    input.location !== undefined ||
    input.titleNe !== undefined ||
    input.descriptionNe !== undefined ||
    input.locationNe !== undefined;

  const neFields = needsNeRefresh
    ? await autoTranslateJobToNepali({
        title: input.title ?? existing.title,
        description: input.description ?? existing.description,
        location: input.location ?? existing.location,
        titleNe: input.titleNe ?? existing.titleNe ?? undefined,
        descriptionNe: input.descriptionNe ?? existing.descriptionNe ?? undefined,
        locationNe: input.locationNe ?? existing.locationNe ?? undefined,
      })
    : null;

  const updated = await prisma.job.update({
    where: { id: jobId },
    data: {
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.description !== undefined ? { description: input.description } : {}),
      ...(input.companyName !== undefined ? { companyName: input.companyName } : {}),
      ...(input.tags !== undefined ? { tags: input.tags || null } : {}),
      ...(input.minSalary !== undefined ? { minSalary: input.minSalary } : {}),
      ...(input.maxSalary !== undefined ? { maxSalary: input.maxSalary } : {}),
      ...(input.salaryCurrency !== undefined ? { salaryCurrency: input.salaryCurrency } : {}),
      ...(input.salaryPeriod !== undefined ? { salaryPeriod: input.salaryPeriod } : {}),
      ...(input.location !== undefined ? { location: input.location } : {}),
      ...(input.locationId !== undefined ? { locationId: input.locationId } : {}),
      ...(input.jobType !== undefined ? { jobType: input.jobType } : {}),
      ...(input.workType !== undefined ? { workType: input.workType } : {}),
      ...(input.jobLevel !== undefined ? { jobLevel: input.jobLevel } : {}),
      ...(input.experience !== undefined ? { experience: input.experience || null } : {}),
      ...(input.minEducation !== undefined ? { minEducation: input.minEducation } : {}),
      ...(input.expiresAt !== undefined
        ? { expiresAt: input.expiresAt ? new Date(input.expiresAt) : null }
        : {}),
      ...(input.isClosed !== undefined ? { isClosed: input.isClosed } : {}),
      ...(neFields
        ? {
            titleNe: neFields.titleNe,
            descriptionNe: neFields.descriptionNe,
            locationNe: neFields.locationNe,
          }
        : {}),
    },
    include: { _count: { select: { applications: true } } },
  });

  return serializeJob(updated, locale);
}

export async function deleteJob(auth: AuthContext, jobId: number) {
  assertCapability(auth, "employer", "admin");
  const existing = await prisma.job.findUnique({ where: { id: jobId } });
  if (!existing) {
    throw new AppError(404, "NOT_FOUND", "Job vacancy not found.");
  }
  if (!auth.isAdmin && existing.employerId !== auth.jobUserId) {
    throw new AppError(403, "FORBIDDEN", "You can only delete your own job vacancies.");
  }

  await prisma.job.delete({ where: { id: jobId } });
  return { deleted: true, id: jobId };
}

export async function withdrawApplication(auth: AuthContext, applicationId: number) {
  const existing = await prisma.jobApplication.findUnique({ where: { id: applicationId } });
  if (!existing) {
    throw new AppError(404, "NOT_FOUND", "Application not found.");
  }
  if (!auth.isAdmin && existing.applicantId !== auth.jobUserId) {
    throw new AppError(403, "FORBIDDEN", "You can only withdraw your own applications.");
  }

  await prisma.$transaction(async (tx) => {
    await tx.agencyCandidateTrack.deleteMany({ where: { applicationId } });
    await tx.jobApplication.delete({ where: { id: applicationId } });
  });

  return { withdrawn: true, id: applicationId };
}

export async function updateEmployerApplicationStatus(
  auth: AuthContext,
  applicationId: number,
  status: ApplicationStatus,
) {
  assertCapability(auth, "employer", "field_agent", "support_admin", "admin");
  const isStaff = auth.isAdmin || auth.isFieldAgent || auth.isSupportAdmin;

  const app = await prisma.jobApplication.findUnique({
    where: { id: applicationId },
    include: { job: { select: { employerId: true } } },
  });
  if (!app) {
    throw new AppError(404, "NOT_FOUND", "Application not found.");
  }
  if (!isStaff && app.job.employerId !== auth.jobUserId) {
    throw new AppError(403, "FORBIDDEN", "You can only manage applicants for your own vacancies.");
  }

  const updated = await prisma.jobApplication.update({
    where: { id: applicationId },
    data: { status },
  });

  return { id: updated.id, status: updated.status };
}

export async function getApplicantProfile(auth: AuthContext): Promise<ApplicantProfileDto> {
  const [applicant, userRow] = await Promise.all([
    prisma.applicant.findUnique({ where: { id: auth.jobUserId } }),
    prisma.user.findUnique({ where: { id: auth.jobUserId } }),
  ]);

  return {
    userId: auth.jobUserId,
    fullName: userRow?.name || auth.fullName,
    email: userRow?.email || auth.email,
    phone: userRow?.phoneNumber || auth.phone || null,
    avatarUrl: userRow?.avatarUrl || auth.avatarUrl || null,
    biography: applicant?.biography ?? null,
    location: applicant?.location ?? null,
    education: applicant?.education ?? null,
    experience: applicant?.experience ?? null,
    gender: applicant?.gender ?? null,
    websiteUrl: applicant?.websiteUrl ?? null,
    resumeUrl: applicant?.resumeUrl ?? null,
    resumeName: applicant?.resumeName ?? null,
    resumeSize: applicant?.resumeSize ?? null,
    updatedAt: applicant?.updatedAt?.toISOString() ?? null,
  };
}

export async function updateApplicantProfile(
  auth: AuthContext,
  input: ApplicantProfileInput,
): Promise<ApplicantProfileDto> {
  await prisma.$transaction(async (tx) => {
    if (input.fullName !== undefined || input.phone !== undefined) {
      await tx.user.update({
        where: { id: auth.jobUserId },
        data: {
          ...(input.fullName !== undefined ? { name: input.fullName } : {}),
          ...(input.phone !== undefined ? { phoneNumber: input.phone } : {}),
        },
      });
      if (auth.profileId) {
        await tx.profiles
          .update({
            where: { id: auth.profileId },
            data: {
              ...(input.fullName !== undefined ? { full_name: input.fullName } : {}),
              ...(input.phone !== undefined ? { phone: input.phone } : {}),
            },
          })
          .catch(() => null);
      }
    }

    await tx.applicant.upsert({
      where: { id: auth.jobUserId },
      create: {
        id: auth.jobUserId,
        biography: input.biography ?? null,
        location: input.location ?? null,
        education: input.education ?? null,
        experience: input.experience ?? null,
        gender: input.gender ?? null,
        websiteUrl: input.websiteUrl ?? null,
        resumeUrl: input.resumeUrl ?? null,
        resumeName: input.resumeName ?? null,
        resumeSize: input.resumeSize ?? null,
      },
      update: {
        ...(input.biography !== undefined ? { biography: input.biography } : {}),
        ...(input.location !== undefined ? { location: input.location } : {}),
        ...(input.education !== undefined ? { education: input.education } : {}),
        ...(input.experience !== undefined ? { experience: input.experience } : {}),
        ...(input.gender !== undefined ? { gender: input.gender } : {}),
        ...(input.websiteUrl !== undefined ? { websiteUrl: input.websiteUrl } : {}),
        ...(input.resumeUrl !== undefined ? { resumeUrl: input.resumeUrl } : {}),
        ...(input.resumeName !== undefined ? { resumeName: input.resumeName } : {}),
        ...(input.resumeSize !== undefined ? { resumeSize: input.resumeSize } : {}),
      },
    });
  });

  return getApplicantProfile(auth);
}
