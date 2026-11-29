"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { randomUUID } from "crypto";
import { prisma } from "@/lib/jobsewa/prisma";
import { getCurrentUser } from "@/actions/auth";
import { isSupportAdminUser } from "@/lib/jobsewa/support-admin";
import { buildSupportWelcomeMessage } from "@/lib/jobsewa/support-config";
import { notifyAdminsOfSupportActivity } from "@/lib/jobsewa/notifications";

const CHAT_TOKEN_COOKIE = "jobsewa_chat_token";
const CHAT_COOKIE_MAX_AGE = 60 * 60 * 24 * 30; // 30 days

export interface ChatMessageDTO {
  id: number;
  sender: "visitor" | "bot" | "admin";
  content: string;
  createdAt: string;
}

export interface ChatSessionDTO {
  id: number;
  name: string;
  phoneNumber: string;
  status: string;
  updatedAt: string;
}

function serializeMessage(msg: {
  id: number;
  sender: string;
  content: string;
  createdAt: Date;
}): ChatMessageDTO {
  const sender =
    msg.sender === "bot" || msg.sender === "admin" ? msg.sender : "visitor";
  return {
    id: msg.id,
    sender,
    content: msg.content,
    createdAt: msg.createdAt.toISOString(),
  };
}

function serializeSession(session: {
  id: number;
  name: string;
  phoneNumber: string;
  status: string;
  updatedAt: Date;
}): ChatSessionDTO {
  return {
    id: session.id,
    name: session.name,
    phoneNumber: session.phoneNumber,
    status: session.status,
    updatedAt: session.updatedAt.toISOString(),
  };
}

interface SessionWithMessages {
  id: number;
  sessionToken: string;
  userId: number | null;
  name: string;
  phoneNumber: string;
  status: string;
  updatedAt: Date;
  messages: Array<{
    id: number;
    sender: string;
    content: string;
    createdAt: Date;
  }>;
}

interface SqlSessionRow {
  id: number;
  session_token: string;
  user_id: number | null;
  name: string;
  phone_number: string;
  status: string;
  updated_at: Date | string;
}

interface SqlMessageRow {
  id: number;
  session_id: number;
  sender: string;
  content: string;
  created_at: Date | string;
}

function hasChatModels(): boolean {
  const client = prisma as unknown as Record<string, unknown>;
  return Boolean(client.supportChatSession && client.supportChatMessage);
}

function mapSqlMessages(rows: SqlMessageRow[]) {
  return rows.map((m) => ({
    id: Number(m.id),
    sender: m.sender,
    content: m.content,
    createdAt: new Date(m.created_at),
  }));
}

async function fetchMessagesForSessionId(sessionId: number) {
  const rows = await prisma.$queryRawUnsafe<SqlMessageRow[]>(
    `SELECT id, session_id, sender, content, created_at
     FROM support_chat_messages
     WHERE session_id = $1
     ORDER BY created_at ASC`,
    sessionId
  );
  return mapSqlMessages(rows);
}

async function findSessionWithMessages(options: {
  token?: string | null;
  userId?: number | null;
}): Promise<SessionWithMessages | null> {
  const { token, userId } = options;

  if (hasChatModels()) {
    let session = token
      ? await prisma.supportChatSession.findUnique({
          where: { sessionToken: token },
          include: { messages: { orderBy: { createdAt: "asc" } } },
        })
      : null;

    if (!session && userId) {
      session = await prisma.supportChatSession.findFirst({
        where: { userId },
        orderBy: { updatedAt: "desc" },
        include: { messages: { orderBy: { createdAt: "asc" } } },
      });
    } else if (session && !session.userId && userId) {
      await prisma.supportChatSession
        .update({
          where: { id: session.id },
          data: { userId },
        })
        .catch(() => null);
      session.userId = userId;
    }

    return session;
  }

  // Raw SQL fallback when Next dev holds pre-push cached @prisma/client
  let sessionRows: SqlSessionRow[] = token
    ? await prisma.$queryRawUnsafe<SqlSessionRow[]>(
        `SELECT id, session_token, user_id, name, phone_number, status, updated_at
         FROM support_chat_sessions
         WHERE session_token = $1
         LIMIT 1`,
        token
      )
    : [];

  if (sessionRows.length === 0 && userId) {
    sessionRows = await prisma.$queryRawUnsafe<SqlSessionRow[]>(
      `SELECT id, session_token, user_id, name, phone_number, status, updated_at
       FROM support_chat_sessions
       WHERE user_id = $1
       ORDER BY updated_at DESC
       LIMIT 1`,
      userId
    );
  } else if (sessionRows[0] && sessionRows[0].user_id == null && userId) {
    await prisma
      .$executeRawUnsafe(
        `UPDATE support_chat_sessions SET user_id = $1 WHERE id = $2`,
        userId,
        Number(sessionRows[0].id)
      )
      .catch(() => null);
    sessionRows[0].user_id = userId;
  }

  const row = sessionRows[0];
  if (!row) return null;

  const messages = await fetchMessagesForSessionId(Number(row.id));
  return {
    id: Number(row.id),
    sessionToken: row.session_token,
    userId: row.user_id,
    name: row.name,
    phoneNumber: row.phone_number,
    status: row.status,
    updatedAt: new Date(row.updated_at),
    messages,
  };
}

async function createSessionWithWelcome(params: {
  sessionToken: string;
  userId: number | null;
  name: string;
  phoneNumber: string;
  welcomeContent: string;
}): Promise<SessionWithMessages> {
  if (hasChatModels()) {
    return prisma.supportChatSession.create({
      data: {
        sessionToken: params.sessionToken,
        userId: params.userId,
        name: params.name,
        phoneNumber: params.phoneNumber,
        messages: {
          create: {
            sender: "bot",
            content: params.welcomeContent,
          },
        },
      },
      include: { messages: { orderBy: { createdAt: "asc" } } },
    });
  }

  const inserted = await prisma.$queryRawUnsafe<SqlSessionRow[]>(
    `INSERT INTO support_chat_sessions (session_token, user_id, name, phone_number)
     VALUES ($1, $2, $3, $4)
     RETURNING id, session_token, user_id, name, phone_number, status, updated_at`,
    params.sessionToken,
    params.userId,
    params.name,
    params.phoneNumber
  );
  const row = inserted[0];

  const msgRows = await prisma.$queryRawUnsafe<SqlMessageRow[]>(
    `INSERT INTO support_chat_messages (session_id, sender, content)
     VALUES ($1, $2, $3)
     RETURNING id, session_id, sender, content, created_at`,
    Number(row.id),
    "bot",
    params.welcomeContent
  );

  return {
    id: Number(row.id),
    sessionToken: row.session_token,
    userId: row.user_id,
    name: row.name,
    phoneNumber: row.phone_number,
    status: row.status,
    updatedAt: new Date(row.updated_at),
    messages: mapSqlMessages(msgRows),
  };
}

async function updateSessionInfoAndReload(params: {
  sessionId: number;
  name?: string;
  phoneNumber?: string;
  userId?: number | null;
}): Promise<SessionWithMessages> {
  if (hasChatModels()) {
    return prisma.supportChatSession.update({
      where: { id: params.sessionId },
      data: {
        ...(params.name ? { name: params.name } : {}),
        ...(params.phoneNumber ? { phoneNumber: params.phoneNumber } : {}),
        ...(params.userId !== undefined ? { userId: params.userId } : {}),
        updatedAt: new Date(),
      },
      include: { messages: { orderBy: { createdAt: "asc" } } },
    });
  }

  const updated = await prisma.$queryRawUnsafe<SqlSessionRow[]>(
    `UPDATE support_chat_sessions
     SET name = COALESCE($2, name),
         phone_number = COALESCE($3, phone_number),
         user_id = COALESCE(user_id, $4),
         updated_at = NOW()
     WHERE id = $1
     RETURNING id, session_token, user_id, name, phone_number, status, updated_at`,
    params.sessionId,
    params.name ?? null,
    params.phoneNumber ?? null,
    params.userId ?? null
  );
  const row = updated[0];
  const messages = await fetchMessagesForSessionId(Number(row.id));

  return {
    id: Number(row.id),
    sessionToken: row.session_token,
    userId: row.user_id,
    name: row.name,
    phoneNumber: row.phone_number,
    status: row.status,
    updatedAt: new Date(row.updated_at),
    messages,
  };
}

async function appendChatMessage(
  sessionId: number,
  sender: "visitor" | "bot" | "admin",
  content: string
) {
  if (hasChatModels()) {
    await prisma.supportChatMessage.create({
      data: { sessionId, sender, content },
    });
    return;
  }

  await prisma.$executeRawUnsafe(
    `INSERT INTO support_chat_messages (session_id, sender, content)
     VALUES ($1, $2, $3)`,
    sessionId,
    sender,
    content
  );
}

async function recordUnifiedLeadSafe(params: {
  userId: number | null;
  name: string;
  phoneNumber: string;
  source: string;
  message: string;
}) {
  try {
    const client = prisma as unknown as Record<string, unknown>;
    if (client.whatsappLead) {
      await prisma.whatsappLead.create({
        data: params,
      });
      return;
    }
    await prisma.$executeRawUnsafe(
      `INSERT INTO whatsapp_leads (user_id, name, phone_number, source, message)
       VALUES ($1, $2, $3, $4, $5)`,
      params.userId,
      params.name,
      params.phoneNumber,
      params.source,
      params.message
    );
  } catch {
    // Non-fatal telemetry capture
  }
}

export async function getChatUserIdentityAction() {
  try {
    const currentUser = await getCurrentUser().catch(() => null);
    if (!currentUser) return null;
    return {
      id: currentUser.id,
      name: currentUser.name,
      email: currentUser.email,
      phoneNumber: currentUser.phoneNumber || null,
      role: currentUser.role,
    };
  } catch {
    return null;
  }
}

export async function getActiveChatSessionAction() {
  try {
    const [currentUser, cookieStore] = await Promise.all([
      getCurrentUser().catch(() => null),
      cookies(),
    ]);

    const token = cookieStore.get(CHAT_TOKEN_COOKIE)?.value;
    const session = await findSessionWithMessages({
      token,
      userId: currentUser?.id ?? null,
    });

    return {
      currentUser: currentUser
        ? {
            id: currentUser.id,
            name: currentUser.name,
            email: currentUser.email,
            phoneNumber: currentUser.phoneNumber || null,
            role: currentUser.role,
          }
        : null,
      session: session ? serializeSession(session) : null,
      messages: session ? session.messages.map(serializeMessage) : [],
    };
  } catch (error) {
    console.warn("[getActiveChatSessionAction] Error:", error);
    return {
      currentUser: null,
      session: null,
      messages: [] as ChatMessageDTO[],
    };
  }
}

export async function startChatSessionAction(input: {
  name: string;
  phoneNumber: string;
  initialQuestion?: string;
}) {
  try {
    const cleanName = (input.name || "").trim();
    const cleanPhone = (input.phoneNumber || "").trim();
    const digits = cleanPhone.replace(/\D/g, "");

    if (cleanName.length < 2) {
      return {
        success: false,
        message: "Please enter your full name.",
        session: null,
        messages: [] as ChatMessageDTO[],
      };
    }

    if (digits.length < 7 || digits.length > 15) {
      return {
        success: false,
        message: "Please enter a valid phone / WhatsApp number.",
        session: null,
        messages: [] as ChatMessageDTO[],
      };
    }

    const [currentUser, cookieStore] = await Promise.all([
      getCurrentUser().catch(() => null),
      cookies(),
    ]);

    const existingToken = cookieStore.get(CHAT_TOKEN_COOKIE)?.value;
    let session = await findSessionWithMessages({
      token: existingToken,
      userId: currentUser?.id ?? null,
    });

    const tokenToPersist = session?.sessionToken || randomUUID();

    if (!session) {
      session = await createSessionWithWelcome({
        sessionToken: tokenToPersist,
        userId: currentUser?.id ?? null,
        name: cleanName,
        phoneNumber: cleanPhone,
        welcomeContent: buildSupportWelcomeMessage(cleanName),
      });

      await recordUnifiedLeadSafe({
        userId: currentUser?.id ?? null,
        name: cleanName,
        phoneNumber: cleanPhone,
        source: "live_chat_widget",
        message: input.initialQuestion?.trim() || "Started live chat",
      });
    } else {
      session = await updateSessionInfoAndReload({
        sessionId: session.id,
        name: cleanName,
        phoneNumber: cleanPhone,
        userId: session.userId ?? currentUser?.id ?? null,
      });
    }

    if (currentUser?.id && !currentUser.phoneNumber) {
      await prisma.user
        .update({
          where: { id: currentUser.id },
          data: { phoneNumber: cleanPhone },
        })
        .catch(() => null);
    }

    cookieStore.set(CHAT_TOKEN_COOKIE, tokenToPersist, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: CHAT_COOKIE_MAX_AGE,
      path: "/",
    });

    const firstPrompt = (input.initialQuestion || "").trim();
    if (firstPrompt) {
      await appendChatMessage(session.id, "visitor", firstPrompt);
      session = await updateSessionInfoAndReload({ sessionId: session.id });
    }

    await notifyAdminsOfSupportActivity({
      type: "chat_start",
      visitorName: cleanName,
      visitorPhone: cleanPhone,
      content: firstPrompt || "Opened Live Chat and is ready for support.",
      sessionId: session.id,
    }).catch(() => null);

    try {
      revalidatePath("/jobs/employer-dashboard");
      revalidatePath("/jobs/support-inbox");
    } catch {
      // Ignore revalidation errors in non-request contexts
    }

    return {
      success: true,
      message: "Chat ready",
      session: serializeSession(session),
      messages: session.messages.map(serializeMessage),
    };
  } catch (error) {
    console.error("[startChatSessionAction] Error:", error);
    return {
      success: false,
      message: "Could not start live chat right now.",
      session: null,
      messages: [] as ChatMessageDTO[],
    };
  }
}

export async function sendChatMessageAction(rawContent: string) {
  try {
    const content = (rawContent || "").trim();
    if (!content) {
      return {
        success: false,
        message: "Please write a message first.",
        messages: [] as ChatMessageDTO[],
      };
    }

    const [currentUser, cookieStore] = await Promise.all([
      getCurrentUser().catch(() => null),
      cookies(),
    ]);

    const token = cookieStore.get(CHAT_TOKEN_COOKIE)?.value;
    const session = await findSessionWithMessages({
      token,
      userId: currentUser?.id ?? null,
    });

    if (!session) {
      return {
        success: false,
        message: "Please enter your name and phone number to start chatting.",
        messages: [] as ChatMessageDTO[],
      };
    }

    await appendChatMessage(session.id, "visitor", content);

    const updated = await updateSessionInfoAndReload({ sessionId: session.id });

    await notifyAdminsOfSupportActivity({
      type: "chat_message",
      visitorName: session.name,
      visitorPhone: session.phoneNumber,
      content,
      sessionId: session.id,
    }).catch(() => null);

    try {
      revalidatePath("/jobs/employer-dashboard");
      revalidatePath("/jobs/support-inbox");
    } catch {
      // Ignore
    }

    return {
      success: true,
      session: serializeSession(updated),
      messages: updated.messages.map(serializeMessage),
    };
  } catch (error) {
    console.error("[sendChatMessageAction] Error:", error);
    return {
      success: false,
      message: "Failed to send message.",
      messages: [] as ChatMessageDTO[],
    };
  }
}

export interface DashboardChatSessionDTO {
  id: number;
  name: string;
  phoneNumber: string;
  status: string;
  updatedAt: string;
  messages: ChatMessageDTO[];
}

export async function getSupportChatSessionsAction(
  limit = 25
): Promise<DashboardChatSessionDTO[]> {
  try {
    const currentUser = await getCurrentUser().catch(() => null);
    if (!(await isSupportAdminUser(currentUser))) return [];

    if (hasChatModels()) {
      const rows = await prisma.supportChatSession.findMany({
        orderBy: { updatedAt: "desc" },
        take: limit,
        include: {
          messages: {
            orderBy: { createdAt: "asc" },
          },
        },
      });

      return rows.map((row) => ({
        id: row.id,
        name: row.name,
        phoneNumber: row.phoneNumber,
        status: row.status,
        updatedAt: row.updatedAt.toISOString(),
        messages: row.messages.map(serializeMessage),
      }));
    }

    const sessionRows = await prisma.$queryRawUnsafe<SqlSessionRow[]>(
      `SELECT id, session_token, user_id, name, phone_number, status, updated_at
       FROM support_chat_sessions
       ORDER BY updated_at DESC
       LIMIT $1`,
      limit
    );

    const results: DashboardChatSessionDTO[] = [];
    for (const row of sessionRows) {
      const msgs = await fetchMessagesForSessionId(Number(row.id));
      results.push({
        id: Number(row.id),
        name: row.name,
        phoneNumber: row.phone_number,
        status: row.status,
        updatedAt: new Date(row.updated_at).toISOString(),
        messages: msgs.map(serializeMessage),
      });
    }
    return results;
  } catch (error) {
    console.warn("[getSupportChatSessionsAction] Error:", error);
    return [];
  }
}

export async function replyToSupportChatAction(
  sessionId: number,
  rawContent: string
) {
  try {
    const currentUser = await getCurrentUser().catch(() => null);
    if (!(await isSupportAdminUser(currentUser))) {
      return {
        success: false,
        message: "Support admin authorization required.",
      };
    }

    const content = (rawContent || "").trim();
    if (!content) {
      return {
        success: false,
        message: "Reply cannot be empty.",
      };
    }

    await appendChatMessage(sessionId, "admin", content);
    await updateSessionInfoAndReload({ sessionId });

    try {
      revalidatePath("/jobs/employer-dashboard");
      revalidatePath("/jobs/support-inbox");
    } catch {
      // Ignore
    }

    return { success: true };
  } catch (error) {
    console.error("[replyToSupportChatAction] Error:", error);
    return {
      success: false,
      message: "Failed to send reply.",
    };
  }
}
