"use server";

import crypto from "crypto";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/actions/auth";
import {
  applicantSettingsSchema,
  ApplicantSettingsSchema,
  ApplyJobSchema,
  applyJobSchema,
} from "@/lib/jobsewa/validators";
import {
  applyToJobAction,
  getMyApplicationsAction,
  withdrawApplicationAction,
} from "@/actions/jobs";
import { sendTransactionalEmailSafe } from "@/actions/agency";
import { prisma } from "@/lib/jobsewa/prisma";
import { normalizeNepalPhoneDigits } from "@/lib/jobsewa/support-config";
import { createSupabaseAdminClient, UPLOADS_BUCKET } from "@/lib/jobsewa/supabase";
import type { JobApplication } from "@/lib/jobsewa/roomsewa";

export async function getApplicantProfileData(userId: number | string) {
  try {
    const id = Number.parseInt(String(userId), 10) || 2;
    const [userRow, appRow] = await Promise.all([
      prisma.user.findUnique({ where: { id } }),
      prisma.applicant.findUnique({ where: { id } }),
    ]);

    if (userRow || appRow) {
      return {
        name: userRow?.name || "Job Seeker",
        email: userRow?.email || "seeker@jobsewa.com.np",
        phoneNumber: userRow?.phoneNumber || "9800000000",
        avatarUrl: userRow?.avatarUrl || "",
        location: appRow?.location || "Kathmandu, Nepal",
        dateOfBirth: appRow?.dateOfBirth || "1998-01-01",
        nationality: appRow?.nationality || "Nepali",
        gender: (appRow?.gender || "male") as "male" | "female" | "other",
        maritalStatus: (appRow?.maritalStatus || "single") as "single" | "married" | "divorced",
        education: (appRow?.education || "undergraduate") as
          | "none"
          | "high school"
          | "undergraduate"
          | "masters"
          | "phd",
        experience: appRow?.experience || "2 years",
        websiteUrl: appRow?.websiteUrl || "https://jobsewa.com.np",
        biography:
          appRow?.biography ||
          "Passionate professional seeking high-impact job opportunities in Nepal.",
        resumeUrl: appRow?.resumeUrl || "",
        resumeName: appRow?.resumeName || "",
        resumeSize: appRow?.resumeSize ?? undefined,
      };
    }
  } catch (error) {
    console.warn("[getApplicantProfileData] Fallback:", error);
  }

  return {
    name: "Job Seeker",
    email: "seeker@jobsewa.com.np",
    phoneNumber: "9800000000",
    avatarUrl: "",
    location: "Kathmandu, Nepal",
    dateOfBirth: "1998-01-01",
    nationality: "Nepali",
    gender: "male" as const,
    maritalStatus: "single" as const,
    education: "undergraduate" as const,
    experience: "2 years",
    websiteUrl: "https://jobsewa.com.np",
    biography: "Passionate professional seeking high-impact job opportunities in Nepal.",
    resumeUrl: "",
    resumeName: "",
    resumeSize: undefined,
  };
}

export type ApplicantProfileType = Awaited<
  ReturnType<typeof getApplicantProfileData>
>;


export async function getAppliedJobsForApplicant(userId: number | string) {
  try {
    const parsedUserId = Number.parseInt(String(userId), 10) || 2;
    const [res, tracks] = await Promise.all([
      getMyApplicationsAction(userId),
      prisma.agencyCandidateTrack
        .findMany({
          where: { applicantId: parsedUserId },
        })
        .catch(() => []),
    ]);

    const trackByAppId = new Map(tracks.map((t) => [t.applicationId, t]));

    if (res.success && res.body?.data) {
      return res.body.data.map((app: JobApplication) => {
        const appId =
          typeof app.id === "number" ? app.id : parseInt(String(app.id)) || 1;
        const track = trackByAppId.get(appId);

        return {
          application: {
            id: appId,
            status: app.status || "APPLIED",
            appliedAt: app.createdAt ? new Date(app.createdAt) : new Date(),
            coverLetter: app.note || null,
            agencyStage: track?.stage || "NEW_APPLICANT",
            trainingFeePaid: Boolean(track?.trainingFeePaid),
            agentNotes: track?.agentNotes || null,
            assignedAgentName: track?.assignedAgentName || null,
          },
          job: {
            id: app.vacancy?.id || app.jobId || 1,
            title: app.vacancy?.title || "Job Vacancy",
            location: app.vacancy?.address || "Nepal",
            jobType: app.vacancy?.jobType || "Full-time",
            minSalary: app.vacancy?.salaryMin || null,
            maxSalary: app.vacancy?.salaryMax || null,
            salaryCurrency: "NPR",
            salaryPeriod: app.vacancy?.salaryPeriod
              ? app.vacancy.salaryPeriod.toLowerCase()
              : "monthly",
          },
          employer: {
            name: app.vacancy?.companyName || "Verified Employer",
            bannerImageUrl: app.vacancy?.photoUrl || null,
          },
          companyLogo: app.vacancy?.photoUrl || null,
        };
      });
    }
    return [];
  } catch (error) {
    console.warn("getAppliedJobsForApplicant error:", error);
    return [];
  }
}

export const saveApplicantProfile = async (data: ApplicantSettingsSchema) => {
  try {
    const user = await getCurrentUser();
    if (!user) return { status: "ERROR", message: "Unauthorized" };

    const { data: validated, error } = applicantSettingsSchema.safeParse(data);
    if (error) {
      return { status: "ERROR", message: error.issues[0].message };
    }

    if (validated.name || validated.phoneNumber || validated.avatarUrl) {
      await prisma.user
        .update({
          where: { id: user.id },
          data: {
            ...(validated.name ? { name: validated.name } : {}),
            ...(validated.phoneNumber ? { phoneNumber: validated.phoneNumber } : {}),
            ...(validated.avatarUrl ? { avatarUrl: validated.avatarUrl } : {}),
          },
        })
        .catch(() => null);
    }

    await prisma.applicant.upsert({
      where: { id: user.id },
      update: {
        ...(validated.biography !== undefined ? { biography: validated.biography } : {}),
        ...(validated.dateOfBirth !== undefined ? { dateOfBirth: validated.dateOfBirth } : {}),
        ...(validated.nationality !== undefined ? { nationality: validated.nationality } : {}),
        ...(validated.maritalStatus !== undefined
          ? { maritalStatus: validated.maritalStatus }
          : {}),
        ...(validated.gender !== undefined ? { gender: validated.gender } : {}),
        ...(validated.education !== undefined ? { education: validated.education } : {}),
        ...(validated.experience !== undefined ? { experience: validated.experience } : {}),
        ...(validated.websiteUrl !== undefined ? { websiteUrl: validated.websiteUrl } : {}),
        ...(validated.location ? { location: validated.location } : {}),
        ...(validated.resumeUrl ? { resumeUrl: validated.resumeUrl } : {}),
        ...(validated.resumeName ? { resumeName: validated.resumeName } : {}),
        ...(validated.resumeSize ? { resumeSize: validated.resumeSize } : {}),
      },
      create: {
        id: user.id,
        biography: validated.biography || null,
        dateOfBirth: validated.dateOfBirth || null,
        nationality: validated.nationality || null,
        maritalStatus: validated.maritalStatus || null,
        gender: validated.gender || null,
        education: validated.education || null,
        experience: validated.experience || null,
        websiteUrl: validated.websiteUrl || null,
        location: validated.location || "Kathmandu, Nepal",
        resumeUrl: validated.resumeUrl || null,
        resumeName: validated.resumeName || null,
        resumeSize: validated.resumeSize || null,
      },
    });

    revalidatePath("/jobs/dashboard/settings");
    revalidatePath("/jobs/dashboard");

    return {
      status: "SUCCESS",
      message: "Profile saved successfully!",
    };
  } catch (error) {
    console.error("saveApplicantProfile error:", error);
    return {
      status: "ERROR",
      message: "Failed to update profile",
    };
  }
};

export async function applyForJobAction(data: ApplyJobSchema) {
  try {
    const { data: validatedData, error } = applyJobSchema.safeParse(data);
    if (error) {
      return {
        status: "ERROR",
        message: error.issues[0]?.message || "Validation failed.",
      };
    }

    const {
      jobId,
      applicantName,
      applicantEmail,
      applicantPhone,
      applicantLocation,
      applicantExperience,
      coverLetter,
      resumeUrl,
      resumeName,
    } = validatedData;

    const cleanDigits = normalizeNepalPhoneDigits(applicantPhone);
    const providedEmail = (applicantEmail || "").trim().toLowerCase();
    const fallbackEmail = `seeker_${cleanDigits || Date.now()}@jobsewa.com.np`;
    const effectiveEmail = providedEmail || fallbackEmail;

    const currentUser = await getCurrentUser();
    let activeUserId = currentUser?.id;
    let activeUserEmail = providedEmail || currentUser?.email || effectiveEmail;
    let activeUserName = applicantName.trim() || currentUser?.name || "Job Seeker";

    // Silent Auto-Registration when a guest applies without logging in first
    if (!activeUserId) {
      let userRow = await prisma.user.findFirst({
        where: {
          OR: [
            ...(cleanDigits.length >= 7
              ? [{ phoneNumber: { contains: cleanDigits } }]
              : []),
            ...(providedEmail
              ? [{ email: { equals: providedEmail, mode: "insensitive" as const } }]
              : [{ email: { equals: fallbackEmail, mode: "insensitive" as const } }]),
          ],
        },
      });

      if (!userRow) {
        const maxRow = await prisma.user.aggregate({ _max: { id: true } });
        const nextId = (maxRow._max.id || 0) + 1;
        const baseSlug = (applicantName || "seeker")
          .toLowerCase()
          .replace(/[^a-z0-9_]+/g, "_")
          .replace(/^_+|_+$/g, "")
          .slice(0, 18) || "seeker";
        const defaultHash = crypto
          .createHash("sha256")
          .update("Password@123")
          .digest("hex");

        userRow = await prisma.user.create({
          data: {
            id: nextId,
            name: activeUserName,
            userName: `${baseSlug}_${nextId}`,
            email: effectiveEmail,
            passwordHash: defaultHash,
            role: "applicant",
            phoneNumber: applicantPhone.trim(),
          },
        });
      } else {
        userRow = await prisma.user.update({
          where: { id: userRow.id },
          data: {
            ...(!userRow.phoneNumber ? { phoneNumber: applicantPhone.trim() } : {}),
            ...((!userRow.name || userRow.name === "Job Seeker")
              ? { name: activeUserName }
              : {}),
            ...(providedEmail && userRow.email.endsWith("@jobsewa.com.np")
              ? { email: providedEmail }
              : {}),
          },
        });
      }

      activeUserId = userRow.id;
      activeUserEmail = userRow.email;
      activeUserName = userRow.name;

      // Auto-login session cookies so the seeker can immediately track their application
      const sessionPayload = {
        id: userRow.id,
        name: userRow.name,
        userName: userRow.userName,
        email: userRow.email,
        role: userRow.role === "employer" ? "employer" : "applicant",
        phoneNumber: userRow.phoneNumber || applicantPhone.trim(),
        avatarUrl: userRow.avatarUrl || null,
      };
      const cookieStore = await cookies();
      cookieStore.set("session", encodeURIComponent(JSON.stringify(sessionPayload)), {
        secure: process.env.NODE_ENV === "production",
        httpOnly: true,
        sameSite: "lax",
        maxAge: 30 * 24 * 60 * 60,
        path: "/",
      });
      cookieStore.set("rs_persona", "seeker", { path: "/" });
      cookieStore.set("rs_active_user_id", String(userRow.id), { path: "/" });
    } else {
      // Persist missing contact fields for already logged-in user
      await prisma.user
        .update({
          where: { id: activeUserId },
          data: {
            ...(!currentUser?.phoneNumber && applicantPhone
              ? { phoneNumber: applicantPhone.trim() }
              : {}),
            ...((!currentUser?.name || currentUser.name === "Job Seeker") && applicantName
              ? { name: applicantName.trim() }
              : {}),
            ...(providedEmail && currentUser?.email?.endsWith("@jobsewa.com.np")
              ? { email: providedEmail }
              : {}),
          },
        })
        .catch(() => null);
    }

    // Upsert Applicant biodata row in Supabase so seekers without a PDF CV still have a full profile
    await prisma.applicant
      .upsert({
        where: { id: activeUserId },
        update: {
          ...(applicantLocation ? { location: applicantLocation } : {}),
          ...(applicantExperience ? { experience: applicantExperience } : {}),
          ...(coverLetter ? { biography: coverLetter } : {}),
          ...(resumeUrl ? { resumeUrl } : {}),
          ...(resumeName ? { resumeName } : {}),
        },
        create: {
          id: activeUserId,
          location: applicantLocation || "Kathmandu, Nepal",
          experience: applicantExperience || null,
          biography: coverLetter || null,
          resumeUrl: resumeUrl || null,
          resumeName: resumeName || null,
        },
      })
      .catch(() => null);

    // Build combined introduction note if experience/location were entered
    const noteParts = [
      applicantLocation ? `Area: ${applicantLocation}` : null,
      applicantExperience ? `Qualification/Experience: ${applicantExperience}` : null,
      coverLetter?.trim() ? coverLetter.trim() : null,
    ].filter(Boolean);
    const combinedNote = noteParts.join(" | ");

    const formData = new FormData();
    if (combinedNote) formData.set("note", combinedNote);
    formData.set("applicantName", activeUserName);
    formData.set("applicantEmail", providedEmail || activeUserEmail);
    formData.set("applicantPhone", applicantPhone.trim());
    if (resumeUrl) formData.set("resumeUrl", resumeUrl);
    if (resumeName) formData.set("resumeName", resumeName);

    const res = await applyToJobAction(jobId, formData, activeUserId);

    if (!res.success) {
      return {
        status: "ERROR",
        message: res.message || "Failed to submit application.",
      };
    }

    // Record candidate in whatsapp_leads so the Kalanki Agent Desk sees them right away
    try {
      const jobMeta = await prisma.job
        .findUnique({
          where: { id: jobId },
          select: { title: true, companyName: true },
        })
        .catch(() => null);

      await prisma.whatsappLead.create({
        data: {
          userId: activeUserId,
          name: activeUserName,
          phoneNumber: applicantPhone.trim(),
          jobId,
          jobTitle: jobMeta?.title || `Job #${jobId}`,
          companyName: jobMeta?.companyName || "Verified Employer",
          source: "quick_job_apply",
          message:
            combinedNote ||
            `Quick Apply for ${jobMeta?.title || `Job #${jobId}`}`,
        },
      });
    } catch {
      // Non-fatal lead logging
    }

    // Send confirmation email to the Employee if a real email was provided
    const realEmailToNotify =
      providedEmail ||
      (activeUserEmail && !activeUserEmail.endsWith("@jobsewa.com.np")
        ? activeUserEmail
        : "");
    if (realEmailToNotify) {
      void sendTransactionalEmailSafe({
        to: realEmailToNotify,
        subject: `[Job Sewa] Application Received (Job #${jobId})`,
        heading: "Your Job Application Has Been Received!",
        bodyHtml: `
          <p>Namaste <strong>${activeUserName}</strong>,</p>
          <p>We have received your application on <strong>Job Sewa</strong> (Phone: <strong>${applicantPhone.trim()}</strong>).</p>
          <p>Our recruitment team at Kalanki, Kathmandu will review and match your profile with the employer and contact you for any required training or interview updates.</p>
        `,
        ctaLabel: "Track My Applied Jobs",
        ctaPath: "/jobs/dashboard/applied-jobs",
      });
    }

    revalidatePath(`/jobs/${jobId}`);
    revalidatePath("/jobs/dashboard");
    revalidatePath("/jobs/dashboard/applied-jobs");
    revalidatePath("/jobs/agent-dashboard");
    revalidatePath("/jobs/admin-dashboard");

    return {
      status: "SUCCESS",
      message:
        "Application submitted! Our Kalanki team will contact you shortly.",
    };
  } catch (error) {
    console.error("APPLY JOB ERROR:", error);
    return { status: "ERROR", message: "Failed to submit application." };
  }
}

export async function uploadFileToSupabaseAction(formData: FormData): Promise<{
  success: boolean;
  url?: string;
  fileName?: string;
  fileSize?: number;
  message?: string;
}> {
  try {
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return { success: false, message: "No file provided." };
    }

    const folder = (formData.get("folder")?.toString() || "uploads").replace(
      /[^a-zA-Z0-9_-]/g,
      "",
    );
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const filePath = `${folder}/${Date.now()}-${safeName}`;
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    try {
      const supabase = createSupabaseAdminClient();

      const { data: buckets } = await supabase.storage.listBuckets();
      const exists = buckets?.some((b) => b.name === UPLOADS_BUCKET);
      if (!exists) {
        await supabase.storage.createBucket(UPLOADS_BUCKET, {
          public: true,
          fileSizeLimit: 5 * 1024 * 1024,
        });
      }

      const { error: uploadError } = await supabase.storage
        .from(UPLOADS_BUCKET)
        .upload(filePath, buffer, {
          contentType: file.type || "application/octet-stream",
          upsert: true,
        });

      if (!uploadError) {
        const { data: publicUrlData } = supabase.storage
          .from(UPLOADS_BUCKET)
          .getPublicUrl(filePath);

        if (publicUrlData?.publicUrl) {
          return {
            success: true,
            url: publicUrlData.publicUrl,
            fileName: file.name,
            fileSize: file.size,
          };
        }
      }
    } catch (storageErr) {
      console.warn("[supabase-storage] Falling back to data URL:", storageErr);
    }

    const base64 = buffer.toString("base64");
    const mime = file.type || "application/octet-stream";
    const dataUrl = `data:${mime};base64,${base64}`;

    return {
      success: true,
      url: dataUrl,
      fileName: file.name,
      fileSize: file.size,
    };
  } catch (error) {
    console.error("[uploadFileToSupabaseAction] Error:", error);
    return {
      success: false,
      message: error instanceof Error ? error.message : "Failed to upload file.",
    };
  }
}

export async function withdrawMyApplicationAction(applicationId: number) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return {
        status: "ERROR" as const,
        message: "Please sign in first.",
      };
    }

    const res = await withdrawApplicationAction(applicationId, user.id);
    if (!res.success) {
      return {
        status: "ERROR" as const,
        message: res.message || "Could not withdraw application.",
      };
    }

    revalidatePath("/jobs/dashboard/applied-jobs");
    revalidatePath("/jobs/dashboard");
    return {
      status: "SUCCESS" as const,
      message: "Application withdrawn successfully.",
    };
  } catch (error) {
    console.error("[withdrawMyApplicationAction] Error:", error);
    return {
      status: "ERROR" as const,
      message: "Failed to withdraw application.",
    };
  }
}

