# 14-Day MVP Launch Roadmap (`onlinehome.com.np` + `onlinehome.com.np/jobs`)

> **Canonical Execution Roadmap**
> Goal: Run **OnlineHome Real Estate** (`onlinehome.com.np`) and **JobSewa** (`onlinehome.com.np/jobs` & future `jobsewa.org`) from a single flat Next.js 16 root project on Vercel backed by one unified Supabase database (`edprxvdtxhpeoxztcmon`).

---

## Phase 1: Database & Schema Unification (Days 1–2) — [COMPLETED]
- [x] Audit all 15 Real Estate tables (`edprxvdtxhpeoxztcmon`) and 17 JobSewa tables (`dipwdxnijvzvlpqwognj`) for zero naming collisions (legacy unused UUID `job_applications` archived as `job_applications_legacy_uuid`).
- [x] Generate idempotent migration (`prisma/merge_jobsewa_tables.sql` & `prisma/migrate_jobsewa_data.mjs`) for all 17 JobSewa tables.
- [x] Merge all 17 JobSewa models into root `prisma/schema.prisma` (`multiSchema` with `auth` and `public`).
- [x] Create all 17 JobSewa tables in `edprxvdtxhpeoxztcmon` and copy all 125 existing rows from `dipwdxnijvzvlpqwognj`.

## Phase 2: Route & UI Integration into Single Flat Root App (Days 3–5) — [COMPLETED]
- [x] Merge JobSewa `actions/*`, `lib/jobsewa/*`, and `components/jobsewa/*` into root (namespaced cleanly so existing property components are untouched).
- [x] Lock external `ROOMSEWA_API_BASE_URL` strictly Receive-Only (`GET` only) in `lib/jobsewa/roomsewa.ts`.
- [x] Mount JobSewa pages under `/jobs/*` inside `app/jobs/`:
  - `/jobs` — Main JobSewa Home (also `/` on `jobsewa.org`)
  - `/jobs/browse` — Find Jobs filterable board (also `/browse` on `jobsewa.org`)
  - `/jobs/[jobId]` — Vacancy detail & 1-click apply
  - `/jobs/hire` — Free SME job posting & Rs. 1,000 Direct Unlock onboarding
  - `/jobs/dashboard/*` — Applicant dashboard
  - `/jobs/employer-dashboard/*` — Employer dashboard
  - `/jobs/admin-dashboard` — JobSewa Admin Control Center (eSewa/Kumari Bank QR, Rs. 1,000 unlock approvals)
  - `/jobs/agent-dashboard` — Kalanki Office Agent Training Desk (Rs. 500 training & guaranteed interview pipeline)
  - `/jobs/support-inbox` — Live customer support chat inbox
- [x] Add redirect from legacy `/jobs-internships` and `/jobsewa/*` to `/jobs/*` in `next.config.mjs`.
- [x] Add multi-domain router in `proxy.ts` (`jobsewa.org/* -> /jobs/*`).

## Phase 3: Unified Auth & Homepage Switcher (Days 6–8) — [COMPLETED]
- [x] Add equal 50/50 `HomePortalSwitcher` on `/` (**"Are you Looking for?" -> Properties: Room / Home / Land | Job: Full Time / Part Time Jobs**).
- [x] Connect `actions/auth.ts`, `contexts/AuthContext.tsx`, and `/jobs/auth/callback` to sync Supabase `auth.users` with both `public.profiles` (Property) and `public.users` (JobSewa) under one session.
- [ ] Optional polish: Add 1-click **"Switch: Property <-> Jobs"** bar inside `/admin` <-> `/jobs/admin-dashboard` and `/agent` <-> `/jobs/agent-dashboard`.

## Phase 4: Production Verification & Vercel Deployment (Days 9–14) — [IN PROGRESS]
- [x] Consolidate single `.env` at project root and verify `npx prisma generate`, `npm run typecheck`, and `npm run build` with 0 errors.
- [ ] Set unified environment variables in Vercel (`edprxvdtxhpeoxztcmon` Supabase URL, keys, `DATABASE_URL`, `DIRECT_URL`, `ROOMSEWA_*`) and attach `jobsewa.org` when ready.
- [ ] Smoke-test all 4 core revenue loops on `onlinehome.com.np`:
  1. Tenant room request + Rs. 500 showing fee + 2-field-partner dispatch.
  2. SME free job posting (`/jobs/hire`).
  3. Candidate online application + Kalanki office Rs. 500 training & guaranteed-interview tracking (`/jobs/agent-dashboard`).
  4. Corporate employer Rs. 1,000 direct contact unlock (`/jobs/admin-dashboard`).

---

## Deferred (Post-MVP / After Day 14)
- Automated eSewa / Khalti merchant API webhook verification (MVP uses QR code + transaction reference + 1-click Admin approval).
- Dedicated mobile app (`EXPO_PUBLIC_*`) push notification sync.
- Automated first-month salary placement invoice generator.
