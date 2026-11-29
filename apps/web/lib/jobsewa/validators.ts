import {
  LayoutDashboard,
  Search,
  Briefcase,
  Bookmark,
  Settings,
  Plus,
  User,
  RefreshCw,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

export const SESSION_LIFETIME = 30 * 24 * 60 * 60;
export const SESSION_REFRESH_TIME = SESSION_LIFETIME / 2;

export const SALARY_CURRENCY = [
  "USD",
  "EUR",
  "GBP",
  "CAD",
  "AUD",
  "JPY",
  "INR",
  "NPR",
] as const;

export const SALARY_PERIOD = ["hourly", "monthly", "yearly"] as const;

export const JOB_TYPE = ["remote", "hybrid", "on-site"] as const;

export const WORK_TYPE = [
  "full-time",
  "part-time",
  "contract",
  "temporary",
  "freelance",
] as const;

export const JOB_LEVEL = [
  "internship",
  "entry level",
  "junior",
  "mid level",
  "senior level",
  "lead",
  "manager",
  "director",
  "executive",
] as const;

export const MIN_EDUCATION = [
  "none",
  "high school",
  "undergraduate",
  "masters",
  "phd",
] as const;

export const NEPAL_LOCATIONS = [
  "Kalanki, Kathmandu",
  "Baneshwor, Kathmandu",
  "Koteshwor, Kathmandu",
  "Chabahil, Kathmandu",
  "Gongabu, Kathmandu",
  "Thamel, Kathmandu",
  "Putalisadak, Kathmandu",
  "Kathmandu",
  "Lalitpur",
  "Bhaktapur",
  "Pokhara",
  "Chitwan",
  "Biratnagar",
  "Itahari",
  "Dharan",
  "Butwal",
  "Bhairahawa",
  "Birgunj",
  "Hetauda",
  "Janakpur",
  "Damak",
  "Birtamode",
  "Nepalgunj",
  "Dhangadhi",
  "Remote",
] as const;

export const JOB_CATEGORIES = [
  "IT & Software",
  "Accounting, Finance & Sahakari",
  "Sales & Marketing",
  "Front Desk & Receptionist",
  "Hotel, Restaurant, Cook & Barista",
  "Driver & Delivery Rider",
  "Customer Support & Call Center",
  "Teaching & Education",
  "Healthcare, Nursing & Pharmacy",
  "Engineering & Construction",
  "Security & Office Helper",
  "Design & Creative",
] as const;

// =====================================================
// NAVIGATION TYPES
// =====================================================
export interface NavItem {
  name: string;
  href: string;
  icon: LucideIcon;
  exact?: boolean;
  badge?: number | "dynamic";
}

// =====================================================
// APPLICANT DASHBOARD NAVIGATION
// =====================================================
/**
 * Applicant Dashboard Navigation Items
 * Based on folder structure: app/(applicants)/dashboard/
 */
export const applicantNavItems: NavItem[] = [
  {
    name: "Home",
    href: "/jobs/dashboard",
    icon: LayoutDashboard,
    exact: true, // Exact match only for home
  },
  {
    name: "Find Jobs",
    href: "/jobs/browse",
    icon: Search,
  },
  {
    name: "Applied",
    href: "/jobs/dashboard/applied-jobs",
    icon: Briefcase,
    badge: "dynamic", // Will show count of applied jobs
  },
  {
    name: "Liked Jobs",
    href: "/jobs/dashboard/saved-jobs",
    icon: Bookmark,
    badge: "dynamic", // Will show count of saved jobs
  },
  {
    name: "Settings",
    href: "/jobs/dashboard/settings",
    icon: Settings,
  },
];

// =====================================================
// EMPLOYER DASHBOARD NAVIGATION
// =====================================================
/**
 * Employer Dashboard Navigation Items
 * Based on folder structure: app/employer-dashboard/
 */
// =====================================================
// EMPLOYER DASHBOARD NAVIGATION
// =====================================================
export const employerNavItems: NavItem[] = [
  {
    name: "Overview",
    href: "/jobs/employer-dashboard",
    icon: LayoutDashboard,
    exact: true, // Exact match for dashboard home
  },
  {
    name: "Applications",
    href: "/jobs/employer-dashboard/applications",
    icon: User,
  },
  {
    name: "Post a Job",
    href: "/jobs/employer-dashboard/jobs/create",
    icon: Plus,
  },
  {
    name: "My Jobs",
    href: "/jobs/employer-dashboard/jobs",
    icon: Briefcase,
    // Note: If your active link logic highlights "My Jobs" when you are on "/jobs/create",
    // you might need to add `exact: true` here depending on your navigation-utils setup!
  },
  {
    name: "Room Sewa Sync",
    href: "/jobs/roomsewa-sync",
    icon: RefreshCw,
  },
  {
    name: "Settings",
    href: "/jobs/employer-dashboard/settings",
    icon: Settings,
  },
];

// const navigationItems = [
//   { name: "Overview", icon: LayoutDashboard, href: base + "/" },
//   { name: "Applications", icon: User, href: base + "/applications" },
//   { name: "Post a Job", icon: Plus, href: base + "/jobs/create" },
//   { name: "My Jobs", icon: Briefcase, href: base + "/jobs/browse" },
//   { name: "Settings", icon: Settings, href: base + "/settings" },
// ];

import { z } from "zod";

// ============================================================================
// 1. AUTH SCHEMAS
// ============================================================================

export const registerUserSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 char long")
    .max(255, "Name must not exceed 255 characters"),

  userName: z
    .string()
    .trim()
    .min(3, "Username must be at least 3 characters long")
    .max(255, "Username must not exceed 255 characters")
    .regex(
      /^[a-zA-Z0-9_-]+$/,
      "Username can only contain letters, numbers, underscores, and hyphens",
    ),

  email: z
    .email("Please enter a valid email address ")
    .trim()
    .max(255, "Email must not exceed 255 characters")
    .toLowerCase(),

  password: z
    .string()
    .min(8, "Password must be at least 8 characters long")
    .regex(
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/,
      "Password must contain at least one lowercase letter, one uppercase letter, and one number",
    ),

  role: z
    .enum(["applicant", "employer"], {
      error: "Role must be an applicant or employer",
    })
    .default("applicant"),

  phoneNumber: z
    .string()
    .trim()
    .min(7, "Please enter a valid mobile / WhatsApp number")
    .max(30, "Phone number must not exceed 30 characters")
    .refine((val) => {
      const digits = val.replace(/\D/g, "");
      return digits.length >= 7 && digits.length <= 15;
    }, "Please enter a valid 7 to 15 digit mobile number"),
});

export type RegisterUserData = z.infer<typeof registerUserSchema>;

export const registerUserWithConfirmSchema = registerUserSchema
  .extend({
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords don't match",
    path: ["confirmPassword"],
  });

export type RegisterUserWithConfirmData = z.infer<
  typeof registerUserWithConfirmSchema
>;

export const loginUserSchema = z.object({
  email: z
    .email("Please enter a valid email address ")
    .trim()
    .max(255, "Email must not exceed 255 characters")
    .toLowerCase(),

  password: z.string().min(8, "Password must be at least 8 characters long"),
});

export type LoginUserData = z.infer<typeof loginUserSchema>;

// ============================================================================
// 2. APPLICANT & JOB APPLICATION SCHEMAS
// ============================================================================

const GENDER_OPTIONS = ["male", "female", "other"] as const;
const MARITAL_STATUS_OPTIONS = ["single", "married", "divorced"] as const;

const EDUCATION_OPTIONS = [
  "none",
  "high school",
  "undergraduate",
  "masters",
  "phd",
] as const;

export const applicantSettingsSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.email("Invalid email address"),
  phoneNumber: z.string().min(10, "Phone number must be at least 10 digits"),
  location: z.string().min(2, "Location is required"),
  dateOfBirth: z.string().refine((val) => !isNaN(Date.parse(val)), {
    message: "Invalid date of birth",
  }),
  nationality: z.string().min(2, "Nationality is required"),
  gender: z.enum(GENDER_OPTIONS, {
    error: () => "Please select a gender",
  }),
  maritalStatus: z.enum(MARITAL_STATUS_OPTIONS, {
    error: () => "Please select a marital status",
  }),
  education: z.enum(EDUCATION_OPTIONS, {
    error: () => "Please select your education level",
  }),
  experience: z.string().min(1, "Experience is required"),
  websiteUrl: z.url("Invalid URL").optional().or(z.literal("")),
  biography: z
    .string()
    .max(500, "Bio must be less than 500 characters")
    .optional(),
  avatarUrl: z.string().optional(),
  resumeUrl: z
    .string()
    .refine(
      (val) =>
        val === "" || val.startsWith("/") || z.url().safeParse(val).success,
      { message: "Invalid URL" },
    )
    .optional()
    .or(z.literal("")),
  resumeName: z.string().optional(),
  resumeSize: z.int().optional(),
});

export type ApplicantSettingsSchema = z.infer<typeof applicantSettingsSchema>;

export const applyJobSchema = z.object({
  jobId: z.number(),
  applicantName: z.string().trim().min(2, "Please enter your full name"),
  applicantPhone: z
    .string()
    .trim()
    .min(7, "Please enter a valid mobile / WhatsApp number (at least 7 digits)"),
  applicantEmail: z
    .string()
    .trim()
    .email("Please enter a valid email address")
    .optional()
    .or(z.literal("")),
  applicantLocation: z.string().trim().max(150).optional().or(z.literal("")),
  applicantExperience: z.string().trim().max(150).optional().or(z.literal("")),
  coverLetter: z.string().optional(),
  resumeUrl: z.string().optional(),
  resumeName: z.string().optional(),
  resumeId: z.number().optional(),
});

export type ApplyJobSchema = z.infer<typeof applyJobSchema>;

// ============================================================================
// 3. EMPLOYER PROFILE SCHEMAS
// ============================================================================

export const organizationTypes = [
  "development",
  "business",
  "finance & accounting",
  "it & software",
  "office productivity",
  "personal development",
  "design",
  "marketing",
  "photography & video",
  "healthcare",
  "education",
  "retail",
  "manufacturing",
  "hospitality",
  "consulting",
  "real estate",
  "legal",
  "other",
] as const;

export const teamSizes = [
  "1",
  "2-10",
  "11-50",
  "51-200",
  "201-500",
  "501-1000",
  "1001+",
] as const;

export const employerProfileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Company name must be at least 2 characters long")
    .max(255, "Company name must not exceed 255 characters"),

  description: z
    .string()
    .trim()
    .min(10, "Description must be at least 10 characters long")
    .max(2000, "Description must not exceed 2000 characters"),

  organizationType: z.enum(organizationTypes, {
    error: "Please select a valid organization type",
  }),

  teamSize: z.enum(teamSizes, { error: "Please select a valid team size" }),

  yearOfEstablishment: z
    .string()
    .trim()
    .regex(/^\d{4}$/, "Please enter a valid 4-digit year")
    .refine(
      (year) => {
        const yearNum = parseInt(year);
        const currentYear = new Date().getFullYear();
        return yearNum >= 1800 && yearNum <= currentYear;
      },
      {
        message: "Please enter a valid year between 1800 and current year",
      },
    ),

  websiteUrl: z
    .url("Please enter a valid URL (e.g., https://example.com)")
    .trim()
    .max(500, "Website URL must not exceed 500 characters")
    .optional()
    .or(z.literal("")),

  location: z
    .string()
    .trim()
    .min(2, "Location must be at least 2 characters long")
    .max(255, "Location must not exceed 255 characters")
    .optional()
    .or(z.literal("")),

  avatarUrl: z
    .string()
    .trim()
    .refine(
      (val) => val.startsWith("/") || z.url().safeParse(val).success,
      "Please upload the image",
    ),

  bannerImageUrl: z
    .string()
    .trim()
    .refine(
      (val) =>
        val === "" || val.startsWith("/") || z.url().safeParse(val).success,
      "Please upload the image",
    )
    .optional()
    .or(z.literal("")),
});

export type EmployerProfileData = z.infer<typeof employerProfileSchema>;

// ============================================================================
// 4. JOB POSTING SCHEMAS & TYPES
// ============================================================================

export type JobType = (typeof JOB_TYPE)[number];
export type WorkType = (typeof WORK_TYPE)[number];
export type JobLevel = (typeof JOB_LEVEL)[number];
export type SalaryCurrency = (typeof SALARY_CURRENCY)[number];
export type SalaryPeriod = (typeof SALARY_PERIOD)[number];
export type MinEducation = (typeof MIN_EDUCATION)[number];

export interface Job {
  id: number;
  title: string;
  description: string;
  employerId: number;

  jobType: JobType;
  workType: WorkType;
  jobLevel: JobLevel;

  location: string | null;
  tags: string | null;

  minSalary: number | null;
  maxSalary: number | null;
  salaryCurrency: SalaryCurrency | null;
  salaryPeriod: SalaryPeriod | null;

  minEducation: MinEducation | null;
  experience: string | null;

  expiresAt: Date | null;
  isClosed?: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface JobCardProps {
  job: Job;
  onEdit?: (jobId: number) => void;
  onDelete?: (jobId: number) => void;
  onToggleClose?: (jobId: number, nextClosed: boolean) => void;
}

export const jobSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(3, "Job title must be at least 3 characters long")
      .max(255, "Job title must not exceed 255 characters"),
    description: z
      .string()
      .trim()
      .min(50, "Description must be at least 50 characters long")
      .max(5000, "Description must not exceed 5000 characters"),
    tags: z
      .string()
      .trim()
      .max(500, "Tags must not exceed 500 characters")
      .optional()
      .or(z.literal("")),
    minSalary: z
      .union([z.number(), z.string()])
      .optional()
      .transform((v) => {
        if (v === "" || v === undefined || v === null) return null;
        return typeof v === "number" ? v : Number(v);
      })
      .nullable(),
    maxSalary: z
      .union([z.number(), z.string()])
      .optional()
      .transform((v) => {
        if (v === "" || v === undefined || v === null) return null;
        return typeof v === "number" ? v : Number(v);
      })
      .nullable(),
    salaryCurrency: z
      .enum(SALARY_CURRENCY, {
        error: "Please select a valid currency",
      })
      .optional(),
    salaryPeriod: z
      .enum(SALARY_PERIOD, {
        error: "Please select a valid salary period",
      })
      .optional(),
    location: z
      .string()
      .trim()
      .min(2, "Location must be at least 2 characters long")
      .max(255, "Location must not exceed 255 characters")
      .optional()
      .or(z.literal("")),
    jobType: z.enum(JOB_TYPE, {
      error: "Please select a valid job type",
    }),
    workType: z.enum(WORK_TYPE, {
      error: "Please select a valid work type",
    }),
    jobLevel: z.enum(JOB_LEVEL, {
      error: "Please select a valid job level",
    }),
    experience: z
      .string()
      .trim()
      .max(1000, "Experience requirements must not exceed 1000 characters")
      .optional()
      .or(z.literal("")),
    minEducation: z
      .enum(MIN_EDUCATION, {
        error: "Please select a valid education level",
      })
      .optional(),
    expiresAt: z
      .union([z.string(), z.date()])
      .optional()
      .transform((v) => {
        if (!v || v === "") return null;
        if (v instanceof Date) return v;
        return new Date(v);
      })
      .refine(
        (date) => {
          if (!date) return true;
          const today = new Date();
          today.setHours(0, 0, 0, 0);
          return date >= today;
        },
        {
          message: "Expiry date must be today or in the future",
        },
      )
      .nullable(),
  })
  .refine(
    (data) => {
      if (data.minSalary && data.maxSalary) {
        return data.minSalary <= data.maxSalary;
      }
      return true;
    },
    {
      message: "Maximum salary must be greater than or equal to minimum salary",
      path: ["maxSalary"],
    },
  )
  .refine(
    (data) => {
      const hasSalaryInfo =
        data.minSalary ||
        data.maxSalary ||
        data.salaryCurrency ||
        data.salaryPeriod;

      if (hasSalaryInfo) {
        return data.salaryCurrency && data.salaryPeriod;
      }
      return true;
    },
    {
      message: "Currency and period are required when salary is specified",
      path: ["salaryCurrency"],
    },
  );

export type JobFormData = z.infer<typeof jobSchema>;
