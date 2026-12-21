import { Hono } from "hono";
import { cors } from "hono/cors";
import { handle } from "hono/vercel";
import { createServerClient, parseCookieHeader, serializeCookieHeader } from "@supabase/ssr";
import { prisma } from "@onlinehome/db";
import { normalizeLocale, translate, type Locale } from "@onlinehome/i18n";
import {
  acceptMistriOfferSchema,
  adminApproveProviderSchema,
  adminBookingsQuerySchema,
  adminPaymentDecisionSchema,
  adminPaymentsQuerySchema,
  applicantProfileSchema,
  applyJobSchema,
  assignProviderSchema,
  cancelBookingSchema,
  CapabilitySchema,
  claimGuestPropertySchema,
  createJobSchema,
  createMistriOfferSchema,
  createPropertyRequestSchema,
  createPropertySchema,
  createProviderSchema,
  createServiceBookingSchema,
  createServiceReviewSchema,
  enableCapabilitySchema,
  handoffCreateSchema,
  initiatePaymentSchema,
  jobQuerySchema,
  manualPaymentProofSchema,
  nearbyMistrisQuerySchema,
  newsletterSubscribeSchema,
  propertyQuerySchema,
  registerMistriSchema,
  registerPushTokenSchema,
  updateApplicationStatusSchema,
  updateBookingStatusSchema,
  updateExactLocationApprovalSchema,
  updateJobSchema,
  updateMistriJobProgressSchema,
  updateMistriOnlineStatusSchema,
  updateProfileSchema,
  whatsappLeadSchema,
  calculateDistanceKm,
  NEPAL_QUICK_AREAS,
} from "@onlinehome/schemas";
import {
  acceptBookingOffer,
  adminApproveOrRejectPayment,
  adminSetUserCapability,
  AppError,
  applyToJob,
  approveServiceProvider,
  assertAuthenticated,
  assertCapability,
  assignBookingProvider,
  cancelMyBooking,
  claimGuestPendingProperty,
  consumeCrossDomainHandoff,
  createCrossDomainHandoff,
  createJob,
  createPendingProperty,
  createPropertyRequest,
  createServiceBooking,
  createServiceProvider,
  createSignedUploadTarget,
  deactivateDevicePushToken,
  deleteJob,
  enableSelfServiceCapability,
  getAdminLiveMaintenanceBoard,
  getAllowedHandoffOrigins,
  getApplicantProfile,
  getBookingById,
  getEsewaCheckoutHtml,
  getJobById,
  getMyMistriProfile,
  getPaymentStatus,
  getPropertyById,
  getSupabaseAnonKey,
  getSupabaseUrl,
  initiatePayment,
  isAppError,
  listAdminBookings,
  listAdminLocationApprovals,
  listAdminPayments,
  listEmployerApplications,
  listEmployerJobs,
  listJobs,
  listLocations,
  listMistriActiveJobs,
  listMistriNearbyRequests,
  listMyApplications,
  listMyBookings,
  listMyPayments,
  listMyProperties,
  listMyPropertyRequests,
  listNearbyOnlineMistris,
  listProperties,
  listSavedJobs,
  listServiceCategories,
  listServiceProviders,
  registerDevicePushToken,
  registerMistriProfile,
  resolveUnifiedIdentity,
  submitManualPaymentProof,
  submitMistriOffer,
  submitServiceReview,
  toggleSaveJob,
  updateAdminBookingStatus,
  updateAdminLocationApproval,
  updateApplicantProfile,
  updateEmployerApplicationStatus,
  updateJob,
  updateMistriJobProgress,
  updateMyMistriStatus,
  updateUnifiedProfile,
  upsertPrivateExactLocation,
  verifyEsewaCallback,
  verifyKhaltiCallback,
  verifySupabaseBearerToken,
  withdrawApplication,
  type AuthContext,
} from "@onlinehome/core";
import { syncAllRoomSewaDataToSupabaseAction } from "@/lib/jobsewa/roomsewa";
import { z } from "zod";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Env = {
  Variables: {
    auth: AuthContext | null;
    locale: Locale;
  };
};

const app = new Hono<Env>().basePath("/api/v1");

function createCookieSupabase(req: Request, outCookies: string[]) {
  const cookieHeader = req.headers.get("cookie") || "";
  return createServerClient(getSupabaseUrl(), getSupabaseAnonKey(), {
    cookies: {
      getAll() {
        return parseCookieHeader(cookieHeader).map(({ name, value }) => ({
          name,
          value: value ?? "",
        }));
      },
      setAll(cookiesToSet) {
        for (const { name, value, options } of cookiesToSet) {
          outCookies.push(serializeCookieHeader(name, value, options));
        }
      },
    },
  });
}

function getRequestOrigin(req: Request): string {
  const proto = req.headers.get("x-forwarded-proto") || new URL(req.url).protocol.replace(":", "");
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host") || new URL(req.url).host;
  return `${proto}://${host}`;
}

function parseOrThrow<T>(schema: z.ZodType<T>, raw: unknown): T {
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    throw new AppError(
      400,
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message || "Validation failed.",
      parsed.error.flatten(),
    );
  }
  return parsed.data;
}

// 1. CORS (Web Dual-Domain + Expo Mobile Apps)
app.use(
  "*",
  cors({
    origin: (origin) => {
      if (!origin) return "*";
      const allowed = getAllowedHandoffOrigins();
      return allowed.has(origin.toLowerCase()) ? origin : "";
    },
    allowMethods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowHeaders: ["Content-Type", "Authorization", "Accept-Language", "X-Client-App"],
    credentials: true,
    maxAge: 86400,
  }),
);

// 2. Locale Resolver Middleware (?lang= > Accept-Language > "en")
app.use("*", async (c, next) => {
  const queryLang = c.req.query("lang");
  const headerLang = c.req.header("accept-language");
  const locale = normalizeLocale(queryLang || headerLang);
  c.set("locale", locale);
  await next();
});

// 3. Dual-Transport Auth Middleware (Expo Bearer JWT OR Next.js Supabase SSR Cookies)
app.use("*", async (c, next) => {
  let authCtx: AuthContext | null = null;
  try {
    const authHeader = c.req.header("authorization") || "";
    if (authHeader.toLowerCase().startsWith("bearer ")) {
      const token = authHeader.slice(7).trim();
      const authUser = await verifySupabaseBearerToken(token);
      if (authUser) {
        authCtx = await resolveUnifiedIdentity(authUser);
      }
    } else if (c.req.header("cookie")) {
      const outCookies: string[] = [];
      const supabase = createCookieSupabase(c.req.raw, outCookies);
      const { data } = await supabase.auth.getUser();
      if (data?.user) {
        authCtx = await resolveUnifiedIdentity(data.user);
      }
    }
  } catch (err) {
    console.warn("[api/v1] auth middleware non-fatal warning:", err);
  }
  c.set("auth", authCtx);
  await next();
});

// 4. Unified Error Handler
app.onError((err, c) => {
  const locale = c.get("locale") || "en";
  if (isAppError(err)) {
    return c.json(
      {
        ok: false,
        error: {
          code: err.code,
          message: err.message || translate(locale, `errors.${err.code}`),
          ...(err.details ? { details: err.details } : {}),
        },
      },
      err.status as 400 | 401 | 403 | 404 | 409 | 500 | 502,
    );
  }
  console.error("[api/v1] unhandled error:", err);
  return c.json(
    {
      ok: false,
      error: {
        code: "INTERNAL_ERROR",
        message: translate(locale, "errors.INTERNAL_ERROR"),
      },
    },
    500,
  );
});

// ============================================================================
// HEALTH, LOCATIONS & PUBLIC SETTINGS
// ============================================================================

app.get("/health", async (c) => {
  await prisma.$queryRaw`SELECT 1`;
  const supabaseUrl = getSupabaseUrl();
  const projectRef = supabaseUrl.match(/^https?:\/\/([a-z0-9-]+)\.supabase\.co/i)?.[1] || "unknown";
  return c.json({
    ok: true,
    data: {
      status: "healthy",
      version: "1.0.0",
      projectRef,
      timestamp: new Date().toISOString(),
    },
    meta: { locale: c.get("locale") },
  });
});

app.get("/geo/country", (c) => {
  const rawCountry =
    c.req.header("x-vercel-ip-country") ||
    c.req.header("cf-ipcountry") ||
    c.req.header("x-country-code") ||
    "";
  const normalized = rawCountry.trim().toUpperCase();
  const countryCode = /^[A-Z]{2}$/.test(normalized) && normalized !== "XX" ? normalized : null;
  const isNepal = countryCode ? countryCode === "NP" : null;
  const recommendedLocale = isNepal === null ? null : isNepal ? "ne" : "en";

  c.header("Cache-Control", "no-store, no-cache, must-revalidate");
  return c.json({
    ok: true,
    data: {
      countryCode,
      isNepal,
      recommendedLocale,
    },
  });
});

app.get("/locations", async (c) => {
  const locale = c.get("locale");
  const data = await listLocations({
    locale,
    search: c.req.query("q") || c.req.query("search"),
    popular: c.req.query("popular") === "true",
    valleyOnly: c.req.query("valley") === "true",
  });
  return c.json({ ok: true, data, meta: { locale, total: data.length } });
});

app.get("/locations/reverse", async (c) => {
  const locale = c.get("locale");
  const lat = Number(c.req.query("lat"));
  const lng = Number(c.req.query("lng"));

  if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    throw new AppError(400, "VALIDATION_ERROR", "Valid lat and lng query parameters are required.");
  }

  // 1. Match nearest seeded Nepal location from DB for instant reliability
  const locations = await listLocations({ locale });
  let nearestDb: { id: number; name: string; city: string; distKm: number } | null = null;
  for (const loc of locations) {
    if (typeof loc.latitude !== "number" || typeof loc.longitude !== "number") continue;
    const distKm = calculateDistanceKm(lat, lng, loc.latitude, loc.longitude);
    if (!nearestDb || distKm < nearestDb.distKm) {
      nearestDb = {
        id: loc.id,
        name: loc.name,
        city: loc.district || "Kathmandu",
        distKm,
      };
    }
  }

  let areaName = nearestDb && nearestDb.distKm <= 25 ? nearestDb.name : "";
  let city: string | null = nearestDb && nearestDb.distKm <= 25 ? nearestDb.city : null;
  let fullAddress = areaName && city ? `${areaName}, ${city}` : areaName;

  // 2. Enrich with street/suburb name via Nominatim (non-fatal, strict 2.5s timeout)
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2500);
    const nomRes = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(String(lat))}&lon=${encodeURIComponent(String(lng))}&zoom=16&addressdetails=1`,
      {
        headers: {
          "User-Agent": "OnlineHomeNepal/2.1 (https://onlinehome.com.np)",
          "Accept-Language": locale === "ne" ? "ne,en" : "en",
        },
        signal: controller.signal,
      },
    );
    clearTimeout(timer);
    if (nomRes.ok) {
      const nom = (await nomRes.json()) as {
        display_name?: string;
        address?: Record<string, string | undefined>;
      };
      const addr = nom.address ?? {};
      const suburb =
        addr.neighbourhood ||
        addr.suburb ||
        addr.quarter ||
        addr.village ||
        addr.town ||
        addr.road ||
        "";
      const detectedCity =
        addr.city || addr.municipality || addr.county || addr.state_district || addr.state || "";
      if (suburb && detectedCity) {
        areaName = `${suburb}, ${detectedCity}`;
      } else if (suburb || detectedCity) {
        areaName = suburb || detectedCity;
      }
      if (detectedCity) city = detectedCity;
      if (nom.display_name) {
        const parts = nom.display_name
          .split(",")
          .map((p) => p.trim())
          .filter(Boolean)
          .slice(0, 3);
        fullAddress = parts.join(", ");
      }
    }
  } catch {
    // Fallback cleanly to nearest DB location or quick area
  }

  if (!areaName) {
    let nearestPreset: { label: string; city: string; distKm: number } | null = null;
    for (const preset of NEPAL_QUICK_AREAS) {
      const distKm = calculateDistanceKm(lat, lng, preset.latitude, preset.longitude);
      if (!nearestPreset || distKm < nearestPreset.distKm) {
        nearestPreset = {
          label: locale === "ne" ? preset.labelNe : preset.labelEn,
          city: preset.city,
          distKm,
        };
      }
    }
    if (nearestPreset && nearestPreset.distKm <= 35) {
      areaName = nearestPreset.label;
      city = nearestPreset.city;
      fullAddress = nearestPreset.label;
    } else {
      areaName = `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
      fullAddress = areaName;
    }
  }

  return c.json({
    ok: true,
    data: {
      latitude: lat,
      longitude: lng,
      areaName,
      fullAddress: fullAddress || areaName,
      city,
      locationId: nearestDb && nearestDb.distKm <= 25 ? nearestDb.id : null,
    },
    meta: { locale },
  });
});

app.get("/settings/public", async (c) => {
  const settings = await prisma.agencySetting.findUnique({ where: { id: 1 } });
  return c.json({
    ok: true,
    data: {
      roomShowingFeeNpr: 500,
      maintenanceInspectionFeeNpr: 500,
      jobTrainingFeeNpr: settings?.trainingFeeNpr ?? 500,
      employerUnlockFeeNpr: settings?.unlockFeeNpr ?? 1000,
      employerUnlockOriginalNpr: settings?.unlockOriginalPriceNpr ?? 2000,
      supportPhone: "9851331644",
      esewaConfigured: Boolean(process.env.ESEWA_MERCHANT_CODE && process.env.ESEWA_SECRET_KEY),
      khaltiConfigured: Boolean(process.env.KHALTI_SECRET_KEY),
    },
    meta: { locale: c.get("locale") },
  });
});

app.post("/support/whatsapp-lead", async (c) => {
  const input = parseOrThrow(whatsappLeadSchema, await c.req.json());
  const auth = c.get("auth");
  const lead = await prisma.whatsappLead.create({
    data: {
      userId: auth?.jobUserId ?? null,
      name: input.name,
      phoneNumber: input.phoneNumber,
      source: input.source,
      message: input.message,
      jobId: input.jobId ?? null,
      jobTitle: input.jobTitle ?? null,
      companyName: input.companyName ?? null,
    },
  });
  return c.json(
    {
      ok: true,
      data: { id: lead.id, saved: true },
      meta: { locale: c.get("locale") },
    },
    201,
  );
});

app.post("/newsletter/subscribe", async (c) => {
  const input = parseOrThrow(newsletterSubscribeSchema, await c.req.json());
  const normalizedEmail = input.email.toLowerCase().trim();
  const existing = await prisma.subscribers.findUnique({
    where: { email: normalizedEmail },
  });

  if (existing) {
    if (existing.is_active) {
      return c.json({
        ok: true,
        data: {
          subscribed: true,
          alreadySubscribed: true,
          message: "This email is already subscribed.",
        },
        meta: { locale: c.get("locale") },
      });
    }
    await prisma.subscribers.update({
      where: { id: existing.id },
      data: { is_active: true },
    });
    return c.json({
      ok: true,
      data: {
        subscribed: true,
        alreadySubscribed: false,
        message: "Subscription reactivated successfully.",
      },
      meta: { locale: c.get("locale") },
    });
  }

  await prisma.subscribers.create({
    data: {
      email: normalizedEmail,
      is_active: true,
    },
  });

  return c.json(
    {
      ok: true,
      data: {
        subscribed: true,
        alreadySubscribed: false,
        message: "Subscribed! You will receive latest jobs & properties updates.",
      },
      meta: { locale: c.get("locale") },
    },
    201,
  );
});

// ============================================================================
// AUTH, CAPABILITIES, CROSS-DOMAIN SSO HANDOFF & PUSH TOKENS
// ============================================================================

app.get("/auth/me", (c) => {
  const auth = c.get("auth");
  assertAuthenticated(auth);
  return c.json({ ok: true, data: auth, meta: { locale: c.get("locale") } });
});

app.patch("/auth/me", async (c) => {
  const auth = c.get("auth");
  assertAuthenticated(auth);
  const input = parseOrThrow(updateProfileSchema, await c.req.json());
  const updated = await updateUnifiedProfile(auth, input);
  return c.json({ ok: true, data: updated, meta: { locale: c.get("locale") } });
});

app.post("/auth/capabilities/enable", async (c) => {
  const auth = c.get("auth");
  assertAuthenticated(auth);
  const body = await c.req.json();
  const parsed = enableCapabilitySchema.safeParse(body);
  if (!parsed.success) {
    // Reject privileged role escalation attempts with 403 Forbidden
    const requested = typeof body?.capability === "string" ? body.capability : "";
    if (CapabilitySchema.safeParse(requested).success) {
      throw new AppError(403, "FORBIDDEN", "Only admin can grant privileged capabilities.");
    }
    throw new AppError(400, "VALIDATION_ERROR", parsed.error.issues[0]?.message || "Invalid capability.");
  }
  const updated = await enableSelfServiceCapability(auth, parsed.data.capability);
  return c.json({ ok: true, data: updated, meta: { locale: c.get("locale") } });
});

app.post("/auth/handoff/create", async (c) => {
  const auth = c.get("auth");
  assertAuthenticated(auth);
  const input = parseOrThrow(handoffCreateSchema, await c.req.json());
  const result = await createCrossDomainHandoff(
    auth,
    getRequestOrigin(c.req.raw),
    input.targetOrigin,
    input.nextPath,
  );
  c.header("Cache-Control", "no-store");
  c.header("Referrer-Policy", "no-referrer");
  return c.json({ ok: true, data: result, meta: { locale: c.get("locale") } });
});

app.get("/auth/handoff/exchange", async (c) => {
  const rawToken = c.req.query("t") || "";
  const rawNext = c.req.query("next") || "/";
  const currentOrigin = getRequestOrigin(c.req.raw);
  const safeFallbackNext =
    rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "/";

  try {
    const { hashedOtpToken, nextPath } = await consumeCrossDomainHandoff(rawToken, currentOrigin);
    const outCookies: string[] = [];
    const supabase = createCookieSupabase(c.req.raw, outCookies);

    const { error } = await supabase.auth.verifyOtp({
      token_hash: hashedOtpToken,
      type: "magiclink",
    });

    if (error) {
      throw new AppError(401, "UNAUTHORIZED", error.message);
    }

    const resHeaders = new Headers({
      Location: `${currentOrigin}${nextPath}`,
      "Cache-Control": "no-store, no-cache, must-revalidate",
      "Referrer-Policy": "no-referrer",
    });
    for (const cookieStr of outCookies) {
      resHeaders.append("Set-Cookie", cookieStr);
    }
    return new Response(null, { status: 303, headers: resHeaders });
  } catch (err) {
    console.warn("[handoff/exchange] Fallback redirect:", err);
    return new Response(null, {
      status: 303,
      headers: {
        Location: `${currentOrigin}${safeFallbackNext}`,
        "Cache-Control": "no-store",
        "Referrer-Policy": "no-referrer",
      },
    });
  }
});

app.post("/devices/push-token", async (c) => {
  const auth = c.get("auth");
  assertAuthenticated(auth);
  const input = parseOrThrow(registerPushTokenSchema, await c.req.json());
  const row = await registerDevicePushToken(auth, input);
  return c.json({ ok: true, data: { id: row.id }, meta: { locale: c.get("locale") } });
});

app.delete("/devices/push-token", async (c) => {
  const auth = c.get("auth");
  assertAuthenticated(auth);
  const body = (await c.req.json().catch(() => ({}))) as { token?: string };
  if (!body.token) throw new AppError(400, "BAD_REQUEST", "Token is required.");
  const res = await deactivateDevicePushToken(auth, body.token);
  return c.json({ ok: true, data: res, meta: { locale: c.get("locale") } });
});

// ============================================================================
// VERTICAL A: REAL ESTATE PROPERTIES & REQUESTS
// ============================================================================

app.get("/properties", async (c) => {
  const locale = c.get("locale");
  const query = parseOrThrow(propertyQuerySchema, c.req.query());
  const result = await listProperties(query, c.get("auth"), locale);
  return c.json({
    ok: true,
    data: result.items,
    meta: {
      locale,
      page: result.page,
      limit: result.limit,
      total: result.total,
      hasMore: result.hasMore,
    },
  });
});

app.get("/properties/mine", async (c) => {
  const auth = c.get("auth");
  assertAuthenticated(auth);
  const data = await listMyProperties(auth, c.get("locale"));
  return c.json({ ok: true, data, meta: { locale: c.get("locale") } });
});

app.get("/properties/:id", async (c) => {
  const data = await getPropertyById(c.req.param("id"), c.get("auth"), c.get("locale"));
  return c.json({ ok: true, data, meta: { locale: c.get("locale") } });
});

app.post("/properties", async (c) => {
  const input = parseOrThrow(createPropertySchema, await c.req.json());
  const data = await createPendingProperty(c.get("auth"), input);
  return c.json({ ok: true, data, meta: { locale: c.get("locale") } }, 201);
});

app.post("/properties/claim", async (c) => {
  const auth = c.get("auth");
  assertAuthenticated(auth);
  const input = parseOrThrow(claimGuestPropertySchema, await c.req.json());
  const data = await claimGuestPendingProperty(auth, input);
  return c.json({ ok: true, data, meta: { locale: c.get("locale") } });
});

app.post("/property-requests", async (c) => {
  const input = parseOrThrow(createPropertyRequestSchema, await c.req.json());
  const data = await createPropertyRequest(c.get("auth"), input);
  return c.json({ ok: true, data, meta: { locale: c.get("locale") } }, 201);
});

app.get("/property-requests/mine", async (c) => {
  const auth = c.get("auth");
  assertAuthenticated(auth);
  const data = await listMyPropertyRequests(auth);
  return c.json({ ok: true, data, meta: { locale: c.get("locale") } });
});

// ============================================================================
// VERTICAL B: JOBSEWA (STRICTLY RECEIVE-ONLY ROOMSEWA SYNC + PRIVACY GATE)
// ============================================================================

app.get("/jobs", async (c) => {
  const locale = c.get("locale");
  const query = parseOrThrow(jobQuerySchema, c.req.query());
  const result = await listJobs(query, c.get("auth"), locale);
  return c.json({
    ok: true,
    data: result.items,
    meta: {
      locale,
      page: result.page,
      limit: result.limit,
      total: result.total,
      hasMore: result.hasMore,
    },
  });
});

app.get("/jobs/saved", async (c) => {
  const auth = c.get("auth");
  assertAuthenticated(auth);
  const data = await listSavedJobs(auth, c.get("locale"));
  return c.json({ ok: true, data, meta: { locale: c.get("locale") } });
});

app.get("/jobs/applications/mine", async (c) => {
  const auth = c.get("auth");
  assertAuthenticated(auth);
  const data = await listMyApplications(auth, c.get("locale"));
  return c.json({ ok: true, data, meta: { locale: c.get("locale") } });
});

app.get("/jobs/:id", async (c) => {
  const id = Number(c.req.param("id"));
  if (!Number.isInteger(id) || id <= 0) throw new AppError(400, "BAD_REQUEST", "Invalid job ID.");
  const data = await getJobById(id, c.get("auth"), c.get("locale"));
  return c.json({ ok: true, data, meta: { locale: c.get("locale") } });
});

app.post("/jobs", async (c) => {
  const auth = c.get("auth");
  assertAuthenticated(auth);
  const input = parseOrThrow(createJobSchema, await c.req.json());
  const data = await createJob(auth, input, c.get("locale"));
  return c.json({ ok: true, data, meta: { locale: c.get("locale") } }, 201);
});

app.patch("/jobs/:id", async (c) => {
  const auth = c.get("auth");
  assertAuthenticated(auth);
  const id = Number(c.req.param("id"));
  if (!Number.isInteger(id) || id <= 0) throw new AppError(400, "BAD_REQUEST", "Invalid job ID.");
  const input = parseOrThrow(updateJobSchema, await c.req.json());
  const data = await updateJob(auth, id, input, c.get("locale"));
  return c.json({ ok: true, data, meta: { locale: c.get("locale") } });
});

app.delete("/jobs/:id", async (c) => {
  const auth = c.get("auth");
  assertAuthenticated(auth);
  const id = Number(c.req.param("id"));
  if (!Number.isInteger(id) || id <= 0) throw new AppError(400, "BAD_REQUEST", "Invalid job ID.");
  const data = await deleteJob(auth, id);
  return c.json({ ok: true, data, meta: { locale: c.get("locale") } });
});

app.delete("/jobs/applications/:id", async (c) => {
  const auth = c.get("auth");
  assertAuthenticated(auth);
  const id = Number(c.req.param("id"));
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError(400, "BAD_REQUEST", "Invalid application ID.");
  }
  const data = await withdrawApplication(auth, id);
  return c.json({ ok: true, data, meta: { locale: c.get("locale") } });
});

app.get("/applicant/profile", async (c) => {
  const auth = c.get("auth");
  assertAuthenticated(auth);
  const data = await getApplicantProfile(auth);
  return c.json({ ok: true, data, meta: { locale: c.get("locale") } });
});

app.patch("/applicant/profile", async (c) => {
  const auth = c.get("auth");
  assertAuthenticated(auth);
  const input = parseOrThrow(applicantProfileSchema, await c.req.json());
  const data = await updateApplicantProfile(auth, input);
  return c.json({ ok: true, data, meta: { locale: c.get("locale") } });
});

app.post("/jobs/:id/apply", async (c) => {
  const auth = c.get("auth");
  const id = Number(c.req.param("id"));
  if (!Number.isInteger(id) || id <= 0) throw new AppError(400, "BAD_REQUEST", "Invalid job ID.");
  const input = parseOrThrow(applyJobSchema, await c.req.json());
  const data = await applyToJob(auth, id, input);
  return c.json({ ok: true, data, meta: { locale: c.get("locale") } }, 201);
});

app.post("/jobs/:id/save", async (c) => {
  const auth = c.get("auth");
  assertAuthenticated(auth);
  const id = Number(c.req.param("id"));
  if (!Number.isInteger(id) || id <= 0) throw new AppError(400, "BAD_REQUEST", "Invalid job ID.");
  const data = await toggleSaveJob(auth, id);
  return c.json({ ok: true, data, meta: { locale: c.get("locale") } });
});

app.get("/employer/jobs", async (c) => {
  const auth = c.get("auth");
  assertAuthenticated(auth);
  const data = await listEmployerJobs(auth, c.get("locale"));
  return c.json({ ok: true, data, meta: { locale: c.get("locale") } });
});

app.get("/employer/applications", async (c) => {
  const auth = c.get("auth");
  assertAuthenticated(auth);
  const jobIdParam = c.req.query("jobId");
  const filterJobId = jobIdParam ? Number(jobIdParam) : undefined;
  const data = await listEmployerApplications(auth, c.get("locale"), filterJobId);
  return c.json({ ok: true, data, meta: { locale: c.get("locale") } });
});

app.patch("/employer/applications/:id/status", async (c) => {
  const auth = c.get("auth");
  assertAuthenticated(auth);
  const id = Number(c.req.param("id"));
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError(400, "BAD_REQUEST", "Invalid application ID.");
  }
  const input = parseOrThrow(updateApplicationStatusSchema, await c.req.json());
  const data = await updateEmployerApplicationStatus(auth, id, input.status);
  return c.json({ ok: true, data, meta: { locale: c.get("locale") } });
});

app.post("/roomsewa/sync", async (c) => {
  assertCapability(c.get("auth"), "admin");
  const res = await syncAllRoomSewaDataToSupabaseAction({ force: true, revalidate: true });
  return c.json({ ok: true, data: res, meta: { locale: c.get("locale") } });
});

// ============================================================================
// VERTICAL C: HOME MAINTENANCE (MANAGED OFFICE-DISPATCH)
// ============================================================================

app.get("/maintenance/categories", async (c) => {
  const locale = c.get("locale");
  const data = await listServiceCategories(locale);
  return c.json({ ok: true, data, meta: { locale, total: data.length } });
});

app.get("/maintenance/nearby-mistris", async (c) => {
  const locale = c.get("locale");
  const query = parseOrThrow(nearbyMistrisQuerySchema, c.req.query());
  const data = await listNearbyOnlineMistris(query, locale);
  return c.json({ ok: true, data, meta: { locale, total: data.length } });
});

app.post("/maintenance/bookings", async (c) => {
  const auth = c.get("auth");
  assertAuthenticated(auth);
  const input = parseOrThrow(createServiceBookingSchema, await c.req.json());
  const data = await createServiceBooking(auth, input, c.get("locale"));
  return c.json({ ok: true, data, meta: { locale: c.get("locale") } }, 201);
});

app.get("/maintenance/bookings/mine", async (c) => {
  const auth = c.get("auth");
  assertAuthenticated(auth);
  const data = await listMyBookings(auth, c.get("locale"));
  return c.json({ ok: true, data, meta: { locale: c.get("locale") } });
});

app.get("/maintenance/bookings/:id", async (c) => {
  const auth = c.get("auth");
  assertAuthenticated(auth);
  const data = await getBookingById(auth, c.req.param("id"), c.get("locale"));
  return c.json({ ok: true, data, meta: { locale: c.get("locale") } });
});

app.post("/maintenance/bookings/:id/accept-offer", async (c) => {
  const auth = c.get("auth");
  assertAuthenticated(auth);
  const input = parseOrThrow(acceptMistriOfferSchema, await c.req.json());
  const data = await acceptBookingOffer(auth, c.req.param("id"), input.offerId, c.get("locale"));
  return c.json({ ok: true, data, meta: { locale: c.get("locale") } });
});

app.patch("/maintenance/bookings/:id/cancel", async (c) => {
  const auth = c.get("auth");
  assertAuthenticated(auth);
  const input = parseOrThrow(cancelBookingSchema, await c.req.json().catch(() => ({})));
  const data = await cancelMyBooking(auth, c.req.param("id"), input.reason, c.get("locale"));
  return c.json({ ok: true, data, meta: { locale: c.get("locale") } });
});

app.post("/maintenance/bookings/:id/review", async (c) => {
  const auth = c.get("auth");
  assertAuthenticated(auth);
  const input = parseOrThrow(createServiceReviewSchema, await c.req.json());
  const data = await submitServiceReview(auth, c.req.param("id"), input, c.get("locale"));
  return c.json({ ok: true, data, meta: { locale: c.get("locale") } }, 201);
});

// ============================================================================
// MISTRI PARTNER MODE (SELF-REGISTRATION, ONLINE RADAR, LIVE OFFERS & PROGRESS)
// ============================================================================

app.get("/mistri/profile", async (c) => {
  const auth = c.get("auth");
  assertAuthenticated(auth);
  const data = await getMyMistriProfile(auth, c.get("locale"));
  return c.json({ ok: true, data, meta: { locale: c.get("locale") } });
});

app.post("/mistri/register", async (c) => {
  const auth = c.get("auth");
  assertAuthenticated(auth);
  const input = parseOrThrow(registerMistriSchema, await c.req.json());
  const data = await registerMistriProfile(auth, input, c.get("locale"));
  return c.json({ ok: true, data, meta: { locale: c.get("locale") } }, 201);
});

app.patch("/mistri/status", async (c) => {
  const auth = c.get("auth");
  assertAuthenticated(auth);
  const input = parseOrThrow(updateMistriOnlineStatusSchema, await c.req.json());
  const data = await updateMyMistriStatus(auth, input, c.get("locale"));
  return c.json({ ok: true, data, meta: { locale: c.get("locale") } });
});

app.get("/mistri/nearby-requests", async (c) => {
  const auth = c.get("auth");
  assertAuthenticated(auth);
  const data = await listMistriNearbyRequests(auth, c.get("locale"));
  return c.json({ ok: true, data, meta: { locale: c.get("locale"), total: data.length } });
});

app.post("/mistri/requests/:bookingId/offer", async (c) => {
  const auth = c.get("auth");
  assertAuthenticated(auth);
  const input = parseOrThrow(createMistriOfferSchema, await c.req.json());
  const data = await submitMistriOffer(auth, c.req.param("bookingId"), input, c.get("locale"));
  return c.json({ ok: true, data, meta: { locale: c.get("locale") } }, 201);
});

app.get("/mistri/jobs", async (c) => {
  const auth = c.get("auth");
  assertAuthenticated(auth);
  const data = await listMistriActiveJobs(auth, c.get("locale"));
  return c.json({ ok: true, data, meta: { locale: c.get("locale"), total: data.length } });
});

app.patch("/mistri/jobs/:bookingId/progress", async (c) => {
  const auth = c.get("auth");
  assertAuthenticated(auth);
  const input = parseOrThrow(updateMistriJobProgressSchema, await c.req.json());
  const data = await updateMistriJobProgress(
    auth,
    c.req.param("bookingId"),
    input,
    c.get("locale"),
  );
  return c.json({ ok: true, data, meta: { locale: c.get("locale") } });
});

// ============================================================================
// UNIFIED NEPAL PAYMENTS (ESEWA EPAY V2 + KHALTI KPG-2 + MANUAL QR)
// ============================================================================

app.post("/payments/initiate", async (c) => {
  const auth = c.get("auth");
  assertAuthenticated(auth);
  const input = parseOrThrow(initiatePaymentSchema, await c.req.json());
  const data = await initiatePayment(auth, input, getRequestOrigin(c.req.raw));
  return c.json({ ok: true, data, meta: { locale: c.get("locale") } }, 201);
});

app.get("/payments/esewa/checkout/:paymentId", async (c) => {
  const html = await getEsewaCheckoutHtml(
    c.req.param("paymentId"),
    getRequestOrigin(c.req.raw),
  );
  return c.html(html);
});

app.get("/payments/esewa/callback", async (c) => {
  const origin = getRequestOrigin(c.req.raw);
  const result = await verifyEsewaCallback({
    encodedData: c.req.query("data"),
    paymentId: c.req.query("paymentId"),
    statusParam: c.req.query("status"),
  });
  const redirectUrl = new URL("/payments/result", origin);
  redirectUrl.searchParams.set("status", result.ok ? "success" : "failed");
  redirectUrl.searchParams.set("provider", "esewa");
  if (result.paymentId) redirectUrl.searchParams.set("paymentId", result.paymentId);
  if (result.reason) redirectUrl.searchParams.set("reason", result.reason);
  return c.redirect(redirectUrl.toString(), 303);
});

app.get("/payments/khalti/callback", async (c) => {
  const origin = getRequestOrigin(c.req.raw);
  const result = await verifyKhaltiCallback({
    pidx: c.req.query("pidx"),
    paymentId: c.req.query("paymentId"),
  });
  const redirectUrl = new URL("/payments/result", origin);
  redirectUrl.searchParams.set("status", result.ok ? "success" : "failed");
  redirectUrl.searchParams.set("provider", "khalti");
  if (result.paymentId) redirectUrl.searchParams.set("paymentId", result.paymentId);
  if (result.reason) redirectUrl.searchParams.set("reason", result.reason);
  return c.redirect(redirectUrl.toString(), 303);
});

app.post("/payments/:id/manual-proof", async (c) => {
  const auth = c.get("auth");
  assertAuthenticated(auth);
  const input = parseOrThrow(manualPaymentProofSchema, await c.req.json());
  const data = await submitManualPaymentProof(auth, c.req.param("id"), input);
  return c.json({ ok: true, data, meta: { locale: c.get("locale") } });
});

app.get("/payments/mine", async (c) => {
  const auth = c.get("auth");
  assertAuthenticated(auth);
  const data = await listMyPayments(auth);
  return c.json({ ok: true, data, meta: { locale: c.get("locale") } });
});

app.get("/payments/:id/status", async (c) => {
  const auth = c.get("auth");
  assertAuthenticated(auth);
  const data = await getPaymentStatus(auth, c.req.param("id"));
  return c.json({ ok: true, data, meta: { locale: c.get("locale") } });
});

// ============================================================================
// SCOPED SUPABASE STORAGE SIGNED UPLOADS
// ============================================================================

app.post("/uploads/signed-url", async (c) => {
  const auth = c.get("auth");
  const body = parseOrThrow(
    z.object({
      purpose: z.string().min(2),
      fileName: z.string().min(1).max(200),
      contentType: z.string().optional(),
    }),
    await c.req.json(),
  );
  const data = await createSignedUploadTarget(auth, body);
  return c.json({ ok: true, data, meta: { locale: c.get("locale") } });
});

// ============================================================================
// ADMIN & OFFICE DISPATCH OPERATIONS
// ============================================================================

app.get("/admin/payments", async (c) => {
  const query = parseOrThrow(adminPaymentsQuerySchema, c.req.query());
  const result = await listAdminPayments(c.get("auth")!, query);
  return c.json({
    ok: true,
    data: result.items,
    meta: {
      locale: c.get("locale"),
      page: result.page,
      limit: result.limit,
      total: result.total,
      hasMore: result.hasMore,
    },
  });
});

app.post("/admin/payments/:id/approve", async (c) => {
  const input = parseOrThrow(adminPaymentDecisionSchema, await c.req.json().catch(() => ({})));
  const data = await adminApproveOrRejectPayment(c.get("auth")!, c.req.param("id"), true, input.adminNote);
  return c.json({ ok: true, data, meta: { locale: c.get("locale") } });
});

app.post("/admin/payments/:id/reject", async (c) => {
  const input = parseOrThrow(adminPaymentDecisionSchema, await c.req.json().catch(() => ({})));
  const data = await adminApproveOrRejectPayment(c.get("auth")!, c.req.param("id"), false, input.adminNote);
  return c.json({ ok: true, data, meta: { locale: c.get("locale") } });
});

app.get("/admin/maintenance/bookings", async (c) => {
  const query = parseOrThrow(adminBookingsQuerySchema, c.req.query());
  const result = await listAdminBookings(c.get("auth")!, query, c.get("locale"));
  return c.json({
    ok: true,
    data: result.items,
    meta: {
      locale: c.get("locale"),
      page: result.page,
      limit: result.limit,
      total: result.total,
      hasMore: result.hasMore,
    },
  });
});

app.patch("/admin/maintenance/bookings/:id/assign", async (c) => {
  const input = parseOrThrow(assignProviderSchema, await c.req.json());
  const data = await assignBookingProvider(
    c.get("auth")!,
    c.req.param("id"),
    input.providerId,
    input.adminNotes,
    c.get("locale"),
  );
  return c.json({ ok: true, data, meta: { locale: c.get("locale") } });
});

app.patch("/admin/maintenance/bookings/:id/status", async (c) => {
  const input = parseOrThrow(updateBookingStatusSchema, await c.req.json());
  const data = await updateAdminBookingStatus(c.get("auth")!, c.req.param("id"), input, c.get("locale"));
  return c.json({ ok: true, data, meta: { locale: c.get("locale") } });
});

app.get("/admin/maintenance/live-board", async (c) => {
  const data = await getAdminLiveMaintenanceBoard(c.get("auth")!, c.get("locale"));
  return c.json({ ok: true, data, meta: { locale: c.get("locale") } });
});

app.get("/admin/maintenance/providers", async (c) => {
  const data = await listServiceProviders(c.get("auth")!, c.get("locale"));
  return c.json({ ok: true, data, meta: { locale: c.get("locale") } });
});

app.post("/admin/maintenance/providers", async (c) => {
  const input = parseOrThrow(createProviderSchema, await c.req.json());
  const data = await createServiceProvider(c.get("auth")!, input, c.get("locale"));
  return c.json({ ok: true, data, meta: { locale: c.get("locale") } }, 201);
});

app.patch("/admin/maintenance/providers/:id/approval", async (c) => {
  const input = parseOrThrow(adminApproveProviderSchema, await c.req.json());
  const data = await approveServiceProvider(
    c.get("auth")!,
    c.req.param("id"),
    input,
    c.get("locale"),
  );
  return c.json({ ok: true, data, meta: { locale: c.get("locale") } });
});

app.post("/admin/capabilities", async (c) => {
  const input = parseOrThrow(
    z.object({
      userId: z.string().uuid(),
      capability: CapabilitySchema,
      enabled: z.boolean().default(true),
    }),
    await c.req.json(),
  );
  const data = await adminSetUserCapability(c.get("auth")!, input.userId, input.capability, input.enabled);
  return c.json({ ok: true, data, meta: { locale: c.get("locale") } });
});

app.get("/admin/location-approvals", async (c) => {
  const search = c.req.query("search") || undefined;
  const onlyApproved = c.req.query("approved") === "true";
  const data = await listAdminLocationApprovals(c.get("auth")!, {
    search,
    onlyApproved,
  });
  return c.json({ ok: true, data, meta: { locale: c.get("locale") } });
});

app.patch("/admin/location-approvals/:userId", async (c) => {
  const input = parseOrThrow(
    updateExactLocationApprovalSchema,
    await c.req.json(),
  );
  const data = await updateAdminLocationApproval(
    c.get("auth")!,
    c.req.param("userId"),
    input,
  );
  return c.json({ ok: true, data, meta: { locale: c.get("locale") } });
});

/**
 * Authenticated helper for legacy web listing creation flows so exact home/business
 * coordinates are always stored privately in RLS-locked `private_exact_locations`
 * while the caller receives deterministic ~150m distorted public coordinates.
 */
app.post("/locations/register-exact", async (c) => {
  const auth = c.get("auth");
  assertAuthenticated(auth);
  const input = parseOrThrow(
    z.object({
      entityType: z.enum(["listing", "pending_listing", "job", "employer"]),
      entityId: z.string().trim().min(1).max(64),
      latitude: z.number().min(-90).max(90),
      longitude: z.number().min(-180).max(180),
      exactAddress: z.string().trim().max(300).nullable().optional(),
    }),
    await c.req.json(),
  );

  // Enforce ownership or staff capability before storing/updating exact private coordinates
  if (!auth.isAdmin && !auth.isFieldAgent && !auth.isSupportAdmin) {
    if (input.entityType === "listing") {
      const listing = await prisma.listing.findUnique({
        where: { id: BigInt(input.entityId) },
        select: { createdBy: true, owner_user_id: true },
      });
      const isOwner =
        listing &&
        (listing.owner_user_id === auth.authUserId ||
          listing.createdBy?.toLowerCase() === auth.email.toLowerCase());
      if (!isOwner) throw new AppError(403, "FORBIDDEN", "Not authorized for this listing.");
    } else if (input.entityType === "pending_listing") {
      const pending = await prisma.pending_listings.findUnique({
        where: { id: BigInt(input.entityId) },
        select: { createdby: true, owner_user_id: true },
      });
      const isOwner =
        pending &&
        (pending.owner_user_id === auth.authUserId ||
          pending.createdby?.toLowerCase() === auth.email.toLowerCase());
      if (!isOwner) throw new AppError(403, "FORBIDDEN", "Not authorized for this listing.");
    } else if (input.entityType === "job") {
      const job = await prisma.job.findUnique({
        where: { id: Number(input.entityId) },
        select: { employerId: true },
      });
      if (!job || job.employerId !== auth.jobUserId) {
        throw new AppError(403, "FORBIDDEN", "Not authorized for this job.");
      }
    } else if (input.entityType === "employer" && Number(input.entityId) !== auth.jobUserId) {
      throw new AppError(403, "FORBIDDEN", "Not authorized for this employer profile.");
    }
  }

  const { publicCoords } = await upsertPrivateExactLocation(
    input.entityType,
    input.entityId,
    input.latitude,
    input.longitude,
    input.exactAddress ?? null,
  );
  return c.json({
    ok: true,
    data: { publicCoordinates: publicCoords },
    meta: { locale: c.get("locale") },
  });
});

export const GET = handle(app);
export const POST = handle(app);
export const PUT = handle(app);
export const PATCH = handle(app);
export const DELETE = handle(app);
export const OPTIONS = handle(app);
