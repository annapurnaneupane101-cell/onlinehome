"use server";

import { getCurrentUser } from "@/actions/auth";
import {
  saveJobVacancyAction as rsSaveJobVacancyAction,
  deleteJobAction as rsDeleteJobAction,
  getEmployerJobsAction as rsGetEmployerJobsAction,
  getJobApplicantsAction as rsGetJobApplicantsAction,
  getJobByIdAction as rsGetJobByIdAction,
  toggleCloseJobAction as rsToggleCloseJobAction,
} from "@/actions/jobs";
import { prisma } from "@/lib/jobsewa/prisma";
import { revalidatePath } from "next/cache";

export async function getCurrentEmployerDetails() {
  const user = await getCurrentUser();
  if (!user) return null;

  try {
    const [userRow, empRow] = await Promise.all([
      prisma.user.findUnique({ where: { id: user.id } }),
      prisma.employer.findUnique({ where: { id: user.id } }),
    ]);

    const fallbackEmp = empRow ?? (await prisma.employer.findFirst());

    return {
      id: user.id,
      name: userRow?.name || user.name,
      email: userRow?.email || user.email,
      avatarUrl: fallbackEmp?.avatarUrl || userRow?.avatarUrl || user.avatarUrl || null,
      isProfileCompleted: Boolean(fallbackEmp?.name && fallbackEmp?.location),
      employerDetails: {
        id: user.id,
        name: fallbackEmp?.name || userRow?.name || user.name || "Verified Employer",
        description:
          fallbackEmp?.description || "Leading company hiring top talent across Nepal.",
        organizationType: (fallbackEmp?.organizationType || "Information Technology") as any,
        teamSize: (fallbackEmp?.teamSize || "10-50") as any,
        location: fallbackEmp?.location || "Kathmandu, Nepal",
        websiteUrl: fallbackEmp?.websiteUrl || "https://jobsewa.com.np",
        yearOfEstablishment: fallbackEmp?.yearOfEstablishment
          ? String(fallbackEmp.yearOfEstablishment)
          : "2020",
        bannerImageUrl: fallbackEmp?.bannerImageUrl || undefined,
      },
    };
  } catch (error) {
    console.warn("[getCurrentEmployerDetails] Fallback:", error);
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      avatarUrl: user.avatarUrl || null,
      isProfileCompleted: true,
      employerDetails: {
        id: user.id,
        name: user.name || "Verified Employer",
        description: "Leading company hiring top talent across Nepal.",
        organizationType: "Information Technology" as any,
        teamSize: "10-50" as any,
        location: "Kathmandu, Nepal",
        websiteUrl: "https://jobsewa.com.np",
        yearOfEstablishment: "2020",
        bannerImageUrl: undefined,
      },
    };
  }
}

export async function updateEmployerProfileAction(data: any) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return { status: "ERROR" as const, message: "Unauthorized" };
    }

    if (data?.name || data?.avatarUrl) {
      await prisma.user
        .update({
          where: { id: user.id },
          data: {
            ...(data?.name ? { name: data.name } : {}),
            ...(data?.avatarUrl ? { avatarUrl: data.avatarUrl } : {}),
          },
        })
        .catch(() => null);
    }

    const yearInt = data?.yearOfEstablishment
      ? Number.parseInt(String(data.yearOfEstablishment), 10) || null
      : null;

    await prisma.employer.upsert({
      where: { id: user.id },
      update: {
        ...(data?.name ? { name: data.name } : {}),
        ...(data?.description !== undefined ? { description: data.description } : {}),
        ...(data?.avatarUrl ? { avatarUrl: data.avatarUrl } : {}),
        ...(data?.bannerImageUrl ? { bannerImageUrl: data.bannerImageUrl } : {}),
        ...(data?.organizationType ? { organizationType: data.organizationType } : {}),
        ...(data?.teamSize ? { teamSize: data.teamSize } : {}),
        ...(yearInt !== null ? { yearOfEstablishment: yearInt } : {}),
        ...(data?.websiteUrl !== undefined ? { websiteUrl: data.websiteUrl } : {}),
        ...(data?.location ? { location: data.location } : {}),
      },
      create: {
        id: user.id,
        name: data?.name || user.name,
        description: data?.description || "",
        avatarUrl: data?.avatarUrl || null,
        bannerImageUrl: data?.bannerImageUrl || null,
        organizationType: data?.organizationType || null,
        teamSize: data?.teamSize || null,
        yearOfEstablishment: yearInt,
        websiteUrl: data?.websiteUrl || null,
        location: data?.location || "Kathmandu, Nepal",
      },
    });

    revalidatePath("/jobs/employer-dashboard/settings");
    revalidatePath("/jobs/employer-dashboard");
    return {
      status: "SUCCESS" as const,
      message: "Company profile saved successfully!",
    };
  } catch (error) {
    console.error("[updateEmployerProfileAction] Error:", error);
    return {
      status: "ERROR" as const,
      message: "Failed to update company profile.",
    };
  }
}

export async function getEmployerApplications(employerUserId?: number | string) {
  try {
    const user = await getCurrentUser();
    const userId = employerUserId || user?.id || 1;

    const vacanciesRes = await rsGetEmployerJobsAction(userId);
    if (!vacanciesRes.success || !vacanciesRes.body?.data || vacanciesRes.body.data.length === 0) {
      return [];
    }

    const allApps: any[] = [];
    for (const vacancy of vacanciesRes.body.data) {
      const appsRes = await rsGetJobApplicantsAction(vacancy.id, userId);
      if (appsRes.success && appsRes.body?.data) {
        for (const item of appsRes.body.data) {
          allApps.push({
            application: {
              id: item.id,
              status: item.status || "APPLIED",
              appliedAt: item.createdAt ? new Date(item.createdAt) : new Date(),
              coverLetter: item.note || null,
            },
            job: {
              id: vacancy.id,
              title: vacancy.title,
            },
            user: {
              name: item.applicantName || "Candidate",
              email: item.applicantEmail || "applicant@jobsewa.com.np",
              phoneNumber: item.applicantPhone || null,
              avatarUrl: null,
            },
            resume: item.cvFile
              ? {
                  fileUrl: item.cvFile,
                  fileName: "Resume.pdf",
                  fileSize: 1024 * 500,
                }
              : null,
          });
        }
      }
    }

    return allApps;
  } catch (error) {
    console.warn("getEmployerApplications error:", error);
    return [];
  }
}

export async function getEmployerJobsAction() {
  try {
    const user = await getCurrentUser();
    const userId = user?.id || 1;

    const res = await rsGetEmployerJobsAction(userId);
    if (res.success && res.body?.data) {
      const mappedJobs = res.body.data.map((v) => ({
        id: typeof v.id === "number" ? v.id : parseInt(String(v.id)) || 1,
        title: v.title,
        description: v.description || "",
        tags: v.skills || (v.category ? v.category.replace(/_/g, " ") : null),
        minSalary: v.salaryMin || 0,
        maxSalary: v.salaryMax || 0,
        salaryCurrency: "NPR",
        salaryPeriod: v.salaryPeriod ? v.salaryPeriod.toLowerCase() : "monthly",
        location: v.address || "Kathmandu, Nepal",
        jobType: v.jobType ? v.jobType.toLowerCase().replace(/_/g, "-") : "full-time",
        workType: v.workplace ? v.workplace.toLowerCase().replace(/_/g, "-") : "on-site",
        jobLevel: v.experience || "mid level",
        experience: v.experience || "1-3 years",
        minEducation: v.education || "Bachelor's Degree",
        createdAt: v.createdAt ? new Date(v.createdAt) : new Date(),
        updatedAt: v.createdAt ? new Date(v.createdAt) : new Date(),
        expiresAt: v.deadline ? new Date(v.deadline) : new Date(),
        deletedAt: null,
        isFeatured: true,
        isClosed: Boolean(v.isClosed),
        employerId: typeof userId === "number" ? userId : parseInt(String(userId)) || 1,
        applicantCount: v.applicantCount || 0,
      }));

      return {
        status: "SUCCESS" as const,
        data: mappedJobs as any,
      };
    }

    return {
      status: "SUCCESS" as const,
      data: [],
    };
  } catch (error) {
    console.warn("getEmployerJobsAction error:", error);
    return {
      status: "ERROR" as const,
      message: "Failed to fetch employer jobs",
      data: [],
    };
  }
}

export async function createJobAction(formDataOrObject: any) {
  try {
    const user = await getCurrentUser();
    const userId = user?.id || 1;

    let formData: FormData;
    if (formDataOrObject instanceof FormData) {
      formData = formDataOrObject;
    } else {
      formData = new FormData();
      for (const [key, val] of Object.entries(formDataOrObject)) {
        if (val !== undefined && val !== null) {
          formData.set(key, String(val));
        }
      }
    }

    const res = await rsSaveJobVacancyAction(formData, userId);
    if (!res.success) {
      return {
        status: "ERROR" as const,
        message: res.message || "Failed to create job.",
      };
    }

    revalidatePath("/jobs/employer-dashboard/jobs");
    revalidatePath("/jobs/browse");

    return {
      status: "SUCCESS" as const,
      message: "Job posted successfully!",
    };
  } catch (error) {
    console.error("createJobAction error:", error);
    return {
      status: "ERROR" as const,
      message: "Failed to post job.",
    };
  }
}

export async function updateJobAction(jobIdOrData: any, dataOrJobId?: any) {
  try {
    const user = await getCurrentUser();
    const userId = user?.id || 1;

    let jobId: string | number;
    let payload: any;

    if (typeof jobIdOrData === "string" || typeof jobIdOrData === "number") {
      jobId = jobIdOrData;
      payload = dataOrJobId;
    } else {
      payload = jobIdOrData;
      jobId = dataOrJobId;
    }

    let formData: FormData;
    if (payload instanceof FormData) {
      formData = payload;
    } else {
      formData = new FormData();
      for (const [key, val] of Object.entries(payload || {})) {
        if (val !== undefined && val !== null) {
          formData.set(key, String(val));
        }
      }
    }

    const res = await rsSaveJobVacancyAction(formData, userId, jobId);
    if (!res.success) {
      return {
        status: "ERROR" as const,
        message: res.message || "Failed to update job.",
      };
    }

    revalidatePath("/jobs/employer-dashboard/jobs");
    revalidatePath(`/jobs/${jobId}`);

    return {
      status: "SUCCESS" as const,
      message: "Job updated successfully!",
    };
  } catch (error) {
    console.error("updateJobAction error:", error);
    return {
      status: "ERROR" as const,
      message: "Failed to update job.",
    };
  }
}

export async function deleteJobAction(jobId: string | number) {
  try {
    const user = await getCurrentUser();
    const userId = user?.id || 1;

    const res = await rsDeleteJobAction(jobId, userId);
    if (!res.success) {
      return {
        status: "ERROR" as const,
        message: res.message || "Failed to delete job.",
      };
    }

    revalidatePath("/jobs/employer-dashboard/jobs");
    revalidatePath("/jobs/browse");

    return {
      status: "SUCCESS" as const,
      message: "Job deleted successfully!",
    };
  } catch (error) {
    console.error("deleteJobAction error:", error);
    return {
      status: "ERROR" as const,
      message: "Failed to delete job.",
    };
  }
}

export async function toggleEmployerJobCloseAction(
  jobId: string | number,
  nextClosed: boolean,
) {
  try {
    const user = await getCurrentUser();
    const userId = user?.id || 1;
    const res = await rsToggleCloseJobAction(jobId, nextClosed, userId);
    if (!res.success) {
      return {
        status: "ERROR" as const,
        message: res.message || "Failed to update job status.",
      };
    }

    revalidatePath("/jobs/employer-dashboard/jobs");
    revalidatePath("/jobs/browse");
    revalidatePath(`/jobs/${jobId}`);

    return {
      status: "SUCCESS" as const,
      isClosed: nextClosed,
      message: nextClosed ? "Job marked as closed." : "Job reopened for applications.",
    };
  } catch (error) {
    console.error("toggleEmployerJobCloseAction error:", error);
    return {
      status: "ERROR" as const,
      message: "Failed to update job status.",
    };
  }
}

export async function getJobByIdAction(jobId: string | number) {
  const res = await rsGetJobByIdAction(jobId);
  if (res.success && res.body) {
    const v = res.body;
    return {
      status: "SUCCESS" as const,
      data: {
        id: typeof v.id === "number" ? v.id : parseInt(String(v.id)) || 1,
        title: v.title,
        description: v.description || "",
        tags: v.skills || (v.category ? v.category.replace(/_/g, " ") : null),
        minSalary: v.salaryMin || 0,
        maxSalary: v.salaryMax || 0,
        salaryCurrency: "NPR",
        salaryPeriod: v.salaryPeriod ? v.salaryPeriod.toLowerCase() : "monthly",
        location: v.address || "Kathmandu, Nepal",
        jobType: v.jobType ? v.jobType.toLowerCase().replace(/_/g, "-") : "full-time",
        workType: v.workplace ? v.workplace.toLowerCase().replace(/_/g, "-") : "on-site",
        jobLevel: v.experience || "mid level",
        experience: v.experience || "1-3 years",
        minEducation: v.education || "Bachelor's Degree",
        createdAt: v.createdAt ? new Date(v.createdAt) : new Date(),
        updatedAt: v.createdAt ? new Date(v.createdAt) : new Date(),
        expiresAt: v.deadline ? new Date(v.deadline) : new Date(),
        isFeatured: true,
      },
    };
  }

  return {
    status: "ERROR" as const,
    message: res.message || "Vacancy not found",
    data: null,
  };
}
