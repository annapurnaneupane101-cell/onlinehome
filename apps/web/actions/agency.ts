"use server";

import crypto from "crypto";
import { revalidatePath } from "next/cache";
import { invalidateJobCatalogCache } from "@/lib/jobsewa/db";
import { cookies } from "next/headers";
import nodemailer from "nodemailer";
import { prisma } from "@/lib/jobsewa/prisma";
import { getCurrentUser } from "@/actions/auth";
import { saveJobVacancyAction } from "@/actions/jobs";
import { getSupabaseDb } from "@/lib/jobsewa/db";
import { isSmtpConfigured, notifyAdminsOfSupportActivity } from "@/lib/jobsewa/notifications";

export interface AgencySettingsData {
  id: number;
  unlockOriginalPriceNpr: number;
  unlockFeeNpr: number;
  trainingFeeNpr: number;
  esewaId: string;
  esewaName: string;
  esewaQrUrl: string;
  bankName: string;
  bankAccountNumber: string;
  bankAccountName: string;
  bankAccountType: string;
  bankQrUrl: string;
}

const DEFAULT_AGENCY_SETTINGS: AgencySettingsData = {
  id: 1,
  unlockOriginalPriceNpr: 2000,
  unlockFeeNpr: 1000,
  trainingFeeNpr: 500,
  esewaId: "9851451644",
  esewaName: "Ashok Neupane",
  esewaQrUrl: "/payments/esewa-qr.jpg",
  bankName: "Kumari Bank Limited",
  bankAccountNumber: "2040182542300001",
  bankAccountName: "ASHOK NEUPANE",
  bankAccountType: "NAGARIK BACHAT KHATA",
  bankQrUrl: "/payments/kumari-bank-qr.jpg",
};

export async function getAgencySettingsAction(): Promise<AgencySettingsData> {
  try {
    const row = await prisma.agencySetting.findUnique({ where: { id: 1 } });
    if (row) {
      return {
        id: row.id,
        unlockOriginalPriceNpr: row.unlockOriginalPriceNpr,
        unlockFeeNpr: row.unlockFeeNpr,
        trainingFeeNpr: row.trainingFeeNpr,
        esewaId: row.esewaId,
        esewaName: row.esewaName,
        esewaQrUrl: row.esewaQrUrl,
        bankName: row.bankName,
        bankAccountNumber: row.bankAccountNumber,
        bankAccountName: row.bankAccountName,
        bankAccountType: row.bankAccountType,
        bankQrUrl: row.bankQrUrl,
      };
    }

    const created = await prisma.agencySetting.create({
      data: DEFAULT_AGENCY_SETTINGS,
    });
    return created;
  } catch {
    return DEFAULT_AGENCY_SETTINGS;
  }
}

export async function updateAgencySettingsAction(input: Partial<AgencySettingsData>) {
  try {
    const user = await getCurrentUser();
    if (!user?.isAdmin && !user?.isSupportAdmin) {
      return { status: "ERROR" as const, message: "Only Admin can update payment & agency settings." };
    }

    const unlockFeeNpr = Math.max(0, Number(input.unlockFeeNpr ?? 1000) || 1000);
    const unlockOriginalPriceNpr = Math.max(
      unlockFeeNpr,
      Number(input.unlockOriginalPriceNpr ?? 2000) || 2000
    );
    const trainingFeeNpr = Math.max(0, Number(input.trainingFeeNpr ?? 500) || 500);

    const updated = await prisma.agencySetting.upsert({
      where: { id: 1 },
      update: {
        unlockOriginalPriceNpr,
        unlockFeeNpr,
        trainingFeeNpr,
        ...(input.esewaId ? { esewaId: input.esewaId.trim() } : {}),
        ...(input.esewaName ? { esewaName: input.esewaName.trim() } : {}),
        ...(input.bankName ? { bankName: input.bankName.trim() } : {}),
        ...(input.bankAccountNumber
          ? { bankAccountNumber: input.bankAccountNumber.trim() }
          : {}),
        ...(input.bankAccountName ? { bankAccountName: input.bankAccountName.trim() } : {}),
        ...(input.bankAccountType ? { bankAccountType: input.bankAccountType.trim() } : {}),
      },
      create: {
        ...DEFAULT_AGENCY_SETTINGS,
        unlockOriginalPriceNpr,
        unlockFeeNpr,
        trainingFeeNpr,
      },
    });

    revalidatePath("/jobs/admin-dashboard");
    revalidatePath("/jobs/employer-dashboard/applications");

    return {
      status: "SUCCESS" as const,
      message: `Settings saved! Vacancy unlock fee is now Rs. ${updated.unlockFeeNpr.toLocaleString()}.`,
      data: updated,
    };
  } catch (error) {
    console.error("[updateAgencySettingsAction] Error:", error);
    return { status: "ERROR" as const, message: "Could not update agency settings." };
  }
}

export async function getEmployerVacancyUnlocksMap(employerId: number) {
  try {
    const rows = await prisma.jobVacancyUnlock.findMany({
      where: { employerId },
    });
    const map: Record<
      number,
      {
        id: number;
        jobId: number;
        serviceMode: string;
        paymentMethod: string | null;
        amountNpr: number;
        senderPhoneOrId: string | null;
        transactionRef: string | null;
        screenshotUrl: string | null;
        isUnlocked: boolean;
        status: string;
        adminNote: string | null;
        updatedAt: string;
      }
    > = {};

    for (const r of rows) {
      map[r.jobId] = {
        id: r.id,
        jobId: r.jobId,
        serviceMode: r.serviceMode,
        paymentMethod: r.paymentMethod,
        amountNpr: r.amountNpr,
        senderPhoneOrId: r.senderPhoneOrId,
        transactionRef: r.transactionRef,
        screenshotUrl: r.screenshotUrl,
        isUnlocked: r.isUnlocked,
        status: r.status,
        adminNote: r.adminNote,
        updatedAt: r.updatedAt.toISOString(),
      };
    }
    return map;
  } catch {
    return {};
  }
}

/**
 * Option A (Free Agency Service):
 * Employer requests JobSewa Agency to select, train at the Kalanki office, and send staff.
 */
export async function selectAgencyTrainingServiceAction(input: {
  jobId: number;
  jobTitle: string;
}) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return { status: "ERROR" as const, message: "Please sign in first." };
    }

    const settings = await getAgencySettingsAction();

    const record = await prisma.jobVacancyUnlock.upsert({
      where: {
        jobId_employerId: {
          jobId: Number(input.jobId),
          employerId: user.id,
        },
      },
      update: {
        serviceMode: "AGENCY_TRAINING",
        status: "AGENCY_HANDLED",
      },
      create: {
        jobId: Number(input.jobId),
        jobTitle: input.jobTitle || "Job Vacancy",
        employerId: user.id,
        employerName: user.name,
        employerPhone: user.phoneNumber || null,
        employerEmail: user.email,
        serviceMode: "AGENCY_TRAINING",
        amountNpr: settings.unlockFeeNpr,
        isUnlocked: false,
        status: "AGENCY_HANDLED",
      },
    });

    void notifyAdminsOfSupportActivity({
      type: "whatsapp_lead",
      visitorName: user.name,
      visitorPhone: user.phoneNumber || user.email,
      jobTitle: input.jobTitle,
      source: "employer_agency_training_request",
      content: `Employer "${user.name}" chose Free Agency Screening & Training for vacancy "${input.jobTitle}" (Job #${input.jobId}). Please screen, train at Kalanki office, and send candidates.`,
    }).catch(() => null);

    revalidatePath("/jobs/employer-dashboard/applications");
    revalidatePath("/jobs/admin-dashboard");
    revalidatePath("/jobs/agent-dashboard");

    return {
      status: "SUCCESS" as const,
      message:
        "Thank you! Job Sewa Agency will select, train candidates at our Kalanki office, and submit verified employees to you.",
      data: record,
    };
  } catch (error) {
    console.error("[selectAgencyTrainingServiceAction] Error:", error);
    return {
      status: "ERROR" as const,
      message: "Could not save your selection. Please try again.",
    };
  }
}

/**
 * Option B (Paid Per-Vacancy Direct Contact Unlock — Rs. 1,000 default):
 * Employer pays directly to Ashok Neupane's eSewa (9851451644) or Kumari Bank (2040182542300001)
 * with 0% gateway surcharge and submits their sender phone/ID + transaction ref/screenshot.
 */
export async function submitVacancyUnlockPaymentAction(input: {
  jobId: number;
  jobTitle: string;
  paymentMethod: "ESEWA" | "KUMARI_BANK";
  senderPhoneOrId: string;
  transactionRef?: string;
  screenshotUrl?: string;
}) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return { status: "ERROR" as const, message: "Please sign in first." };
    }

    const cleanSender = (input.senderPhoneOrId || "").trim();
    if (cleanSender.length < 6) {
      return {
        status: "ERROR" as const,
        message: "Please enter the eSewa ID or Mobile Number used for payment.",
      };
    }

    const settings = await getAgencySettingsAction();

    const record = await prisma.jobVacancyUnlock.upsert({
      where: {
        jobId_employerId: {
          jobId: Number(input.jobId),
          employerId: user.id,
        },
      },
      update: {
        jobTitle: input.jobTitle || "Job Vacancy",
        employerName: user.name,
        employerPhone: user.phoneNumber || cleanSender,
        employerEmail: user.email,
        serviceMode: "DIRECT_UNLOCK",
        paymentMethod: input.paymentMethod,
        amountNpr: settings.unlockFeeNpr,
        senderPhoneOrId: cleanSender,
        transactionRef: input.transactionRef?.trim() || null,
        screenshotUrl: input.screenshotUrl || null,
        status: "PENDING_VERIFICATION",
      },
      create: {
        jobId: Number(input.jobId),
        jobTitle: input.jobTitle || "Job Vacancy",
        employerId: user.id,
        employerName: user.name,
        employerPhone: user.phoneNumber || cleanSender,
        employerEmail: user.email,
        serviceMode: "DIRECT_UNLOCK",
        paymentMethod: input.paymentMethod,
        amountNpr: settings.unlockFeeNpr,
        senderPhoneOrId: cleanSender,
        transactionRef: input.transactionRef?.trim() || null,
        screenshotUrl: input.screenshotUrl || null,
        isUnlocked: false,
        status: "PENDING_VERIFICATION",
      },
    });

    void notifyAdminsOfSupportActivity({
      type: "whatsapp_lead",
      visitorName: user.name,
      visitorPhone: cleanSender,
      jobTitle: input.jobTitle,
      source: "vacancy_unlock_payment",
      content: `Rs. ${settings.unlockFeeNpr} Unlock Payment Submitted via ${input.paymentMethod} for Vacancy "${input.jobTitle}" (Job #${input.jobId}). Sender: ${cleanSender}. Ref: ${input.transactionRef || "N/A"}. Approve in /admin-dashboard.`,
    }).catch(() => null);

    revalidatePath("/jobs/employer-dashboard/applications");
    revalidatePath("/jobs/admin-dashboard");

    return {
      status: "SUCCESS" as const,
      message: `Payment details submitted! Once verified in our ${
        input.paymentMethod === "ESEWA" ? "eSewa (9851451644)" : "Kumari Bank"
      } account, all applicants' phone numbers and resumes for "${input.jobTitle}" will unlock immediately.`,
      data: record,
    };
  } catch (error) {
    console.error("[submitVacancyUnlockPaymentAction] Error:", error);
    return {
      status: "ERROR" as const,
      message: "Failed to submit payment details. Please try again.",
    };
  }
}

export async function adminReviewVacancyUnlockAction(input: {
  unlockId: number;
  decision: "APPROVED" | "REJECTED";
  adminNote?: string;
}) {
  try {
    const user = await getCurrentUser();
    if (!user?.isAdmin && !user?.isSupportAdmin) {
      return { status: "ERROR" as const, message: "Only Admin can approve or reject payments." };
    }

    const updated = await prisma.jobVacancyUnlock.update({
      where: { id: Number(input.unlockId) },
      data: {
        isUnlocked: input.decision === "APPROVED",
        status: input.decision,
        approvedById: user.id,
        adminNote: input.adminNote?.trim() || null,
      },
    });

    if (input.decision === "APPROVED" && updated.employerEmail) {
      void sendTransactionalEmailSafe({
        to: updated.employerEmail,
        subject: `[Job Sewa] Applicants Unlocked for "${updated.jobTitle}"`,
        heading: "Your Vacancy Applicants Are Now Unlocked!",
        bodyHtml: `
          <p>Namaste <strong>${updated.employerName}</strong>,</p>
          <p>Your payment of <strong>Rs. ${updated.amountNpr.toLocaleString()}</strong> for the vacancy <strong>${updated.jobTitle}</strong> has been verified and approved.</p>
          <p>You now have full access to all applicants' direct phone numbers, email addresses, and CV/resumes for this vacancy inside your Employer Dashboard.</p>
        `,
        ctaLabel: "View Unlocked Applicants",
        ctaPath: "/jobs/employer-dashboard/applications",
      });
    }

    revalidatePath("/jobs/admin-dashboard");
    revalidatePath("/jobs/employer-dashboard/applications");

    return {
      status: "SUCCESS" as const,
      message:
        input.decision === "APPROVED"
          ? `Unlocked all applicants for "${updated.jobTitle}"!`
          : `Marked payment request as rejected.`,
    };
  } catch (error) {
    console.error("[adminReviewVacancyUnlockAction] Error:", error);
    return { status: "ERROR" as const, message: "Could not update unlock status." };
  }
}

/**
 * Persuasive Employer Onboarding (/hire):
 * Lets an employer post a job for FREE in 1 step and captures their Company Name,
 * Contact Name, Email, Phone/WhatsApp, Job Title, Salary, Place, and Description
 * straight into Supabase.
 */
export async function submitEmployerOnboardingJobAction(input: {
  companyName?: string;
  contactName?: string;
  email?: string;
  phoneNumber: string;
  title: string;
  openings?: string;
  minSalary?: string;
  maxSalary?: string;
  location?: string;
  exactAddress?: string;
  exactLat?: number | null;
  exactLng?: number | null;
  jobType?: string;
  description?: string;
}) {
  try {
    const phoneNumber = (input.phoneNumber || "").trim();
    const title = (input.title || "").trim();

    if (!phoneNumber || !title) {
      return {
        status: "ERROR" as const,
        message: "Please fill in your Mobile / WhatsApp Number and Job Title.",
      };
    }

    const phoneDigits = phoneNumber.replace(/\D/g, "") || String(Date.now()).slice(-8);
    const contactName = (input.contactName || input.companyName || "Employer").trim();
    const companyName = (input.companyName || contactName || "Verified Employer").trim();
    const email = (
      input.email?.trim() || `employer_${phoneDigits}@jobsewa.com.np`
    ).toLowerCase();
    const location = (input.location || "Kathmandu, Nepal").trim();
    const description = (input.description || "").trim();

    const currentUser = await getCurrentUser();
    let employerUserId = currentUser?.id;

    if (!employerUserId) {
      // Find or create User + Employer profile in Supabase
      let userRow = await prisma.user.findFirst({
        where: { email: { equals: email, mode: "insensitive" } },
      });

      if (!userRow) {
        const maxRow = await prisma.user.aggregate({ _max: { id: true } });
        const nextId = (maxRow._max.id || 0) + 1;
        const userName = `${email.split("@")[0].replace(/[^a-z0-9_]/gi, "_")}_${nextId}`;
        const defaultHash = crypto.createHash("sha256").update("Password@123").digest("hex");

        userRow = await prisma.user.create({
          data: {
            id: nextId,
            name: contactName,
            userName,
            email,
            passwordHash: defaultHash,
            role: "employer",
            phoneNumber,
          },
        });
      } else {
        userRow = await prisma.user.update({
          where: { id: userRow.id },
          data: {
            phoneNumber: phoneNumber || userRow.phoneNumber,
            ...(userRow.role !== "admin" && userRow.role !== "agent"
              ? { role: "employer" }
              : {}),
          },
        });
      }

      employerUserId = userRow.id;

      await prisma.employer.upsert({
        where: { id: employerUserId },
        update: {
          name: companyName,
          location,
        },
        create: {
          id: employerUserId,
          name: companyName,
          description: `Hiring via Job Sewa (${contactName})`,
          location,
        },
      });

      // Set session cookies so the employer is immediately logged into their Employer Dashboard
      const sessionPayload = {
        id: userRow.id,
        name: userRow.name,
        userName: userRow.userName,
        email: userRow.email,
        role: "employer",
        phoneNumber: userRow.phoneNumber,
      };
      const cookieStore = await cookies();
      cookieStore.set("session", encodeURIComponent(JSON.stringify(sessionPayload)), {
        secure: process.env.NODE_ENV === "production",
        httpOnly: true,
        sameSite: "lax",
        maxAge: 30 * 24 * 60 * 60,
        path: "/",
      });
      cookieStore.set("rs_persona", "employer", { path: "/" });
      cookieStore.set("rs_active_user_id", String(userRow.id), { path: "/" });
      cookieStore.set("jobsewa_visitor_mode", "employer", {
        path: "/",
        maxAge: 90 * 24 * 60 * 60,
      });
    } else {
      // Ensure logged-in user has Employer profile and updated phone
      await prisma.user
        .update({
          where: { id: employerUserId },
          data: {
            phoneNumber: phoneNumber || currentUser?.phoneNumber || null,
            ...(!currentUser?.isAdmin && !currentUser?.isAgent ? { role: "employer" } : {}),
          },
        })
        .catch(() => null);

      await prisma.employer.upsert({
        where: { id: employerUserId },
        update: { name: companyName, location },
        create: {
          id: employerUserId,
          name: companyName,
          location,
        },
      });
    }

    // Build FormData for saveJobVacancyAction
    const formData = new FormData();
    formData.set("title", title);
    formData.set("companyName", companyName);
    formData.set(
      "description",
      description ||
        `${companyName} is hiring for ${title} in ${location}. Contact Job Sewa Agency to apply.`
    );
    formData.set("location", location);
    formData.set("jobType", input.jobType || "full-time");
    formData.set("openings", input.openings || "1");
    if (input.minSalary) formData.set("minSalary", input.minSalary);
    if (input.maxSalary) formData.set("maxSalary", input.maxSalary);
    if (typeof input.exactLat === "number" && Number.isFinite(input.exactLat)) {
      formData.set("exactLat", String(input.exactLat));
    }
    if (typeof input.exactLng === "number" && Number.isFinite(input.exactLng)) {
      formData.set("exactLng", String(input.exactLng));
    }
    if (input.exactAddress) {
      formData.set("exactAddress", input.exactAddress);
    }
    formData.set("contactNumber", phoneNumber);

    const jobRes = await saveJobVacancyAction(formData, employerUserId);
    const createdJobId = jobRes.body?.id ? Number(jobRes.body.id) : null;

    // Record in whatsapp_leads so Admin & Agents see the employer's phone & job post
    try {
      await prisma.whatsappLead.create({
        data: {
          userId: employerUserId,
          name: `${contactName} (${companyName})`,
          phoneNumber,
          jobId: createdJobId,
          jobTitle: title,
          companyName,
          source: "employer_onboarding_hire",
          message: `New Employer Job Post: "${title}" at ${companyName} (${location}). Salary: Rs. ${
            input.minSalary || "Negotiable"
          }. Email: ${email}`,
        },
      });
    } catch {
      // Non-fatal
    }

    if (createdJobId) {
      const settings = await getAgencySettingsAction();
      await prisma.jobVacancyUnlock
        .upsert({
          where: {
            jobId_employerId: {
              jobId: createdJobId,
              employerId: employerUserId,
            },
          },
          update: {},
          create: {
            jobId: createdJobId,
            jobTitle: title,
            employerId: employerUserId,
            employerName: companyName,
            employerPhone: phoneNumber,
            employerEmail: email,
            serviceMode: "AGENCY_TRAINING",
            amountNpr: settings.unlockFeeNpr,
            isUnlocked: false,
            status: "AGENCY_HANDLED",
          },
        })
        .catch(() => null);
    }

    void notifyAdminsOfSupportActivity({
      type: "whatsapp_lead",
      visitorName: `${contactName} (${companyName})`,
      visitorPhone: phoneNumber,
      jobTitle: title,
      companyName,
      source: "employer_onboarding_hire",
      content: `Employer posted free job "${title}" in ${location}. Phone: ${phoneNumber}, Email: ${email}.`,
    }).catch(() => null);

    invalidateJobCatalogCache();
    revalidatePath("/jobs");
    revalidatePath("/jobs/browse");
    revalidatePath("/jobs/employer-dashboard");
    revalidatePath("/jobs/employer-dashboard/jobs");
    revalidatePath("/jobs/admin-dashboard");
    revalidatePath("/jobs/agent-dashboard");

    return {
      status: "SUCCESS" as const,
      message: "Your job vacancy is now live on Job Sewa for free!",
      jobId: createdJobId,
    };
  } catch (error) {
    console.error("[submitEmployerOnboardingJobAction] Error:", error);
    return {
      status: "ERROR" as const,
      message: "Could not publish job right now. Please try again.",
    };
  }
}

/**
 * Admin Action: Create or Promote/Demote users across ADMIN, AGENT, EMPLOYER, EMPLOYEE (applicant)
 */
export async function adminUpsertStaffOrRoleAction(input: {
  userId?: number;
  name?: string;
  email?: string;
  phoneNumber?: string;
  role: "admin" | "agent" | "employer" | "applicant";
}) {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser?.isAdmin && !currentUser?.isSupportAdmin) {
      return { status: "ERROR" as const, message: "Only Admin can manage roles & agents." };
    }

    if (input.userId) {
      const updated = await prisma.user.update({
        where: { id: Number(input.userId) },
        data: {
          role: input.role,
          ...(input.phoneNumber ? { phoneNumber: input.phoneNumber.trim() } : {}),
        },
      });
      revalidatePath("/jobs/admin-dashboard");
      revalidatePath("/jobs/agent-dashboard");
      return {
        status: "SUCCESS" as const,
        message: `${updated.name} (${updated.email}) is now ${input.role.toUpperCase()}.`,
      };
    }

    const email = (input.email || "").trim().toLowerCase();
    const name = (input.name || "").trim();
    const phoneNumber = (input.phoneNumber || "").trim();

    if (!email || !name) {
      return {
        status: "ERROR" as const,
        message: "Please provide Name and Email to add an Agent or User.",
      };
    }

    const existing = await prisma.user.findFirst({
      where: { email: { equals: email, mode: "insensitive" } },
    });

    if (existing) {
      const updated = await prisma.user.update({
        where: { id: existing.id },
        data: {
          name,
          role: input.role,
          phoneNumber: phoneNumber || existing.phoneNumber,
        },
      });
      revalidatePath("/jobs/admin-dashboard");
      return {
        status: "SUCCESS" as const,
        message: `Updated existing user ${updated.name} to role ${input.role.toUpperCase()}.`,
      };
    }

    const maxRow = await prisma.user.aggregate({ _max: { id: true } });
    const nextId = (maxRow._max.id || 0) + 1;
    const defaultHash = crypto.createHash("sha256").update("Password@123").digest("hex");

    const created = await prisma.user.create({
      data: {
        id: nextId,
        name,
        userName: `${email.split("@")[0].replace(/[^a-z0-9_]/gi, "_")}_${nextId}`,
        email,
        passwordHash: defaultHash,
        role: input.role,
        phoneNumber: phoneNumber || null,
      },
    });

    revalidatePath("/jobs/admin-dashboard");
    return {
      status: "SUCCESS" as const,
      message: `Created ${input.role.toUpperCase()} account for ${created.name} (${created.email}, default password: Password@123).`,
    };
  } catch (error) {
    console.error("[adminUpsertStaffOrRoleAction] Error:", error);
    return { status: "ERROR" as const, message: "Failed to update user role." };
  }
}

/**
 * Agent & Admin Action: Update a candidate's training & agency placement stage
 * and optionally send an automated email to the employee.
 */
export async function updateCandidateAgencyStageAction(input: {
  applicationId: number;
  jobId: number;
  applicantId: number;
  applicantEmail?: string;
  applicantName?: string;
  jobTitle?: string;
  stage:
    | "NEW_APPLICANT"
    | "CALLED_TO_OFFICE"
    | "IN_TRAINING"
    | "TRAINED_READY"
    | "SENT_TO_EMPLOYER"
    | "HIRED";
  trainingFeePaid?: boolean;
  trainingFeeAmount?: number;
  agentNotes?: string;
}) {
  try {
    const user = await getCurrentUser();
    if (!user?.isAgent && !user?.isAdmin && !user?.isSupportAdmin) {
      return {
        status: "ERROR" as const,
        message: "Only Job Sewa Admin or Agents can update training pipeline status.",
      };
    }

    const track = await prisma.agencyCandidateTrack.upsert({
      where: { applicationId: Number(input.applicationId) },
      update: {
        stage: input.stage,
        ...(input.trainingFeePaid !== undefined
          ? { trainingFeePaid: Boolean(input.trainingFeePaid) }
          : {}),
        ...(input.trainingFeeAmount !== undefined
          ? { trainingFeeAmount: Number(input.trainingFeeAmount) || 0 }
          : {}),
        ...(input.agentNotes !== undefined ? { agentNotes: input.agentNotes } : {}),
        assignedAgentId: user.id,
        assignedAgentName: user.name,
      },
      create: {
        applicationId: Number(input.applicationId),
        jobId: Number(input.jobId),
        applicantId: Number(input.applicantId),
        stage: input.stage,
        trainingFeePaid: Boolean(input.trainingFeePaid),
        trainingFeeAmount: input.trainingFeeAmount ? Number(input.trainingFeeAmount) : null,
        agentNotes: input.agentNotes || null,
        assignedAgentId: user.id,
        assignedAgentName: user.name,
      },
    });

    if (input.applicantEmail && input.stage === "CALLED_TO_OFFICE") {
      void sendTransactionalEmailSafe({
        to: input.applicantEmail,
        subject: `[Job Sewa] Training & Interview Call for "${input.jobTitle || "Job Vacancy"}"`,
        heading: "You Have Been Selected for Job Sewa Office Screening & Training!",
        bodyHtml: `
          <p>Namaste <strong>${input.applicantName || "Candidate"}</strong>,</p>
          <p>Our recruitment team has matched your profile for the position of <strong>${
            input.jobTitle || "Job Vacancy"
          }</strong>.</p>
          <p>Please visit our office at <strong>In front of Napi Karyalaya, Kalanki, Kathmandu</strong> (or call us at <strong>+977 9851331644</strong>) for your orientation/training session before placement with the employer.</p>
          ${input.agentNotes ? `<p><strong>Agent Note:</strong> ${input.agentNotes}</p>` : ""}
        `,
        ctaLabel: "View My Applied Jobs",
        ctaPath: "/jobs/dashboard/applied-jobs",
      });
    } else if (input.applicantEmail && input.stage === "SENT_TO_EMPLOYER") {
      void sendTransactionalEmailSafe({
        to: input.applicantEmail,
        subject: `[Job Sewa] Your Profile Has Been Submitted to the Employer!`,
        heading: "Training Complete — Profile Submitted to Employer",
        bodyHtml: `
          <p>Namaste <strong>${input.applicantName || "Candidate"}</strong>,</p>
          <p>Congratulations on completing your Job Sewa preparation! We have forwarded your verified profile to the employer for <strong>${
            input.jobTitle || "Job Vacancy"
          }</strong>.</p>
        `,
        ctaLabel: "Check Application Status",
        ctaPath: "/jobs/dashboard/applied-jobs",
      });
    }

    revalidatePath("/jobs/agent-dashboard");
    revalidatePath("/jobs/admin-dashboard");
    revalidatePath("/jobs/dashboard/applied-jobs");

    return {
      status: "SUCCESS" as const,
      message: `Updated candidate stage to ${input.stage.replace(/_/g, " ")}.`,
      data: track,
    };
  } catch (error) {
    console.error("[updateCandidateAgencyStageAction] Error:", error);
    return { status: "ERROR" as const, message: "Could not update candidate stage." };
  }
}

export async function getAdminAndAgentOverviewData() {
  try {
    const [settings, users, unlocks, tracks, leads, db] = await Promise.all([
      getAgencySettingsAction(),
      prisma.user.findMany({ orderBy: { createdAt: "desc" }, take: 200 }),
      prisma.jobVacancyUnlock.findMany({ orderBy: { updatedAt: "desc" } }),
      prisma.agencyCandidateTrack.findMany({ orderBy: { updatedAt: "desc" } }),
      prisma.whatsappLead.findMany({ orderBy: { createdAt: "desc" }, take: 100 }),
      getSupabaseDb(),
    ]);

    const trackByAppId = new Map(tracks.map((t) => [t.applicationId, t]));
    const jobById = new Map(db.jobs.map((j) => [j.id, j]));
    const userById = new Map(users.map((u) => [u.id, u]));

    const enrichedApplications = db.job_applications.map((app) => {
      const job = jobById.get(app.job_id);
      const seeker = userById.get(app.applicant_id);
      const employer = job?.employer_id ? userById.get(job.employer_id) : undefined;
      const track = trackByAppId.get(app.id);

      return {
        id: app.id,
        jobId: app.job_id,
        jobTitle: job?.title || "Job Vacancy",
        companyName: job?.company_name || "Verified Employer",
        jobLocation: job?.location || "Kathmandu, Nepal",
        employerId: job?.employer_id || 1,
        employerPhone: employer?.phoneNumber || null,
        employerEmail: employer?.email || null,
        applicantId: app.applicant_id,
        applicantName: app.applicant_name || seeker?.name || "Candidate",
        applicantEmail: app.applicant_email || seeker?.email || "",
        applicantPhone: app.applicant_phone || seeker?.phoneNumber || "",
        resumeUrl: app.resume_url || null,
        coverLetter: app.cover_letter || null,
        status: app.status,
        appliedAt: app.applied_at,
        agencyStage: track?.stage || "NEW_APPLICANT",
        trainingFeePaid: Boolean(track?.trainingFeePaid),
        trainingFeeAmount: track?.trainingFeeAmount ?? settings.trainingFeeNpr,
        agentNotes: track?.agentNotes || "",
        assignedAgentName: track?.assignedAgentName || null,
      };
    });

    return {
      settings,
      users,
      unlocks,
      leads,
      applications: enrichedApplications,
      jobs: db.jobs.slice(0, 100),
    };
  } catch (error) {
    console.error("[getAdminAndAgentOverviewData] Error:", error);
    return {
      settings: DEFAULT_AGENCY_SETTINGS,
      users: [],
      unlocks: [],
      leads: [],
      applications: [],
      jobs: [],
    };
  }
}

export async function sendTransactionalEmailSafe(input: {
  to: string;
  subject: string;
  heading: string;
  bodyHtml: string;
  ctaLabel?: string;
  ctaPath?: string;
}) {
  if (!isSmtpConfigured() || !input.to || !input.to.includes("@")) return false;
  try {
    const smtpUser = process.env.SMTP_USER!.trim();
    const smtpPass = process.env.SMTP_PASS!.trim();
    const smtpHost = (process.env.SMTP_HOST || "").trim() || "smtp.gmail.com";
    const smtpPort = Number(process.env.SMTP_PORT || "465") || 465;
    const origin =
      process.env.NEXT_PUBLIC_SITE_URL ||
      process.env.SITE_URL ||
      "http://localhost:3000";

    const transporter = nodemailer.createTransport({
      host: smtpHost,
      port: smtpPort,
      secure: smtpPort === 465,
      auth: { user: smtpUser, pass: smtpPass },
    });

    const ctaUrl = `${origin.replace(/\/+$/, "")}${input.ctaPath || "/"}`;

    await transporter.sendMail({
      from: `"Job Sewa Nepal" <${smtpUser}>`,
      to: input.to,
      subject: input.subject,
      html: `
        <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">
          <div style="background:#0d3056;color:#ffffff;padding:18px 22px;">
            <h2 style="margin:0;font-size:18px;">${input.heading}</h2>
          </div>
          <div style="padding:22px;background:#ffffff;color:#0f172a;font-size:14px;line-height:1.6;">
            ${input.bodyHtml}
            ${
              input.ctaLabel
                ? `<div style="margin-top:20px;">
                    <a href="${ctaUrl}" style="display:inline-block;background:#2563eb;color:#ffffff;text-decoration:none;font-weight:bold;padding:11px 18px;border-radius:8px;">${input.ctaLabel}</a>
                  </div>`
                : ""
            }
            <hr style="margin:22px 0;border:none;border-top:1px solid #e2e8f0;" />
            <p style="margin:0;font-size:12px;color:#64748b;">
              Job Sewa Recruitment & Training Center • In front of Napi Karyalaya, Kalanki, Kathmandu • +977 9851331644
            </p>
          </div>
        </div>
      `,
    });
    return true;
  } catch (err) {
    console.warn("[sendTransactionalEmailSafe] Warning:", err);
    return false;
  }
}
