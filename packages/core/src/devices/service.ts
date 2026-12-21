import { prisma } from "@onlinehome/db";
import type { RegisterPushTokenInput } from "@onlinehome/schemas";
import type { AuthContext } from "../auth/identity";

export async function registerDevicePushToken(
  auth: AuthContext,
  input: RegisterPushTokenInput,
) {
  return prisma.devicePushToken.upsert({
    where: { token: input.token },
    update: {
      userId: auth.authUserId,
      appId: input.appId,
      platform: input.platform,
      locale: input.locale || auth.preferredLocale || "en",
      isActive: true,
      lastSeenAt: new Date(),
    },
    create: {
      userId: auth.authUserId,
      appId: input.appId,
      platform: input.platform,
      token: input.token,
      locale: input.locale || auth.preferredLocale || "en",
      isActive: true,
    },
  });
}

export async function deactivateDevicePushToken(auth: AuthContext, token: string) {
  await prisma.devicePushToken.updateMany({
    where: { userId: auth.authUserId, token },
    data: { isActive: false },
  });
  return { deactivated: true };
}

/**
 * Sends localized Expo push notifications to all active mobile devices for target users.
 * Best-effort: never throws to break the parent domain mutation.
 */
export async function sendExpoPushToUsers(
  userIds: string[],
  payload: {
    titleEn: string;
    titleNe: string;
    bodyEn: string;
    bodyNe: string;
    appId?: "onlinehome_mobile" | "jobsewa_mobile" | "mistrisewa_mobile";
    data?: Record<string, unknown>;
  },
): Promise<void> {
  if (!userIds.length) return;
  try {
    const tokens = await prisma.devicePushToken.findMany({
      where: {
        userId: { in: userIds },
        isActive: true,
        ...(payload.appId ? { appId: payload.appId } : {}),
        token: { startsWith: "ExponentPushToken[" },
      },
    });
    if (!tokens.length) return;

    const messages = tokens.map((t) => {
      const isNe = t.locale === "ne";
      return {
        to: t.token,
        sound: "default",
        title: isNe ? payload.titleNe : payload.titleEn,
        body: isNe ? payload.bodyNe : payload.bodyEn,
        data: payload.data ?? {},
      };
    });

    await fetch("https://exp.host/--/api/v2/push/send", {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(messages),
      signal: AbortSignal.timeout(8_000),
    });
  } catch (err) {
    console.warn("[push] Expo push send warning:", err);
  }
}
