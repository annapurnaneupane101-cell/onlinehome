import "server-only";
import { sendNotification, setVapidDetails } from "web-push";
import nodemailer from "nodemailer";
import { prisma } from "@/lib/jobsewa/prisma";
import {
  getAdminAlertEmailsList,
  getAllAdminPhoneDigitsAsync,
  getAllAdminSupportEmailsAsync,
} from "@/lib/jobsewa/support-admin";
import {
  normalizeNepalPhoneDigits,
  toWhatsAppDigits,
} from "@/lib/jobsewa/support-config";
import { getExternalJobSewaOrigin, toJobPath } from "@/lib/jobsewa/routes";

export interface SupportAlertEvent {
  type: "chat_start" | "chat_message" | "whatsapp_lead";
  visitorName: string;
  visitorPhone: string;
  content: string;
  sessionId?: number | null;
  jobTitle?: string | null;
  companyName?: string | null;
  source?: string | null;
}

interface StoredPushSub {
  id: number;
  endpoint: string;
  p256dh: string;
  auth: string;
}

function hasPushSubscriptionDelegate(): boolean {
  return Boolean(
    (prisma as unknown as Record<string, unknown>).pushSubscription
  );
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getJobSiteOrigin(): { origin: string; isStandalone: boolean } {
  const external = getExternalJobSewaOrigin();
  if (external) {
    return { origin: external, isStandalone: true };
  }
  const configured =
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.SITE_URL ||
    process.env.NEXT_PUBLIC_DOMAIN_URL ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "");
  return {
    origin: configured ? configured.replace(/\/+$/, "") : "http://localhost:3000",
    isStandalone: false,
  };
}

export function isSmtpConfigured(): boolean {
  return Boolean(
    process.env.SMTP_USER?.trim() && process.env.SMTP_PASS?.trim()
  );
}

export function getPublicVapidKey(): string {
  return (process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || "").trim();
}

export async function listPushSubscriptionsSafe(): Promise<StoredPushSub[]> {
  try {
    if (hasPushSubscriptionDelegate()) {
      return await prisma.pushSubscription.findMany({
        select: { id: true, endpoint: true, p256dh: true, auth: true },
      });
    }

    const rows = await prisma.$queryRawUnsafe<StoredPushSub[]>(
      `SELECT id, endpoint, p256dh, auth FROM push_subscriptions`
    );
    return rows.map((row) => ({
      id: Number(row.id),
      endpoint: row.endpoint,
      p256dh: row.p256dh,
      auth: row.auth,
    }));
  } catch (error) {
    console.warn("[notifications] listPushSubscriptions failed:", error);
    return [];
  }
}

export async function upsertPushSubscriptionSafe(input: {
  userId?: number | null;
  phoneNumber?: string | null;
  endpoint: string;
  p256dh: string;
  auth: string;
  userAgent?: string | null;
}): Promise<boolean> {
  try {
    if (hasPushSubscriptionDelegate()) {
      await prisma.pushSubscription.upsert({
        where: { endpoint: input.endpoint },
        update: {
          userId: input.userId ?? null,
          phoneNumber: input.phoneNumber ?? null,
          p256dh: input.p256dh,
          auth: input.auth,
          userAgent: input.userAgent ?? null,
          updatedAt: new Date(),
        },
        create: {
          userId: input.userId ?? null,
          phoneNumber: input.phoneNumber ?? null,
          endpoint: input.endpoint,
          p256dh: input.p256dh,
          auth: input.auth,
          userAgent: input.userAgent ?? null,
        },
      });
      return true;
    }

    await prisma.$executeRawUnsafe(
      `INSERT INTO push_subscriptions (user_id, phone_number, endpoint, p256dh, auth, user_agent, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, NOW(), NOW())
       ON CONFLICT (endpoint) DO UPDATE SET
         user_id = EXCLUDED.user_id,
         phone_number = EXCLUDED.phone_number,
         p256dh = EXCLUDED.p256dh,
         auth = EXCLUDED.auth,
         user_agent = EXCLUDED.user_agent,
         updated_at = NOW()`,
      input.userId ?? null,
      input.phoneNumber ?? null,
      input.endpoint,
      input.p256dh,
      input.auth,
      input.userAgent ?? null
    );
    return true;
  } catch (error) {
    console.error("[notifications] upsertPushSubscription failed:", error);
    return false;
  }
}

export async function deletePushSubscriptionByEndpointSafe(
  endpoint: string
): Promise<void> {
  try {
    if (hasPushSubscriptionDelegate()) {
      await prisma.pushSubscription.deleteMany({ where: { endpoint } });
      return;
    }
    await prisma.$executeRawUnsafe(
      `DELETE FROM push_subscriptions WHERE endpoint = $1`,
      endpoint
    );
  } catch {
    // Ignore cleanup errors
  }
}

async function resolveAdminRecipientEmails(): Promise<string[]> {
  const configured = getAdminAlertEmailsList();
  const [adminPhones, dynamicSupportEmails] = await Promise.all([
    getAllAdminPhoneDigitsAsync(),
    getAllAdminSupportEmailsAsync(),
  ]);

  let dbUserEmails: string[] = [];
  try {
    const users = await prisma.user.findMany({
      where: { phoneNumber: { not: null } },
      select: { email: true, phoneNumber: true },
    });
    dbUserEmails = users
      .filter((u) => {
        const digits = normalizeNepalPhoneDigits(u.phoneNumber);
        return digits && adminPhones.includes(digits);
      })
      .map((u) => u.email.trim().toLowerCase())
      .filter(Boolean);
  } catch {
    // Ignore lookup failure
  }

  return Array.from(
    new Set([...configured, ...dynamicSupportEmails, ...dbUserEmails])
  );
}

async function sendWebPushAlerts(event: SupportAlertEvent): Promise<number> {
  const publicKey = getPublicVapidKey();
  const privateKey = (process.env.VAPID_PRIVATE_KEY || "").trim();
  const subject =
    (process.env.VAPID_SUBJECT || "").trim() || "mailto:support@jobsewa.com";

  if (!publicKey || !privateKey) return 0;

  const subs = await listPushSubscriptionsSafe();
  if (subs.length === 0) return 0;

  setVapidDetails(subject, publicKey, privateKey);

  const label =
    event.type === "whatsapp_lead"
      ? `WhatsApp Call/Lead: ${event.visitorName}`
      : event.type === "chat_start"
        ? `New Live Chat: ${event.visitorName}`
        : `New Message: ${event.visitorName}`;

  const previewText = event.jobTitle
    ? `[${event.jobTitle}] ${event.visitorPhone}: ${event.content}`
    : `${event.visitorPhone}: ${event.content}`;

  const { isStandalone } = getJobSiteOrigin();
  const payload = JSON.stringify({
    title: label,
    body: previewText.slice(0, 180),
    url: toJobPath(
      event.sessionId
        ? `/jobs/support-inbox?session=${event.sessionId}`
        : "/jobs/support-inbox",
      isStandalone,
    ),
    tag: event.sessionId ? `jobsewa-chat-${event.sessionId}` : "jobsewa-lead",
  });

  let sentCount = 0;
  await Promise.allSettled(
    subs.map(async (sub) => {
      try {
        await sendNotification(
          {
            endpoint: sub.endpoint,
            keys: { p256dh: sub.p256dh, auth: sub.auth },
          },
          payload,
          { TTL: 3600 }
        );
        sentCount += 1;
      } catch (err: unknown) {
        const statusCode =
          typeof err === "object" && err !== null && "statusCode" in err
            ? Number((err as { statusCode?: unknown }).statusCode)
            : 0;
        if (statusCode === 404 || statusCode === 410) {
          await deletePushSubscriptionByEndpointSafe(sub.endpoint);
        } else {
          console.warn("[notifications] web-push delivery error:", err);
        }
      }
    })
  );

  return sentCount;
}

async function sendFreeEmailAlerts(event: SupportAlertEvent): Promise<number> {
  if (!isSmtpConfigured()) return 0;

  const recipients = await resolveAdminRecipientEmails();
  if (recipients.length === 0) return 0;

  const smtpUser = process.env.SMTP_USER!.trim();
  const smtpPass = process.env.SMTP_PASS!.trim();
  const smtpHost =
    (process.env.SMTP_HOST || "").trim() || "smtp.gmail.com";
  const smtpPort = Number(process.env.SMTP_PORT || "465") || 465;

  const transporter = nodemailer.createTransport({
    host: smtpHost,
    port: smtpPort,
    secure: smtpPort === 465,
    auth: {
      user: smtpUser,
      pass: smtpPass,
    },
  });

  const waDigits = toWhatsAppDigits(event.visitorPhone);
  const waHref = `https://wa.me/${waDigits}?text=${encodeURIComponent(
    `Namaste ${event.visitorName}, this is Job Sewa Support reaching out regarding your inquiry.`
  )}`;
  const { origin: jobOrigin, isStandalone: isStandaloneOrigin } = getJobSiteOrigin();
  const inboxHref = `${jobOrigin}${toJobPath(
    event.sessionId
      ? `/jobs/support-inbox?session=${event.sessionId}`
      : "/jobs/support-inbox",
    isStandaloneOrigin,
  )}`;

  const subjectPrefix =
    event.type === "whatsapp_lead"
      ? "WhatsApp Lead"
      : event.type === "chat_start"
        ? "New Live Chat"
        : "New Chat Message";

  const subject = `[Job Sewa] ${subjectPrefix}: ${event.visitorName} (${event.visitorPhone})`;

  const textBody = [
    `${subjectPrefix} on Job Sewa`,
    `Visitor: ${event.visitorName}`,
    `Phone: ${event.visitorPhone}`,
    event.jobTitle
      ? `Job: ${event.jobTitle}${event.companyName ? ` (${event.companyName})` : ""}`
      : null,
    `Message: ${event.content}`,
    "",
    `Reply on Website Inbox: ${inboxHref}`,
    `Message on WhatsApp: ${waHref}`,
  ]
    .filter(Boolean)
    .join("\n");

  const htmlBody = `
    <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">
      <div style="background:#075E54;color:#ffffff;padding:16px 20px;">
        <h2 style="margin:0;font-size:18px;">Job Sewa — ${escapeHtml(subjectPrefix)}</h2>
      </div>
      <div style="padding:20px;background:#ffffff;color:#0f172a;font-size:14px;line-height:1.6;">
        <p style="margin:0 0 8px;"><strong>Visitor:</strong> ${escapeHtml(event.visitorName)}</p>
        <p style="margin:0 0 8px;"><strong>Phone / WhatsApp:</strong> <a href="tel:${escapeHtml(event.visitorPhone)}">${escapeHtml(event.visitorPhone)}</a></p>
        ${
          event.jobTitle
            ? `<p style="margin:0 0 8px;"><strong>Job Inquiry:</strong> ${escapeHtml(event.jobTitle)}${
                event.companyName ? ` (${escapeHtml(event.companyName)})` : ""
              }</p>`
            : ""
        }
        <div style="margin:14px 0;padding:12px 14px;background:#f8fafc;border-left:4px solid #25D366;border-radius:6px;">
          <strong>Message:</strong><br/>
          ${escapeHtml(event.content).replace(/\n/g, "<br/>")}
        </div>
        <div style="margin-top:18px;">
          <a href="${escapeHtml(inboxHref)}" style="display:inline-block;background:#0d3056;color:#ffffff;text-decoration:none;font-weight:bold;padding:10px 16px;border-radius:8px;margin-right:8px;">Reply Live on Job Sewa</a>
          <a href="${escapeHtml(waHref)}" style="display:inline-block;background:#25D366;color:#ffffff;text-decoration:none;font-weight:bold;padding:10px 16px;border-radius:8px;">Open in WhatsApp</a>
        </div>
      </div>
    </div>
  `;

  try {
    await transporter.sendMail({
      from: `"Job Sewa Alerts" <${smtpUser}>`,
      to: recipients.join(", "),
      subject,
      text: textBody,
      html: htmlBody,
    });
    return recipients.length;
  } catch (err) {
    console.warn("[notifications] SMTP email delivery error:", err);
    return 0;
  }
}

export async function notifyAdminsOfSupportActivity(
  event: SupportAlertEvent
): Promise<{ pushSent: number; emailSent: number }> {
  const [pushRes, emailRes] = await Promise.allSettled([
    sendWebPushAlerts(event),
    sendFreeEmailAlerts(event),
  ]);

  return {
    pushSent: pushRes.status === "fulfilled" ? pushRes.value : 0,
    emailSent: emailRes.status === "fulfilled" ? emailRes.value : 0,
  };
}
