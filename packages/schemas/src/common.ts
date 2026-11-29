import { z } from "zod";

export const SUPPORTED_LOCALES = ["en", "ne"] as const;
export type Locale = (typeof SUPPORTED_LOCALES)[number];
export const LocaleSchema = z.enum(SUPPORTED_LOCALES).default("en");

export const CAPABILITIES = [
  "customer",
  "job_seeker",
  "gharbeti",
  "employer",
  "technician",
  "field_agent",
  "support_admin",
  "admin",
] as const;
export type Capability = (typeof CAPABILITIES)[number];
export const CapabilitySchema = z.enum(CAPABILITIES);

export const SELF_SERVICE_CAPABILITIES = ["gharbeti", "employer"] as const;
export type SelfServiceCapability = (typeof SELF_SERVICE_CAPABILITIES)[number];
export const SelfServiceCapabilitySchema = z.enum(SELF_SERVICE_CAPABILITIES);

export const SALARY_CURRENCY = [
  "NPR",
  "USD",
  "EUR",
  "GBP",
  "CAD",
  "AUD",
  "JPY",
  "INR",
] as const;
export type SalaryCurrency = (typeof SALARY_CURRENCY)[number];

export const SALARY_PERIOD = ["hourly", "monthly", "yearly"] as const;
export type SalaryPeriod = (typeof SALARY_PERIOD)[number];

export const JOB_TYPE = ["remote", "hybrid", "on-site"] as const;
export type JobType = (typeof JOB_TYPE)[number];

export const WORK_TYPE = [
  "full-time",
  "part-time",
  "contract",
  "temporary",
  "freelance",
] as const;
export type WorkType = (typeof WORK_TYPE)[number];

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
export type JobLevel = (typeof JOB_LEVEL)[number];

export const MIN_EDUCATION = [
  "none",
  "high school",
  "undergraduate",
  "masters",
  "phd",
] as const;
export type MinEducation = (typeof MIN_EDUCATION)[number];

export const NEPAL_LOCATIONS = [
  "Kalanki, Kathmandu",
  "New Baneshwor, Kathmandu",
  "Koteshwor, Kathmandu",
  "Chabahil, Kathmandu",
  "Gongabu, Kathmandu",
  "Thamel, Kathmandu",
  "Putalisadak, Kathmandu",
  "Balaju, Kathmandu",
  "Maharajgunj, Kathmandu",
  "Budhanilkantha, Kathmandu",
  "Kirtipur, Kathmandu",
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

export const PaginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  lang: LocaleSchema.optional(),
});

export interface ApiMeta {
  locale: Locale;
  page?: number;
  limit?: number;
  total?: number;
  hasMore?: boolean;
}

export interface ApiSuccess<T> {
  ok: true;
  data: T;
  meta?: ApiMeta;
}

export interface ApiError {
  ok: false;
  error: {
    code:
      | "UNAUTHORIZED"
      | "FORBIDDEN"
      | "VALIDATION_ERROR"
      | "NOT_FOUND"
      | "CONFLICT"
      | "BAD_REQUEST"
      | "PAYMENT_VERIFICATION_FAILED"
      | "RATE_LIMITED"
      | "INTERNAL_ERROR";
    message: string;
    details?: unknown;
  };
}

export type ApiResponse<T> = ApiSuccess<T> | ApiError;

export interface LocationDto {
  id: number;
  slug: string;
  name: string;
  nameEn: string;
  nameNe: string;
  district: string;
  districtEn: string;
  districtNe: string;
  province: string;
  latitude: number | null;
  longitude: number | null;
  isKathmanduValley: boolean;
  isPopular: boolean;
}

export const PLATFORM_SUPPORT_CONFIG = {
  addressEn: "In front of Napi Karyalaya, Kalanki, Kathmandu, Nepal",
  addressNe: "कलंकी नापी कार्यालयको ठीक अगाडि, काठमाडौं, नेपाल",
  mapUrl: "https://maps.app.goo.gl/JYHpqdKowzwXacC38",
  mapLatLng: "27.690654,85.282270",
  mapNavigateUrl:
    "https://www.google.com/maps/dir/?api=1&destination=27.690654,85.282270&travelmode=driving&dir_action=navigate",
  primaryPhone: "+9779851331644",
  primaryPhoneDisplay: "9851331644",
  primaryWaDigits: "9779851331644",
  partnerPhone: "+9779823144917",
  partnerPhoneDisplay: "9823144917",
  partnerWaDigits: "9779823144917",
  email: "onlinehome.com.np@gmail.com",
  jobsewaEmail: "jobsewa1@gmail.com",
  facebookUrl: "https://facebook.com/onlinehomenepal",
  instagramUrl: "https://instagram.com/onlinehomenepal",
  youtubeCourseUrl: "https://youtube.com/@online_guru100?si=bupgbN5Bzetg3VMb",
  developerGithubUrl: "https://github.com/ashokneupane100",
  webBaseUrl: "https://onlinehome.com.np",
  jobsewaWebBaseUrl: "https://www.jobsewa.org",
} as const;

export function buildPlatformWhatsAppUrl(
  text: string,
  digits: string = PLATFORM_SUPPORT_CONFIG.primaryWaDigits,
): string {
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

export const whatsappLeadSchema = z.object({
  name: z.string().trim().min(2, "Please enter your full name.").max(120),
  phoneNumber: z.string().trim().min(7, "Please enter a valid phone number.").max(30),
  message: z.string().trim().min(1, "Please write a message.").max(2000),
  source: z.string().trim().min(1).max(80).default("chat_now_whatsapp"),
  jobId: z.coerce.number().int().positive().optional().nullable(),
  jobTitle: z.string().trim().max(200).optional().nullable(),
  companyName: z.string().trim().max(200).optional().nullable(),
});

export type WhatsappLeadInput = z.infer<typeof whatsappLeadSchema>;

export const newsletterSubscribeSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address.").max(200),
});

export type NewsletterSubscribeInput = z.infer<typeof newsletterSubscribeSchema>;
