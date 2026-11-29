"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/actions/auth";
import {
  deletePushSubscriptionByEndpointSafe,
  getPublicVapidKey,
  isSmtpConfigured,
  listPushSubscriptionsSafe,
  notifyAdminsOfSupportActivity,
  upsertPushSubscriptionSafe,
} from "@/lib/jobsewa/notifications";
import {
  addSupportAdminRecord,
  getAdminAlertEmailsList,
  getAllAdminPhoneDigitsAsync,
  getSupportAdminDirectory,
  isSupportAdminUser,
  removeSupportAdminRecord,
} from "@/lib/jobsewa/support-admin";
import { normalizeNepalPhoneDigits } from "@/lib/jobsewa/support-config";

export async function getAdminNotificationStatusAction() {
  const user = await getCurrentUser().catch(() => null);
  if (!(await isSupportAdminUser(user))) {
    return {
      authorized: false,
      vapidPublicKey: "",
      smtpConfigured: false,
      subscriptionCount: 0,
      adminPhones: [] as string[],
      alertEmails: [] as string[],
    };
  }

  const [subs, adminPhones] = await Promise.all([
    listPushSubscriptionsSafe(),
    getAllAdminPhoneDigitsAsync(),
  ]);

  return {
    authorized: true,
    vapidPublicKey: getPublicVapidKey(),
    smtpConfigured: isSmtpConfigured(),
    subscriptionCount: subs.length,
    adminPhones,
    alertEmails: getAdminAlertEmailsList(),
  };
}

export async function saveAdminPushSubscriptionAction(input: {
  endpoint: string;
  p256dh: string;
  auth: string;
  userAgent?: string | null;
}) {
  const user = await getCurrentUser().catch(() => null);
  if (!(await isSupportAdminUser(user))) {
    return { success: false, message: "Support admin login required." };
  }

  if (!input.endpoint || !input.p256dh || !input.auth) {
    return { success: false, message: "Incomplete browser push subscription." };
  }

  const ok = await upsertPushSubscriptionSafe({
    userId: user?.id ?? null,
    phoneNumber: user?.phoneNumber ?? null,
    endpoint: input.endpoint,
    p256dh: input.p256dh,
    auth: input.auth,
    userAgent: input.userAgent ?? null,
  });

  if (!ok) {
    return { success: false, message: "Could not save push subscription." };
  }

  return { success: true, message: "Browser push notifications enabled." };
}

export async function removeAdminPushSubscriptionAction(endpoint: string) {
  const user = await getCurrentUser().catch(() => null);
  if (!(await isSupportAdminUser(user))) {
    return { success: false };
  }

  if (endpoint) {
    await deletePushSubscriptionByEndpointSafe(endpoint);
  }
  return { success: true };
}

export async function sendTestAdminAlertAction() {
  const user = await getCurrentUser().catch(() => null);
  if (!(await isSupportAdminUser(user))) {
    return {
      success: false,
      message: "Support admin authorization required.",
      pushSent: 0,
      emailSent: 0,
    };
  }

  const result = await notifyAdminsOfSupportActivity({
    type: "whatsapp_lead",
    visitorName: "Job Sewa Test Alert",
    visitorPhone: user?.phoneNumber || "+9779851331644",
    content:
      "Test notification from Job Sewa Admin Inbox — Push & Email alerts are active.",
  });

  return {
    success: true,
    pushSent: result.pushSent,
    emailSent: result.emailSent,
  };
}

export async function getSupportAdminDirectoryAction() {
  const user = await getCurrentUser().catch(() => null);
  if (!(await isSupportAdminUser(user))) return [];
  return getSupportAdminDirectory();
}

export async function addSupportAdminAction(input: {
  name: string;
  phoneNumber: string;
  email?: string;
}) {
  const user = await getCurrentUser().catch(() => null);
  if (!(await isSupportAdminUser(user))) {
    return { success: false, message: "Support admin login required." };
  }

  const cleanName = (input.name || "").trim();
  const digits = normalizeNepalPhoneDigits(input.phoneNumber);
  const cleanEmail = (input.email || "").trim().toLowerCase() || null;

  if (cleanName.length < 2) {
    return { success: false, message: "Please enter the admin's name." };
  }
  if (digits.length < 7 || digits.length > 15) {
    return {
      success: false,
      message: "Please enter a valid mobile / WhatsApp number.",
    };
  }
  if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return { success: false, message: "Please enter a valid email address." };
  }

  try {
    await addSupportAdminRecord({
      name: cleanName,
      phoneNumber: input.phoneNumber,
      email: cleanEmail,
    });
    revalidatePath("/jobs/support-inbox");
    return { success: true, message: `${cleanName} added to support team.` };
  } catch (err) {
    console.error("[addSupportAdminAction] Error:", err);
    return {
      success: false,
      message: "Could not save admin (email or number may already exist).",
    };
  }
}

export async function removeSupportAdminAction(id: number) {
  const user = await getCurrentUser().catch(() => null);
  if (!(await isSupportAdminUser(user))) {
    return { success: false, message: "Support admin login required." };
  }

  if (!Number.isInteger(id) || id <= 0) {
    return { success: false, message: "Invalid admin entry." };
  }

  await removeSupportAdminRecord(id);
  revalidatePath("/jobs/support-inbox");
  return { success: true };
}
