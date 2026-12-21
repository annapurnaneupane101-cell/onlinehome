import type {
  AdminApproveProviderInput,
  AdminLiveBoardDto,
  ApiMeta,
  ApiResponse,
  ApplicantProfileDto,
  ApplicantProfileInput,
  ApplicationStatus,
  ApplyJobInput,
  AuthMeDto,
  BookingStatus,
  CreateJobInput,
  CreateMistriOfferInput,
  CreatePropertyInput,
  CreatePropertyRequestInput,
  CreateProviderInput,
  CreateServiceBookingInput,
  CreateServiceReviewInput,
  InitiatePaymentInput,
  JobApplicationDto,
  JobDto,
  JobQueryInput,
  Locale,
  LocationDto,
  ManualPaymentProofInput,
  MistriNearbyRequestDto,
  NearbyMistriDto,
  NewsletterSubscribeInput,
  PaymentDto,
  PaymentInitiateResponseDto,
  PropertyDto,
  PropertyQueryInput,
  PropertyRequestDto,
  RegisterMistriInput,
  RegisterPushTokenInput,
  ReverseGeocodeDto,
  SelfServiceCapability,
  ServiceBookingDto,
  ServiceBookingOfferDto,
  ServiceCategoryDto,
  ServiceProviderDto,
  UpdateJobInput,
  UpdateMistriJobProgressInput,
  UpdateMistriOnlineStatusInput,
  UpdateProfileInput,
  WhatsappLeadInput,
} from "@onlinehome/schemas";

export class ApiClientError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly details?: unknown;

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export interface ApiClientConfig {
  baseUrl: string;
  getAccessToken?: () => Promise<string | null> | string | null;
  getLocale?: () => Locale;
  clientApp?:
    | "web_onlinehome"
    | "web_jobsewa"
    | "mobile_onlinehome"
    | "mobile_jobsewa"
    | "mobile_mistrisewa";
}

function buildQuery(params: Record<string, unknown>): string {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === null || v === "") continue;
    qs.set(k, String(v));
  }
  const s = qs.toString();
  return s ? `?${s}` : "";
}

export function createApiClient(config: ApiClientConfig) {
  const normalizedBase = config.baseUrl.replace(/\/+$/, "");

  async function request<T>(
    path: string,
    init: {
      method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
      body?: unknown;
      query?: Record<string, unknown>;
    } = {},
  ): Promise<{ data: T; meta?: ApiMeta }> {
    const locale = config.getLocale?.() ?? "en";
    const token = config.getAccessToken ? await config.getAccessToken() : null;
    const queryStr = buildQuery({ lang: locale, ...(init.query ?? {}) });
    const url = `${normalizedBase}/api/v1${path}${queryStr}`;

    const headers: Record<string, string> = {
      Accept: "application/json",
      "Accept-Language": locale,
      ...(config.clientApp ? { "X-Client-App": config.clientApp } : {}),
    };
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
    if (init.body !== undefined) {
      headers["Content-Type"] = "application/json";
    }

    const res = await fetch(url, {
      method: init.method ?? "GET",
      headers,
      body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
      credentials: token ? "omit" : "include",
    });

    const json = (await res.json().catch(() => null)) as ApiResponse<T> | null;
    if (!res.ok || !json || !json.ok) {
      const errObj = json && !json.ok ? json.error : null;
      throw new ApiClientError(
        res.status,
        errObj?.code ?? "INTERNAL_ERROR",
        errObj?.message ?? `Request failed with HTTP ${res.status}`,
        errObj?.details,
      );
    }
    return { data: json.data, meta: json.meta };
  }

  return {
    health: () =>
      request<{ status: string; projectRef: string; timestamp: string }>("/health"),

    geo: {
      country: () =>
        request<{
          countryCode: string | null;
          isNepal: boolean | null;
          recommendedLocale: "ne" | "en" | null;
        }>("/geo/country"),
    },

    locations: {
      list: (params?: { search?: string; popular?: boolean; valleyOnly?: boolean }) =>
        request<LocationDto[]>("/locations", { query: params }),
      reverse: (lat: number, lng: number) =>
        request<ReverseGeocodeDto>("/locations/reverse", { query: { lat, lng } }),
    },

    auth: {
      me: () => request<AuthMeDto>("/auth/me"),
      updateProfile: (body: UpdateProfileInput) =>
        request<AuthMeDto>("/auth/me", { method: "PATCH", body }),
      enableCapability: (capability: SelfServiceCapability) =>
        request<AuthMeDto>("/auth/capabilities/enable", {
          method: "POST",
          body: { capability },
        }),
      createHandoff: (targetOrigin: string, nextPath = "/") =>
        request<{ exchangeUrl: string; expiresAt: string }>("/auth/handoff/create", {
          method: "POST",
          body: { targetOrigin, nextPath },
        }),
    },

    devices: {
      registerPushToken: (body: RegisterPushTokenInput) =>
        request<{ id: string }>("/devices/push-token", { method: "POST", body }),
      deactivatePushToken: (token: string) =>
        request<{ deactivated: boolean }>("/devices/push-token", {
          method: "DELETE",
          body: { token },
        }),
    },

    properties: {
      list: (query?: Partial<PropertyQueryInput>) =>
        request<PropertyDto[]>("/properties", { query }),
      getById: (id: string) => request<PropertyDto>(`/properties/${id}`),
      create: (body: CreatePropertyInput) =>
        request<{
          id: string;
          status: string;
          postTitle: string;
          postTitleNe?: string | null;
          address: string;
          price: number;
          unitCount?: number;
          facilities?: string[];
          images: string[];
          isGuest?: boolean;
          claimToken?: string | null;
          createdAt: string;
        }>("/properties", { method: "POST", body }),
      claim: (body: { pendingListingId: string; claimToken: string }) =>
        request<{ id: string; claimed: boolean }>("/properties/claim", {
          method: "POST",
          body,
        }),
      mine: () =>
        request<{ approved: PropertyDto[]; pending: Array<Record<string, unknown>> }>(
          "/properties/mine",
        ),
      createRequest: (body: CreatePropertyRequestInput) =>
        request<PropertyRequestDto>("/property-requests", { method: "POST", body }),
      myRequests: () => request<PropertyRequestDto[]>("/property-requests/mine"),
    },

    jobs: {
      list: (query?: Partial<JobQueryInput>) => request<JobDto[]>("/jobs", { query }),
      getById: (id: number) => request<JobDto>(`/jobs/${id}`),
      create: (body: CreateJobInput) =>
        request<JobDto>("/jobs", { method: "POST", body }),
      update: (id: number, body: UpdateJobInput) =>
        request<JobDto>(`/jobs/${id}`, { method: "PATCH", body }),
      remove: (id: number) =>
        request<{ deleted: boolean; id: number }>(`/jobs/${id}`, { method: "DELETE" }),
      apply: (jobId: number, body: ApplyJobInput) =>
        request<{ id: number; status: string }>(`/jobs/${jobId}/apply`, {
          method: "POST",
          body,
        }),
      withdrawApplication: (applicationId: number) =>
        request<{ withdrawn: boolean; id: number }>(`/jobs/applications/${applicationId}`, {
          method: "DELETE",
        }),
      toggleSave: (jobId: number) =>
        request<{ saved: boolean; jobId: number }>(`/jobs/${jobId}/save`, {
          method: "POST",
        }),
      saved: () => request<JobDto[]>("/jobs/saved"),
      myApplications: () => request<JobApplicationDto[]>("/jobs/applications/mine"),
      getApplicantProfile: () => request<ApplicantProfileDto>("/applicant/profile"),
      updateApplicantProfile: (body: ApplicantProfileInput) =>
        request<ApplicantProfileDto>("/applicant/profile", { method: "PATCH", body }),
      employerJobs: () =>
        request<
          Array<
            JobDto & {
              unlock: {
                id: number | null;
                serviceMode: string;
                isUnlocked: boolean;
                status: string;
              };
            }
          >
        >("/employer/jobs"),
      employerApplications: (jobId?: number) =>
        request<JobApplicationDto[]>("/employer/applications", {
          query: jobId ? { jobId } : undefined,
        }),
      updateApplicationStatus: (applicationId: number, status: ApplicationStatus) =>
        request<{ id: number; status: string }>(`/employer/applications/${applicationId}/status`, {
          method: "PATCH",
          body: { status },
        }),
    },

    maintenance: {
      categories: () => request<ServiceCategoryDto[]>("/maintenance/categories"),
      nearbyMistris: (query?: {
        lat?: number;
        lng?: number;
        categoryId?: number;
        radiusKm?: number;
      }) => request<NearbyMistriDto[]>("/maintenance/nearby-mistris", { query }),
      createBooking: (body: Partial<CreateServiceBookingInput> & {
        categoryId: number;
        addressEn: string;
        contactName: string;
        contactPhone: string;
        issueDescriptionEn: string;
      }) => request<ServiceBookingDto>("/maintenance/bookings", { method: "POST", body }),
      myBookings: () => request<ServiceBookingDto[]>("/maintenance/bookings/mine"),
      getBooking: (id: string) => request<ServiceBookingDto>(`/maintenance/bookings/${id}`),
      acceptOffer: (bookingId: string, offerId: string) =>
        request<ServiceBookingDto>(`/maintenance/bookings/${bookingId}/accept-offer`, {
          method: "POST",
          body: { offerId },
        }),
      cancelBooking: (id: string, reason?: string) =>
        request<ServiceBookingDto>(`/maintenance/bookings/${id}/cancel`, {
          method: "PATCH",
          body: { reason },
        }),
      submitReview: (id: string, body: CreateServiceReviewInput) =>
        request<{ id: string; rating: number }>(`/maintenance/bookings/${id}/review`, {
          method: "POST",
          body,
        }),
    },

    mistri: {
      profile: () => request<ServiceProviderDto | null>("/mistri/profile"),
      register: (body: RegisterMistriInput) =>
        request<ServiceProviderDto>("/mistri/register", { method: "POST", body }),
      updateStatus: (body: UpdateMistriOnlineStatusInput) =>
        request<ServiceProviderDto>("/mistri/status", { method: "PATCH", body }),
      nearbyRequests: () => request<MistriNearbyRequestDto[]>("/mistri/nearby-requests"),
      sendOffer: (bookingId: string, body: CreateMistriOfferInput) =>
        request<ServiceBookingOfferDto>(`/mistri/requests/${bookingId}/offer`, {
          method: "POST",
          body,
        }),
      myJobs: () => request<ServiceBookingDto[]>("/mistri/jobs"),
      updateJobProgress: (bookingId: string, body: UpdateMistriJobProgressInput) =>
        request<ServiceBookingDto>(`/mistri/jobs/${bookingId}/progress`, {
          method: "PATCH",
          body,
        }),
    },

    payments: {
      initiate: (body: InitiatePaymentInput) =>
        request<PaymentInitiateResponseDto>("/payments/initiate", { method: "POST", body }),
      submitManualProof: (paymentId: string, body: ManualPaymentProofInput) =>
        request<PaymentDto>(`/payments/${paymentId}/manual-proof`, {
          method: "POST",
          body,
        }),
      mine: () => request<PaymentDto[]>("/payments/mine"),
      status: (paymentId: string) => request<PaymentDto>(`/payments/${paymentId}/status`),
    },

    uploads: {
      createSignedUrl: (body: { purpose: string; fileName: string; contentType?: string }) =>
        request<{
          bucket: string;
          objectPath: string;
          signedUrl: string;
          token: string;
          publicUrl: string;
        }>("/uploads/signed-url", { method: "POST", body }),
    },

    support: {
      submitWhatsAppLead: (body: WhatsappLeadInput) =>
        request<{ id: number; saved: boolean }>("/support/whatsapp-lead", {
          method: "POST",
          body,
        }),
      subscribeNewsletter: (body: NewsletterSubscribeInput) =>
        request<{ subscribed: boolean; alreadySubscribed?: boolean; message: string }>(
          "/newsletter/subscribe",
          {
            method: "POST",
            body,
          },
        ),
    },

    admin: {
      payments: (query?: { vertical?: string; status?: string; page?: number }) =>
        request<PaymentDto[]>("/admin/payments", { query }),
      approvePayment: (paymentId: string, adminNote?: string) =>
        request<PaymentDto>(`/admin/payments/${paymentId}/approve`, {
          method: "POST",
          body: { adminNote },
        }),
      rejectPayment: (paymentId: string, adminNote?: string) =>
        request<PaymentDto>(`/admin/payments/${paymentId}/reject`, {
          method: "POST",
          body: { adminNote },
        }),
      maintenanceBookings: (query?: { status?: BookingStatus; categoryId?: number }) =>
        request<ServiceBookingDto[]>("/admin/maintenance/bookings", { query }),
      assignProvider: (bookingId: string, providerId: string, adminNotes?: string) =>
        request<ServiceBookingDto>(`/admin/maintenance/bookings/${bookingId}/assign`, {
          method: "PATCH",
          body: { providerId, adminNotes },
        }),
      updateBookingStatus: (
        bookingId: string,
        body: { status: BookingStatus; finalQuoteNpr?: number | null; adminNotes?: string },
      ) =>
        request<ServiceBookingDto>(`/admin/maintenance/bookings/${bookingId}/status`, {
          method: "PATCH",
          body,
        }),
      liveMaintenanceBoard: () =>
        request<AdminLiveBoardDto>("/admin/maintenance/live-board"),
      providers: () => request<ServiceProviderDto[]>("/admin/maintenance/providers"),
      createProvider: (body: CreateProviderInput) =>
        request<ServiceProviderDto>("/admin/maintenance/providers", {
          method: "POST",
          body,
        }),
      approveProvider: (providerId: string, body: AdminApproveProviderInput) =>
        request<ServiceProviderDto>(`/admin/maintenance/providers/${providerId}/approval`, {
          method: "PATCH",
          body,
        }),
    },
  };
}

export type OnlineHomeApiClient = ReturnType<typeof createApiClient>;
