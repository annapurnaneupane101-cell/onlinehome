# OnlineHome.com.np + JobSewa — Unified Business Logic & Operating Rules

> **Canonical Reference Document**
> Read `@BUSINESS_LOGIC.md`, `@DATABASE_SCHEMA.md`, and `@AGENTS.md` at the root of this workspace before writing code or running migrations.

---

## 1. Platform Architecture (Single Flat Next.js 16 App)

- **Single Project Root**: `/home/aayan-neupane/Desktop/jobSewaRoomSewa/` (one `package.json`, one `node_modules`, one `.env`, one Vercel deployment).
  - **OnlineHome Real Estate**: served at `/` (`onlinehome.com.np`).
  - **JobSewa Portal**: served at `/jobs/*` (`onlinehome.com.np/jobs`), with built-in domain routing in `proxy.ts` so connecting `jobsewa.org` automatically rewrites `jobsewa.org/*` -> `/jobs/*` with **zero codebase split**.
- **Single Unified Database**: Both Real Estate and JobSewa read/write the same Supabase PostgreSQL project **`edprxvdtxhpeoxztcmon`** (`https://edprxvdtxhpeoxztcmon.supabase.co`, 32 `public` tables).
- **Single Unified Authentication**: One Supabase Auth session works across `/` and `/jobs` (auto-bridging `auth.users`, `public.profiles`, and `public.users`).

---

## 2. Homescreen Switcher & URL Map

- **Homepage (`/`)**:
  - Directly below the Header, `HomePortalSwitcher` displays **"Are you Looking for?"** with two **equal-weight single-line 50/50 cards**:
    - **Left Card — `Properties`**: Home icon + attractive accent line + **`Room / Home / Land`** (scrolls smoothly to `#property-listings` map & properties below).
    - **Right Card — `Job`**: Briefcase icon + attractive accent line + **`Full Time / Part Time Jobs`** (opens JobSewa at `/jobs` today, or `https://jobsewa.org` once connected).
- **Property Routes (`app/`)**: `/`, `/rent`, `/buy`, `/sell`, `/all-properties`, `/add-new-listing`, `/view-listing/[id]`, `/request-property`, `/admin`, `/agent`.
- **JobSewa Routes (`app/jobs/*`)**:
  - `/jobs` — JobSewa homepage & hero job search
  - `/jobs/browse` — Filterable job board (Find Jobs)
  - `/jobs/[jobId]` — Individual job vacancy detail & application
  - `/jobs/hire` — Free SME / Corporate job posting
  - `/jobs/dashboard/*` — Job Seeker dashboard
  - `/jobs/employer-dashboard/*` — Employer dashboard & Rs. 1,000 direct unlock
  - `/jobs/admin-dashboard` — JobSewa Admin Control Center
  - `/jobs/agent-dashboard` — Kalanki Office Agent Training Desk
  - `/jobs/support-inbox` — Live customer support chat inbox
  - `/jobs/login` & `/jobs/register` — Job-branded entry pages using the shared Supabase Auth session
- **Redirects**: `/jobsewa/*` and `/jobs-internships` automatically redirect to `/jobs/*`.

---

## 3. Unified Authentication & Single Sign-On (SSO)

- **Shared Supabase Auth (`edprxvdtxhpeoxztcmon`)**:
  - Supabase Auth owns `auth.users` (UUID `id`).
  - Real Estate profile data lives in `public.profiles` (`user_id` UUID -> `auth.users.id`).
  - JobSewa user/role data lives in `public.users` (`id` SERIAL PK, `auth_user_id` UUID -> `auth.users.id`, `email` unique) linked to `public.applicants` and `public.employers`.
- **OAuth Callback BasePath**: In `jobSewa`, OAuth callbacks always redirect to `${origin}${withBasePath("/auth/callback")}` so Google/Facebook login resolves cleanly through `/jobsewa/auth/callback` (and `/auth/callback` once on `jobsewa.org`).

---

## 4. Real Estate Business Logic (Room / Home / Land & 2 Field Partners)

### 4.1 Supply Side (Gharbeti / Property Owners)
- **100% Free Listing for Property Owners**: Gharbetis and property sellers list rooms, flats, houses, shutters, and land for free via `/add-new-listing`.
- **Moderation & Contact Privacy**:
  - New listings enter `public.pending_listings` (`status = 'pending'`) or `public.listing` (`admin_status = 'Pending'`).
  - **Gharbeti Privacy Rule**: Landlord raw phone numbers (`gharbeti_number`, `real_address_`) are hidden from public anonymous visitors and only accessible to Admin and verified Field Partners/Agents so tenants cannot bypass OnlineHome after discovering a listing.

### 4.2 Demand Side (Tenants / Buyers) & 2 Field Partners Model
- **Property Request & Matching (`public.property_requests`)**:
  - Tenants submit room/flat requirements (location, budget, room count, phone) or inquire on listings.
- **Upfront Registration / Room-Showing Fee**:
  - Tenants pay an upfront registration / room-showing fee (e.g., **Rs. 500**, tracked via `property_requests.hasPaid`) before a field partner takes them on physical room visits.
- **Closing Commission & Partner Split**:
  - Upon successful rental placement or deal closure, the tenant pays the agreed closing commission (e.g., half-month / 1-month rent or fixed package tier).
  - Split between **OnlineHome Office** and the **Field Partner (1 of the 2 field agents)** who physically showed and closed the property.
- **Anti-Leakage / Time-Protection Rules for Field Partners**:
  1. Never dispatch a field partner for physical showing without confirming `khali_hune_date` / room availability with the Gharbeti first.
  2. Log every matched notification in `public.sent_notifications` (`request_id`, `listing_id`) to prevent duplicate SMS/email blasts.

---

## 5. JobSewa Business Logic (SME Free Tier, Rs. 500 Candidate Guarantee & Rs. 1,000 Corporate Unlock)

### 5.1 Supply Side (Employers: SME Free Tier vs. Corporate Direct Unlock)
- **Free Job Vacancy Posting**:
  - Any Nepal SME, shop, school, IT company, or corporate employer can post a job vacancy for **Rs. 0 (Free)** via `/jobsewa/hire` or `/jobsewa/employer-dashboard/jobs/create`.
- **Two Employer Fulfillment Modes (`public.job_vacancy_unlocks.service_mode`)**:
  1. **`AGENCY_TRAINING` (Default — Free for SMEs)**:
     - Employer pays **Rs. 0**.
     - Employer does *not* see raw unvetted applicant phone numbers directly; JobSewa's Kalanki office team screens, trains, and sends job-ready candidates to the employer.
  2. **`DIRECT_UNLOCK` (Corporate Paid Tier — Rs. 1,000 per Vacancy)**:
     - Discounted from `unlock_original_price_npr = 2000` to `unlock_fee_npr = 1000` (configurable by Admin in `public.agency_settings`).
     - Employer pays **Rs. 1,000** via eSewa (`9851451644` — Ashok Neupane) or Kumari Bank QR (`2040182542300001` — ASHOK NEUPANE) and submits the transaction reference / screenshot.
     - Once Admin approves in `/jobsewa/admin-dashboard` (`is_unlocked = true`, `status = 'APPROVED'`), the employer immediately unlocks full contact details (phone, email, CV download) for all applicants on that vacancy.

### 5.2 Demand Side (Job Seekers: Rs. 500 Kalanki Office Training & Guaranteed Interview)
- **Free Online Application**:
  - Candidates browse `/jobsewa/jobs` and submit applications (`public.job_applications`) or WhatsApp quick-inquiries (`public.whatsapp_leads`) for free.
- **Rs. 500 Job-Readiness Training & Guaranteed Placement Pipeline (`public.agency_candidate_tracks`)**:
  - Recruiting agents at the **Kalanki Office** call applicants and invite them for in-person interview readiness & workplace training.
  - **Nominal Training Fee**: **Rs. 500** (`training_fee_npr = 500`, tracked via `training_fee_paid = true`, `training_fee_amount = 500`).
  - **The Guarantee Rule**: Paying Rs. 500 covers **Kalanki office training + guaranteed job interviews until the candidate gets hired**, with an optional first-month salary commission on placement.
  - **Agent Pipeline Stages (`agency_candidate_tracks.stage`)**:
    1. `NEW_APPLICANT` — Applied online; waiting for agent phone outreach.
    2. `CALLED_TO_OFFICE` — Agent called candidate and scheduled Kalanki office visit.
    3. `TRAINING_PAID` — Candidate attended office and paid Rs. 500 (`training_fee_paid = true`).
    4. `TRAINING_COMPLETED` — Candidate completed interview/workplace readiness training.
    5. `SENT_TO_INTERVIEW` — Dispatched to employer interview(s) (repeated across matching SMEs until hired).
    6. `HIRED` — Candidate placed in the job (triggers optional placement commission settlement & marks agent attribution via `assigned_agent_id` / `assigned_agent_name`).
    7. `REJECTED_OR_DROPPED` — Candidate withdrew or failed to attend.

### 5.3 External Room Sewa Jobs API (`ROOMSEWA_API_BASE_URL`) — Strictly Receive-Only (`GET` Only)
- **Endpoint**: `https://api.roomsewa.com.np/rsewa/api/v1/business/jobs` (`ROOMSEWA_TEAM_ID="7"`)
- **Hard Rule (Fetch-Only / Receive-Only)**:
  - Our platform **ONLY** fetches jobs and options from `ROOMSEWA_API_BASE_URL` via `GET` requests (`GET /`, `GET /:id`, `GET /options`, `GET /mine`, `GET /:id/applicants`, `GET /applications/mine`).
  - **ZERO outbound writes**: `roomSewaRequest()` in `jobSewa/lib/roomsewa.ts` blocks any non-`GET` method (`POST`, `PUT`, `PATCH`, `DELETE`) at the client level.
  - All jobs posted or edited on our site, all job status changes, and all candidate job applications are saved **100% locally in our unified Supabase database (`edprxvdtxhpeoxztcmon`)** and are **never** pushed or submitted to `api.roomsewa.com.np`.
