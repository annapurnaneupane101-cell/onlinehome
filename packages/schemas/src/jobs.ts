import { z } from "zod";
import {
  JOB_LEVEL,
  JOB_TYPE,
  MIN_EDUCATION,
  PaginationQuerySchema,
  SALARY_CURRENCY,
  SALARY_PERIOD,
  WORK_TYPE,
} from "./common";

export const JOB_SORT_OPTIONS = ["latest", "salary_high", "featured"] as const;
export type JobSortOption = (typeof JOB_SORT_OPTIONS)[number];

export const APPLICATION_STATUS_OPTIONS = [
  "APPLIED",
  "REVIEWING",
  "SHORTLISTED",
  "INTERVIEW",
  "HIRED",
  "REJECTED",
] as const;
export type ApplicationStatus = (typeof APPLICATION_STATUS_OPTIONS)[number];

export const NEPAL_JOB_LOCATIONS = [
  "Kathmandu",
  "Lalitpur",
  "Bhaktapur",
  "Kalanki",
  "New Baneshwor",
  "Pokhara",
  "Chitwan",
  "Butwal",
  "Biratnagar",
  "Remote",
] as const;

export const jobQuerySchema = PaginationQuerySchema.extend({
  search: z.string().trim().max(160).optional(),
  location: z.string().trim().max(120).optional(),
  jobType: z.string().trim().optional(),
  workType: z.string().trim().optional(),
  jobLevel: z.string().trim().optional(),
  category: z.string().trim().optional(),
  minSalary: z.coerce.number().int().nonnegative().optional(),
  maxSalary: z.coerce.number().int().nonnegative().optional(),
  sort: z.enum(JOB_SORT_OPTIONS).optional(),
  featured: z.enum(["true", "false"]).optional(),
});
export type JobQueryInput = z.infer<typeof jobQuerySchema>;

export const createJobSchema = z.object({
  title: z.string().trim().min(3, "Job title must be at least 3 characters").max(255),
  titleNe: z.string().trim().max(255).optional().or(z.literal("")),
  description: z.string().trim().min(20, "Description must be at least 20 characters").max(5000),
  descriptionNe: z.string().trim().max(5000).optional().or(z.literal("")),
  companyName: z.string().trim().min(2).max(200).optional(),
  tags: z.string().trim().max(500).optional().or(z.literal("")),
  minSalary: z.coerce.number().int().nonnegative().nullable().optional(),
  maxSalary: z.coerce.number().int().nonnegative().nullable().optional(),
  salaryCurrency: z.enum(SALARY_CURRENCY).default("NPR"),
  salaryPeriod: z.enum(SALARY_PERIOD).default("monthly"),
  location: z.string().trim().min(2).max(255).default("Kathmandu, Nepal"),
  locationNe: z.string().trim().max(255).optional().or(z.literal("")),
  locationId: z.number().int().positive().nullable().optional(),
  /** Exact business coordinates stored privately; public views receive deterministic ~150m offset */
  coordinates: z
    .object({
      lat: z.number().min(-90).max(90),
      lng: z.number().min(-180).max(180),
    })
    .nullable()
    .optional(),
  exactAddress: z.string().trim().max(300).optional().or(z.literal("")),
  jobType: z.enum(JOB_TYPE).default("on-site"),
  workType: z.enum(WORK_TYPE).default("full-time"),
  jobLevel: z.enum(JOB_LEVEL).default("mid level"),
  experience: z.string().trim().max(500).optional().or(z.literal("")),
  minEducation: z.enum(MIN_EDUCATION).default("none"),
  expiresAt: z.string().nullable().optional(),
});
export type CreateJobInput = z.infer<typeof createJobSchema>;

export const updateJobSchema = createJobSchema.partial().extend({
  isClosed: z.boolean().optional(),
});
export type UpdateJobInput = z.infer<typeof updateJobSchema>;

export const updateApplicationStatusSchema = z.object({
  status: z.enum(APPLICATION_STATUS_OPTIONS),
});
export type UpdateApplicationStatusInput = z.infer<typeof updateApplicationStatusSchema>;

export const applicantProfileSchema = z.object({
  fullName: z.string().trim().min(2, "Name must be at least 2 characters").max(160).optional(),
  phone: z.string().trim().max(30).nullable().optional(),
  biography: z.string().trim().max(2500).nullable().optional(),
  location: z.string().trim().max(255).nullable().optional(),
  education: z.string().trim().max(255).nullable().optional(),
  experience: z.string().trim().max(500).nullable().optional(),
  gender: z.string().trim().max(40).nullable().optional(),
  websiteUrl: z.string().trim().max(300).nullable().optional(),
  resumeUrl: z.string().trim().max(1000).nullable().optional(),
  resumeName: z.string().trim().max(255).nullable().optional(),
  resumeSize: z.coerce.number().int().nonnegative().nullable().optional(),
});
export type ApplicantProfileInput = z.infer<typeof applicantProfileSchema>;

export interface ApplicantProfileDto {
  userId: number;
  fullName: string;
  email: string;
  phone: string | null;
  avatarUrl: string | null;
  biography: string | null;
  location: string | null;
  education: string | null;
  experience: string | null;
  gender: string | null;
  websiteUrl: string | null;
  resumeUrl: string | null;
  resumeName: string | null;
  resumeSize: number | null;
  updatedAt: string | null;
}

export const applyJobSchema = z.object({
  applicantName: z.string().trim().min(2, "Please enter your full name"),
  applicantPhone: z.string().trim().min(7, "Please enter a valid contact phone number").max(30),
  applicantEmail: z.string().trim().email().optional().or(z.literal("")),
  applicantLocation: z.string().trim().max(255).optional().or(z.literal("")),
  applicantExperience: z.string().trim().max(500).optional().or(z.literal("")),
  jobNeed: z.string().trim().max(500).optional().or(z.literal("")),
  coverLetter: z.string().trim().max(3000).optional().or(z.literal("")),
  resumeUrl: z.string().trim().optional().or(z.literal("")),
  resumeName: z.string().trim().max(255).optional().or(z.literal("")),
});
export type ApplyJobInput = z.infer<typeof applyJobSchema>;

export interface JobDto {
  id: number;
  source: string;
  title: string;
  titleEn: string;
  titleNe: string | null;
  description: string;
  descriptionEn: string;
  descriptionNe: string | null;
  companyName: string;
  companyLogo: string | null;
  tags: string | null;
  minSalary: number | null;
  maxSalary: number | null;
  salaryCurrency: string;
  salaryPeriod: string;
  location: string;
  locationEn: string;
  locationNe: string | null;
  /** Distorted ~150m public business coordinates, or exact if viewer is Admin/Agent/Employer/Approved */
  coordinates?: { lat: number; lng: number } | null;
  /** Strictly null unless viewer is Admin, Field Agent, Employer owner, or Admin-approved */
  exactAddress?: string | null;
  isApproxLocation?: boolean;
  isExactLocationUnlocked?: boolean;
  jobType: string;
  workType: string;
  jobLevel: string;
  experience: string | null;
  minEducation: string | null;
  isFeatured: boolean;
  isClosed: boolean;
  employerId: number | null;
  expiresAt: string | null;
  createdAt: string;
  applicationsCount?: number;
  isSaved?: boolean;
  hasApplied?: boolean;
}

export interface JobApplicationDto {
  id: number;
  jobId: number;
  jobTitle: string;
  companyName: string;
  applicantId: number;
  applicantName: string;
  /** Strictly masked for employers unless job_vacancy_unlocks.isUnlocked === true */
  applicantEmail: string | null;
  applicantPhone: string | null;
  isContactUnlocked: boolean;
  coverLetter: string | null;
  resumeUrl: string | null;
  resumeName: string | null;
  status: string;
  appliedAt: string;
  trainingStage: string | null;
  trainingFeePaid: boolean;
}
