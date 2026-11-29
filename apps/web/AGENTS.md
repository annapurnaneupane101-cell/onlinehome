# AGENTS.md — Unified Single-App OnlineHome + JobSewa

> **Save Tokens First**: Read `@BUSINESS_LOGIC.md` and `@DATABASE_SCHEMA.md` at the project root before exploring files or making schema/business assumptions.

---

## 1. Architecture: Single Flat Next.js 16 App (Dual-Domain Ready)

Both **OnlineHome Real Estate (`onlinehome.com.np`)** and **JobSewa (`onlinehome.com.np/jobs` & `jobsewa.org`)** live in this **single flat root Next.js project** with:
- **One `package.json` & one `node_modules`** (Next.js `16.x`, React `19.x`, Prisma `6.x`, Tailwind v4, Sonner toasts, Turbopack-native PWA Service Worker).
- **One `.env` file** (`.env` at root — loaded by both Next.js and Prisma CLI).
- **One unified Supabase database** (`edprxvdtxhpeoxztcmon`, 32 `public` tables: 15 Real Estate + 17 JobSewa).
- **One unified Supabase Auth session** across `/` and `/jobs`.
- **Built-in dual-domain router** in `proxy.ts` (Next.js 16 middleware):
  - Requests arriving on `jobsewa.org` (or `www.jobsewa.org`, `*.jobsewa.org`, `jobsewa.localhost`) automatically rewrite `/* -> /jobs/*`, canonicalize `/jobs/* -> /*` via 308 redirect, and set `x-portal-domain: jobsewa`.
  - All JobSewa links (`<JobLink>` / `useJobPath()`), server redirects (`jobRedirect()`), OAuth callbacks, dynamic `/manifest.webmanifest`, `/robots.txt`, and `/sitemap.xml` are **100% domain-aware**.
  - Once `jobsewa.org` is connected and `NEXT_PUBLIC_JOBSEWA_URL=https://jobsewa.org` is set in Vercel, requests to `onlinehome.com.np/jobs/*` automatically 308-redirect to `https://jobsewa.org/*` for zero duplicate SEO content.

---

## 2. Folder Layout

- `app/page.js` — Main homepage (`/`): SSR + 60s ISR `HomePortalSwitcher` (**Properties: Room / Home / Land** | **Job: Full Time / Part Time Jobs**) + Property Map & Listings (`lib/public-listings.ts`).
- `app/jobs/` — All JobSewa routes (zero imports from OnlineHome; only shared root import is `@/lib/prisma`):
  - `app/jobs/layout.tsx` — JobSewa shell (`JobSewaDomainProvider`, `Navbar`, `Footer`, `FloatingWhatsAppButton`, `PwaInstallPrompt`, `Montserrat`/`Urbanist` fonts, `.jobsewa-portal`).
  - `app/jobs/page.tsx` — JobSewa Home (`/jobs`, and `/` on `jobsewa.org`).
  - `app/jobs/browse/page.tsx` — Filterable job board (`/jobs/browse`, and `/browse` on `jobsewa.org`).
  - `app/jobs/[jobId]/page.tsx` — Job vacancy detail (`/jobs/[jobId]`, and `/[jobId]` on `jobsewa.org`).
  - `app/jobs/hire`, `app/jobs/dashboard/*`, `app/jobs/employer-dashboard/*`, `app/jobs/admin-dashboard`, `app/jobs/agent-dashboard`, `app/jobs/support-inbox`, `app/jobs/roomsewa-sync`, `app/jobs/login`, `app/jobs/register`, `app/jobs/auth/callback`.
- `app/manifest.webmanifest/route.ts`, `app/robots.ts`, `app/sitemap.ts` — Domain-aware PWA manifest & SEO endpoints.
- `app/api/` — Combined API routes (OnlineHome + JobSewa `api/roomsewa/sync`, `api/payments/esewa/*`).
- `actions/` — JobSewa Server Actions (`auth.ts`, `jobs.ts`, `applicant.ts`, `employer.ts`, `agency.ts`, `chat.ts`, `notifications.ts`).
- `components/jobsewa/` — JobSewa UI & domain components (`portal-link.tsx` provides `<JobLink>`, `useJobPath`, `JobSewaDomainProvider`).
- `lib/jobsewa/` — JobSewa utilities, routes (`routes.ts`, `routes-server.ts`), cached catalog (`db.ts`), validators, Supabase storage helpers, and receive-only Room Sewa client (`lib/jobsewa/prisma.ts` re-exports the shared `@/lib/prisma` singleton).
- `proxy.ts` — Dual-domain router (`jobsewa.org/* <-> /jobs/*`, auto-cutover via `NEXT_PUBLIC_JOBSEWA_URL`) + `/agent` auth guard + security/cache headers.
- `public/sw.js` — Lightweight Turbopack-native Service Worker with offline fallback and Web Push notification handling.

---

## 3. Commands

Run directly from this root folder:
- `npm run dev` — Starts the single unified app on **`http://localhost:3000`** (`/` = Properties, `/jobs` = JobSewa; use `http://jobsewa.localhost:3000` to test standalone domain routing locally).
- `npm run build` — Runs `prisma generate && next build --turbopack`.
- `npm run typecheck` — Runs `tsc --noEmit --incremental false --pretty false`.
- `npm run lint` — Runs `eslint .`.

---

## 4. Non-Negotiable Rules

1. **Keep `components/jobsewa/*`, `lib/jobsewa/*`, `actions/*`, and `app/jobs/*` cleanly isolated** from OnlineHome (`components/ui/*`, `app/_components/*`) — the only shared root import is `@/lib/prisma`, ensuring JobSewa stays independently deployable or extractable at any time.
2. **`app/Provider.tsx` dynamically imports OnlineHome's Header, Footer & Chatwoot** and skips them on `/jobs/*`, `/admin/*`, `/agent/*`, and `jobsewa.org` so JobSewa never downloads OnlineHome shell JS.
3. **External `ROOMSEWA_API_BASE_URL` is strictly Receive-Only (`GET` only)**: Never send `POST`, `PUT`, `PATCH`, or `DELETE` to `https://api.roomsewa.com.np/rsewa/api/v1/business/jobs`.
4. **Domain routing lives in `proxy.ts` (NOT `middleware.js`)**: Next.js 16 uses `proxy.ts`.
5. **Single `.env` file (`.env` at root)**: Works for both Next.js and Prisma CLI (do not duplicate into `.env.local`).
6. **Always use `<JobLink>` / `useJobPath()` / `jobRedirect()` inside JobSewa** instead of hardcoding `/jobs/...` directly into `next/link`, `router.push`, or `redirect()`.
