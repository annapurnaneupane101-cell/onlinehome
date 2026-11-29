import "server-only";
import { prisma } from "@/lib/jobsewa/prisma";
import {
  DEFAULT_ADMIN_PHONE_DIGITS,
  JOBSEWA_OFFICE,
  normalizeNepalPhoneDigits,
} from "@/lib/jobsewa/support-config";

function parseCsvList(raw?: string | null): string[] {
  return (raw || "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function hasSupportAdminDelegate(): boolean {
  return Boolean((prisma as unknown as Record<string, unknown>).supportAdmin);
}

export function getAdminPhoneDigitsList(): string[] {
  const envPhones = parseCsvList(process.env.ADMIN_SUPPORT_PHONES)
    .map((phone) => normalizeNepalPhoneDigits(phone))
    .filter(Boolean);

  return Array.from(
    new Set([...DEFAULT_ADMIN_PHONE_DIGITS, ...envPhones])
  );
}

export function getAdminSupportEmailsList(): string[] {
  return Array.from(
    new Set(
      parseCsvList(process.env.ADMIN_SUPPORT_EMAILS).map((email) =>
        email.toLowerCase()
      )
    )
  );
}

export function getAdminAlertEmailsList(): string[] {
  const alertEmails = parseCsvList(process.env.ADMIN_ALERT_EMAILS);
  const supportEmails = getAdminSupportEmailsList();
  return Array.from(
    new Set([...alertEmails, ...supportEmails].map((e) => e.toLowerCase()))
  );
}

export interface SupportAdminEntry {
  id: number | null;
  name: string;
  phoneNumber: string;
  email: string | null;
  isActive: boolean;
  isCore: boolean;
}

interface SqlSupportAdminRow {
  id: number;
  name: string;
  phone_number: string;
  email: string | null;
  is_active: boolean;
}

export async function listDbSupportAdminsSafe(): Promise<SupportAdminEntry[]> {
  try {
    if (hasSupportAdminDelegate()) {
      const rows = await prisma.supportAdmin.findMany({
        orderBy: { createdAt: "asc" },
      });
      return rows.map((row) => ({
        id: row.id,
        name: row.name,
        phoneNumber: row.phoneNumber,
        email: row.email,
        isActive: row.isActive,
        isCore: false,
      }));
    }

    const rows = await prisma.$queryRawUnsafe<SqlSupportAdminRow[]>(
      `SELECT id, name, phone_number, email, is_active FROM support_admins ORDER BY created_at ASC`
    );
    return rows.map((row) => ({
      id: Number(row.id),
      name: row.name,
      phoneNumber: row.phone_number,
      email: row.email,
      isActive: Boolean(row.is_active),
      isCore: false,
    }));
  } catch {
    return [];
  }
}

export async function getAllAdminPhoneDigitsAsync(): Promise<string[]> {
  const staticPhones = getAdminPhoneDigitsList();
  const dbRows = await listDbSupportAdminsSafe();
  const dbPhones = dbRows
    .filter((r) => r.isActive)
    .map((r) => normalizeNepalPhoneDigits(r.phoneNumber))
    .filter(Boolean);

  return Array.from(new Set([...staticPhones, ...dbPhones]));
}

export async function getAllAdminSupportEmailsAsync(): Promise<string[]> {
  const staticEmails = getAdminSupportEmailsList();
  const dbRows = await listDbSupportAdminsSafe();
  const dbEmails = dbRows
    .filter((r) => r.isActive && r.email)
    .map((r) => r.email!.trim().toLowerCase())
    .filter(Boolean);

  return Array.from(new Set([...staticEmails, ...dbEmails]));
}

export async function getSupportAdminDirectory(): Promise<SupportAdminEntry[]> {
  const dbRows = await listDbSupportAdminsSafe();
  const dbPhoneMap = new Map<string, SupportAdminEntry>();
  for (const row of dbRows) {
    const key = normalizeNepalPhoneDigits(row.phoneNumber);
    if (key) dbPhoneMap.set(key, row);
  }

  const coreEntries: SupportAdminEntry[] = [
    {
      id: null,
      name: "Primary WhatsApp Desk",
      phoneNumber: JOBSEWA_OFFICE.primaryPhone,
      email: getAdminAlertEmailsList()[0] || null,
      isActive: true,
      isCore: true,
    },
    {
      id: null,
      name: "Partner Admin Desk",
      phoneNumber: JOBSEWA_OFFICE.partnerPhone,
      email: getAdminAlertEmailsList()[1] || null,
      isActive: true,
      isCore: true,
    },
  ];

  const envExtraPhones = getAdminPhoneDigitsList().filter(
    (digits) =>
      digits !== normalizeNepalPhoneDigits(JOBSEWA_OFFICE.primaryPhone) &&
      digits !== normalizeNepalPhoneDigits(JOBSEWA_OFFICE.partnerPhone)
  );

  for (const digits of envExtraPhones) {
    if (!dbPhoneMap.has(digits)) {
      coreEntries.push({
        id: null,
        name: "Configured Env Admin",
        phoneNumber: `+977${digits}`,
        email: null,
        isActive: true,
        isCore: true,
      });
    }
  }

  const coreDigitsSet = new Set(
    coreEntries.map((c) => normalizeNepalPhoneDigits(c.phoneNumber))
  );

  const customRows = dbRows.filter(
    (row) => !coreDigitsSet.has(normalizeNepalPhoneDigits(row.phoneNumber))
  );

  return [...coreEntries, ...customRows];
}

export async function addSupportAdminRecord(input: {
  name: string;
  phoneNumber: string;
  email?: string | null;
}) {
  const cleanName = input.name.trim();
  const digits = normalizeNepalPhoneDigits(input.phoneNumber);
  const formattedPhone = digits.length === 10 ? `+977${digits}` : input.phoneNumber.trim();
  const cleanEmail = input.email?.trim().toLowerCase() || null;

  if (hasSupportAdminDelegate()) {
    await prisma.supportAdmin.upsert({
      where: { phoneNumber: formattedPhone },
      update: {
        name: cleanName,
        email: cleanEmail,
        isActive: true,
      },
      create: {
        name: cleanName,
        phoneNumber: formattedPhone,
        email: cleanEmail,
        isActive: true,
      },
    });
    return;
  }

  await prisma.$executeRawUnsafe(
    `INSERT INTO support_admins (name, phone_number, email, is_active, created_at)
     VALUES ($1, $2, $3, true, NOW())
     ON CONFLICT (phone_number) DO UPDATE SET
       name = EXCLUDED.name,
       email = COALESCE(EXCLUDED.email, support_admins.email),
       is_active = true`,
    cleanName,
    formattedPhone,
    cleanEmail
  );
}

export async function removeSupportAdminRecord(id: number): Promise<void> {
  if (hasSupportAdminDelegate()) {
    await prisma.supportAdmin.deleteMany({ where: { id } });
    return;
  }
  await prisma.$executeRawUnsafe(
    `DELETE FROM support_admins WHERE id = $1`,
    id
  );
}

export function isStaticSupportAdminUser(
  user?: {
    id?: number;
    phoneNumber?: string | null;
    email?: string | null;
  } | null
): boolean {
  if (!user) return false;

  const normalizedPhone = normalizeNepalPhoneDigits(user.phoneNumber);
  if (normalizedPhone && getAdminPhoneDigitsList().includes(normalizedPhone)) {
    return true;
  }

  const normalizedEmail = (user.email || "").trim().toLowerCase();
  if (
    normalizedEmail &&
    getAdminSupportEmailsList().includes(normalizedEmail)
  ) {
    return true;
  }

  return false;
}

export async function isSupportAdminUser(
  user?: {
    id?: number;
    phoneNumber?: string | null;
    email?: string | null;
  } | null
): Promise<boolean> {
  if (!user) return false;
  if (isStaticSupportAdminUser(user)) return true;

  const normalizedPhone = normalizeNepalPhoneDigits(user.phoneNumber);
  const normalizedEmail = (user.email || "").trim().toLowerCase();
  if (!normalizedPhone && !normalizedEmail) return false;

  const [dbPhones, dbEmails] = await Promise.all([
    getAllAdminPhoneDigitsAsync(),
    getAllAdminSupportEmailsAsync(),
  ]);

  if (normalizedPhone && dbPhones.includes(normalizedPhone)) return true;
  if (normalizedEmail && dbEmails.includes(normalizedEmail)) return true;

  return false;
}
