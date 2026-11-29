# Unified Supabase Database Schema (`edprxvdtxhpeoxztcmon`)

> **Canonical Database Reference**
> Active Unified Supabase Project: **`edprxvdtxhpeoxztcmon`** (`https://edprxvdtxhpeoxztcmon.supabase.co`)
> Legacy JobSewa Source (migrated from): **`dipwdxnijvzvlpqwognj`**
> Single Prisma Schema: `prisma/schema.prisma` (`schemas = ["auth", "public"]`).

---

## 1. Zero-Collision Audit Summary

All **15** Real Estate tables in `public` and all **17** JobSewa tables in `public` coexist in `edprxvdtxhpeoxztcmon` with **zero naming collisions**:

- Supabase Auth uses `auth.users` (UUID `id`).
- Real Estate user profiles use `public.profiles` (UUID `id`, `user_id` -> `auth.users.id`).
- JobSewa uses `public.users` (`id SERIAL PRIMARY KEY`, `auth_user_id UUID` linking to `auth.users.id`).
- In `prisma/schema.prisma`:
  - `model users` maps to `auth.users` (`@@schema("auth")`).
  - `model User` maps to `public.users` (`@@map("users")`, `@@schema("public")`).

---

## 2. Domain A: Real Estate Tables (15 Tables in `public`)

| # | Table Name (`public.*`) | Primary Key | Purpose |
|---|---|---|---|
| 1 | `profiles` | `id UUID` (`user_id UUID` -> `auth.users.id`) | Real estate user profile, role (`Admin`, `Agent`, `Buyer`), phone verification, GPS coordinates |
| 2 | `listing` | `id BIGSERIAL` | Approved/active property listings (Rent/Buy, price, rooms, coordinates, `gharbeti_name`, `gharbeti_number`, `real_address_`, `waterType`) |
| 3 | `listingImages` | `id BIGSERIAL` | Property photo URLs (`listing_id` -> `listing.id`) |
| 4 | `listingVideos` | `id BIGSERIAL` | Property video URLs (`listing_id` -> `listing.id`) |
| 5 | `water_types` | `id SERIAL` | Lookup table for water availability types |
| 6 | `listing_water_types` | `(listing_id, water_type_id)` | Many-to-many join between `listing` and `water_types` |
| 7 | `pending_listings` | `id BIGSERIAL` | Submissions awaiting admin/agent moderation |
| 8 | `pendinglistingimages` | `id BIGSERIAL` | Images attached to `pending_listings` |
| 9 | `property_requests` | `id UUID` | Tenant/buyer room & property requests (`hasPaid`, `status`, `budget`, `location`) |
| 10 | `requestedproperties` | `id UUID` | Public property request form submissions with JSON coordinates & SMS status |
| 11 | `sent_notifications` | `id UUID` | Dedup log of property matches sent to `property_requests` (`UNIQUE(request_id, listing_id)`) |
| 12 | `verification_codes` | `id SERIAL` | Email OTP verification codes (`user_id` -> `auth.users.id`) |
| 13 | `chatwoot_contacts` | `id UUID` | Customer support contact records |
| 14 | `subscribers` | `id UUID` | Newsletter / alert email subscribers |
| 15 | `testByAshok` | `id TEXT` | Internal test table |

---

## 3. Domain B: JobSewa Tables (17 Tables in `public`, Migrated from `dipwdxnijvzvlpqwognj`)

| # | Table Name (`public.*`) | Prisma Model | Primary Key | Purpose |
|---|---|---|---|---|
| 16 | `users` | `User` | `id SERIAL` | JobSewa user account (`auth_user_id UUID`, `email UNIQUE`, `user_name`, `role`: `applicant` / `employer` / `agent` / `admin`, `phone_number`) |
| 17 | `employers` | `Employer` | `id INT` (matches `users.id`) | Company profile (`name`, `organization_type`, `team_size`, `website_url`, `location`, logo/banner) |
| 18 | `applicants` | `Applicant` | `id INT` (matches `users.id`) | Job seeker profile (`biography`, `education`, `experience`, `resume_url`, `resume_name`, `location`) |
| 19 | `jobs` | `Job` | `id SERIAL` | Job vacancies (`title`, `company_name`, `min_salary`, `max_salary`, `job_type`, `work_type`, `employer_id`, `is_closed`) |
| 20 | `job_applications` | `JobApplication` | `id SERIAL` | Candidate applications to a `Job` (`job_id` -> `jobs.id`, `applicant_id`, `status`, `resume_url`, `cover_letter`) |
| 21 | `saved_jobs` | `SavedJob` | `id SERIAL` | Bookmarked jobs (`UNIQUE(user_id, job_id)`) |
| 22 | `agency_settings` | `AgencySetting` | `id INT` (default `1`) | Admin-configurable fees & payment QR codes (`unlock_original_price_npr = 2000`, `unlock_fee_npr = 1000`, `training_fee_npr = 500`, eSewa & Kumari Bank details) |
| 23 | `job_vacancy_unlocks` | `JobVacancyUnlock` | `id SERIAL` | Tracks whether an employer vacancy uses `AGENCY_TRAINING` (free SME tier) or `DIRECT_UNLOCK` (Rs. 1,000 paid tier, `UNIQUE(job_id, employer_id)`) |
| 24 | `agency_candidate_tracks` | `AgencyCandidateTrack` | `id SERIAL` | Kalanki office agent pipeline for each application (`application_id UNIQUE`, `stage`, `training_fee_paid`, `training_fee_amount`, `assigned_agent_id`, `assigned_agent_name`, `agent_notes`) |
| 25 | `whatsapp_leads` | `WhatsappLead` | `id SERIAL` | Quick-apply / direct call / WhatsApp candidate inquiries (`name`, `phone_number`, `job_id`, `source`) |
| 26 | `support_chat_sessions` | `SupportChatSession` | `id SERIAL` | Live support chat sessions (`session_token UNIQUE`, `name`, `phone_number`, `status`) |
| 27 | `support_chat_messages` | `SupportChatMessage` | `id SERIAL` | Messages inside a `SupportChatSession` (`session_id` -> `support_chat_sessions.id`, `sender`, `content`) |
| 28 | `support_admins` | `SupportAdmin` | `id SERIAL` | Authorized support/admin staff (`phone_number UNIQUE`, `email UNIQUE`, `is_active`) |
| 29 | `push_subscriptions` | `PushSubscription` | `id SERIAL` | Web push notification endpoints (`endpoint UNIQUE`, `p256dh`, `auth`) |
| 30 | `roomsewa_options` | `RoomsewaOption` | `id INT` (default `1`) | Synced job categories, job types, workplaces, and salary periods JSON metadata |
| 31 | `roomsewa_vacancies` | `RoomsewaVacancy` | `id BIGINT` | External/synced RoomSewa job vacancy mirror |
| 32 | `roomsewa_applications` | `RoomsewaApplication` | `id BIGINT` | External/synced RoomSewa job applications mirror |

> Note: An unused legacy UUID `job_applications` table that existed in `edprxvdtxhpeoxztcmon` was archived as `job_applications_legacy_uuid` for zero data loss.

---

## 4. Row Level Security (RLS) & Access Rules

1. **Server Actions & Prisma (`DATABASE_URL` / `DIRECT_URL`)**:
   - All JobSewa mutations (`actions/auth.ts`, `actions/jobs.ts`, `actions/applicant.ts`, `actions/employer.ts`, `actions/agency.ts`) execute server-side through Prisma and enforce role checks (`getCurrentUser()`) in TypeScript before returning sensitive columns.
2. **Applicant Contact Privacy Gate**:
   - An employer querying `/jobsewa/employer-dashboard/applications` only receives raw `applicantPhone` and `applicantEmail` if `job_vacancy_unlocks.is_unlocked = true` for that `(job_id, employer_id)` OR if the requester is an Admin/Agent (`isAdmin || isAgent`).
3. **Gharbeti Contact Privacy Gate**:
   - Public property queries on `public.listing` must never expose `gharbeti_number` or `real_address_` to unauthenticated or standard `Buyer` sessions; only `Admin` and `Agent` roles in `public.profiles` can view landlord phone numbers.
