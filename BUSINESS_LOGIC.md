# OnlineHome Total — Unified Business Logic & Operating Rules

> **Canonical Reference Document**
> See also `@SPEC.md`, `@AGENTS.md`, and `@DATABASE_SCHEMA.md`.

---

## 1. Platform Architecture (4 Targets, 1 Backend)

- **Monorepo Root**: Turborepo + `pnpm` workspace.
- **Web (`apps/web`)**:
  - `onlinehome.com.np` (`/en/*`, `/ne/*`) — Real Estate, Home Maintenance (`/services`), and JobSewa (`/jobs/*` until external `jobsewa.org` cutover).
  - `jobsewa.org` (`/en/*`, `/ne/*`) — Served automatically from `apps/web` via `proxy.ts` host rewriting (`jobsewa.org/{locale}/* → /{locale}/jobs/*`), with single-use Cross-Domain Token Handoff SSO (`POST /api/v1/auth/handoff/create` → `GET /api/v1/auth/handoff/exchange`).
- **Mobile**:
  - `apps/mobile-onlinehome` (`onlinehome://`) — Full super-app (Properties, Home Maintenance, Jobs, Account, EN/NE, eSewa/Khalti WebView, Expo Push).
  - `apps/mobile-jobsewa` (`jobsewa://`) — Standalone JobSewa app mounting `@onlinehome/mobile-features`.
- **Shared API**: Versioned Hono REST API (`/api/v1/*`) backed by `@onlinehome/core`, `@onlinehome/db`, `@onlinehome/schemas`, and `@onlinehome/i18n`.

---

## 2. Unified Auth & Multi-Capability RBAC

- **Auth Methods**: Strictly **Email/Password + Google OAuth + Facebook OAuth** via Supabase Auth (`edprxvdtxhpeoxztcmon`). **Zero phone/SMS OTP auth.**
- **Dual-Transport Verification**: Web uses `@supabase/ssr` HTTP-only cookies; Expo mobile apps use `expo-secure-store` + `Authorization: Bearer <jwt>`.
- **Multi-Capability Roles (`public.user_capabilities`)**: One account can simultaneously hold `customer`, `job_seeker`, `gharbeti` (opt-in), `employer` (opt-in), `technician` (admin-granted), `field_agent` (admin-granted), `support_admin` (admin-granted), and `admin`.

---

## 3. Vertical A: Real Estate (Room / Flat / House / Land)

- **100% Free Listing for Property Owners (Gharbetis)**: Submissions enter `public.pending_listings` (`status = 'pending'`) and enable `gharbeti` capability.
- **Gharbeti Privacy Rule**: Raw `gharbeti_number` and `real_address_` are strictly hidden from anonymous users and standard accounts; only `admin` and `field_agent` capabilities can read them.
- **Room-Showing Registration Fee (NPR 500)**: Tracked in `public.payments` (`purpose = ROOM_SHOWING_FEE`), atomically updating `property_requests.hasPaid = 'yes'` upon verification.

---

## 4. Vertical B: JobSewa (SME Free Tier, Rs. 500 Training & Rs. 1,000 Unlock)

- **Free SME Vacancy Posting**: Any employer posts vacancies free locally in Supabase (`public.jobs`).
- **Two Fulfillment Modes**:
  1. `AGENCY_TRAINING` (Free SME Default): Applicant phone/email remain masked; Kalanki office screens, trains (NPR 500 `JOB_TRAINING_FEE`), and sends job-ready candidates for guaranteed interviews (`public.agency_candidate_tracks`).
  2. `DIRECT_UNLOCK` (Corporate Paid Tier — NPR 1,000 `JOB_DIRECT_UNLOCK`): Verified via eSewa, Khalti, or Manual QR in `public.payments`, atomically unlocking `job_vacancy_unlocks.is_unlocked = true` so the employer receives applicant phone, email, and CV download.
- **Receive-Only RoomSewa Sync**: `ROOMSEWA_API_BASE_URL` is strictly **`GET`-only**. Never push local vacancies or applications upstream.

---

## 5. Vertical C: Home Maintenance & Repair (Managed Office-Dispatch Model)

- **Categories (`public.service_categories`)**: Bilingual EN/NE catalog (Plumbing, Electrical, AC/Appliance, Painting, Carpentry, Deep Cleaning, Water Tank/Solar, General Handyman) with flat **NPR 500 inspection/visit fee**.
- **Booking Lifecycle (`public.service_bookings`)**:
  1. `REQUESTED` — Customer selects category, Kathmandu area/address, issue summary/photos, preferred date/slot, and chooses **Pay Now (eSewa / Khalti / Manual QR)** or **Pay on Visit**.
  2. `CONFIRMED` — Automatically triggered upon NPR 500 payment verification (`MAINTENANCE_INSPECTION_FEE`) or `PAY_ON_VISIT` confirmation.
  3. `ASSIGNED` — Admin/Office dispatches a vetted technician from `public.service_providers` in `/admin/maintenance`; customer receives push notification and sees the assigned technician's call button.
  4. `IN_PROGRESS` → `COMPLETED` — Technician completes work; optional final quote (`MAINTENANCE_FINAL_PAYMENT`) recorded.
  5. **Post-Job Review (`public.service_reviews`)** — Customer submits 1–5 star rating; atomically updates `service_providers.avg_rating`.

---

## 6. Unified Nepal Payments Engine

All 5 payment purposes (`ROOM_SHOWING_FEE`, `JOB_TRAINING_FEE`, `JOB_DIRECT_UNLOCK`, `MAINTENANCE_INSPECTION_FEE`, `MAINTENANCE_FINAL_PAYMENT`) flow through `/api/v1/payments/*` into `public.payments`:
- **eSewa ePay v2**: Mandatory HMAC-SHA256 verification + server-to-server Status Check API.
- **Khalti KPG-2**: Server-to-server `/epayment/initiate/` + `/epayment/lookup/` verification.
- **Manual QR (eSewa / Kumari Bank) & Cash**: Proof submission (`PENDING_VERIFICATION`) with 1-click Admin approval in `/admin/payments`.
