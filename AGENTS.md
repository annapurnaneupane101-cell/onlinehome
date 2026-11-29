# AGENTS.md — OnlineHome Total Monorepo (Web + Dual-Domain + 2 Expo Mobile Apps)

> **Save Tokens First**: Read `@SPEC.md`, `@BUSINESS_LOGIC.md`, and `@DATABASE_SCHEMA.md` at the monorepo root before exploring files or making schema/business assumptions.

---

## 1. Architecture: Turborepo + `pnpm` Unified Monorepo

**OnlineHome Total** powers four clients from one monorepo backed by one Supabase project (`edprxvdtxhpeoxztcmon`), one Prisma schema (`packages/db`), one server domain core (`packages/core`), and one versioned Hono REST API (`/api/v1/*` inside `apps/web`):

1. **Web App 1 & 2 (`apps/web`)**: Single Next.js 16 + React 19 + Tailwind v4 app serving BOTH:
   - **`onlinehome.com.np`** (`/en/*`, `/ne/*`): Real Estate (Rent/Buy/Sell/Requests), Home Maintenance (`/services`), Unified Admin & Field Agent desks.
   - **`jobsewa.org`** (`/en/*`, `/ne/*`, and `/en/jobs/*` pre-cutover): Dedicated JobSewa portal routed automatically by `apps/web/proxy.ts` (`jobsewa.org/{locale}/* → /{locale}/jobs/*`), with secure Cross-Domain One-Time Token Handoff SSO.
2. **Mobile App 1 (`apps/mobile-onlinehome`)**: Full Expo Managed + Expo Router super-app (`scheme: onlinehome`, `np.com.onlinehome.app`) covering Properties, Home Maintenance, Jobs, eSewa/Khalti WebView payments, EN/NE toggle, and Expo Push Notifications.
3. **Mobile App 2 (`apps/mobile-jobsewa`)**: Ready-to-serve standalone JobSewa Expo Router app (`scheme: jobsewa`, `org.jobsewa.app`) mounting `@onlinehome/mobile-features` directly with zero duplicated business logic.

---

## 2. Workspace Layout

```text
apps/
├── web/                  # @onlinehome/web (Next.js 16 + Hono /api/v1/* + proxy.ts dual-domain & /en|/ne router)
├── mobile-onlinehome/    # @onlinehome/mobile-onlinehome (Expo Managed full app)
└── mobile-jobsewa/       # @onlinehome/mobile-jobsewa (Expo Managed standalone JobSewa shell)

packages/
├── db/                   # @onlinehome/db (Prisma 6 schema, SQL migrations, idempotent Kathmandu seed, singleton client)
├── schemas/              # @onlinehome/schemas (Zod v4 contracts, DTOs, enums, Nepal constants)
├── i18n/                 # @onlinehome/i18n (Shared EN/NE dictionaries + pickLocalized + formatNpr)
├── core/                 # @onlinehome/core (Server-only domain services: Auth/RBAC/SSO, Properties, Jobs, Maintenance, Payments, Uploads)
├── api-client/           # @onlinehome/api-client (Typed HTTP client shared across Web & both Expo apps)
├── mobile-ui/            # @onlinehome/mobile-ui (Themed React Native primitives for OnlineHome & JobSewa)
├── mobile-features/      # @onlinehome/mobile-features (Shared Expo screens: Auth, Payments WebView, Jobs, Account)
└── config-typescript/    # @onlinehome/config-typescript (Shared tsconfig presets)
```

---

## 3. Commands (Run From Monorepo Root)

- `pnpm dev` / `pnpm dev:web` — Starts `apps/web` on `http://localhost:3000` (`http://jobsewa.localhost:3000` tests standalone `jobsewa.org` routing locally).
- `pnpm dev:mobile` — Starts `apps/mobile-onlinehome` in Expo.
- `pnpm dev:mobile-jobs` — Starts `apps/mobile-jobsewa` in Expo.
- `pnpm db:generate` — Generates Prisma Client from `packages/db/prisma/schema.prisma`.
- `pnpm db:migrate` — Applies idempotent additive foundation SQL migration to Supabase.
- `pnpm db:seed` — Idempotently seeds bilingual Kathmandu locations, Home Maintenance categories, default Kalanki tech team, and backfills `user_capabilities`.
- `pnpm typecheck` — Runs `turbo run typecheck` across all apps and packages.
- `pnpm lint` — Runs `turbo run lint`.
- `pnpm build` — Builds `@onlinehome/web` with Turborepo + Turbopack.

---

## 4. Non-Negotiable Rules

1. **Strictly NO Phone/SMS Authentication**: Use **100% Supabase Auth with Email/Password, Google OAuth, and Facebook OAuth only**. Never re-introduce SMS OTP auth or legacy raw JSON `session` cookies.
2. **External `ROOMSEWA_API_BASE_URL` is Strictly Receive-Only (`GET` Only)**: Never send `POST`, `PUT`, `PATCH`, or `DELETE` to `https://api.roomsewa.com.np/rsewa/api/v1/business/jobs`.
3. **Contact Privacy Gates**:
   - `listing.gharbeti_number` and `listing.real_address_` are strictly restricted to `admin` and `field_agent` capabilities.
   - Job applicant `phone` and `email` are strictly masked for employers unless `job_vacancy_unlocks.isUnlocked === true` (or caller is `admin` / `field_agent` / `support_admin`).
4. **JobSewa Module Isolation**: Keep `apps/web/app/jobs/*`, `apps/web/components/jobsewa/*`, and `apps/web/lib/jobsewa/*` isolated from OnlineHome web UI components, and keep mobile JobSewa features inside `@onlinehome/mobile-features`.
5. **Single Root `.env` File**: `.env` lives strictly at the monorepo root (no duplicate `.env` files or symlinks inside `apps/*` or `packages/*` — Next.js, Prisma, and both Expo `app.config.ts` read only what they need directly from `./.env`). Sync across computers using the AES-256-GCM vault (`pnpm env:lock` / `pnpm env:unlock` via `.env.enc`).
6. **Domain & Locale Routing Lives in `apps/web/proxy.ts`**: Always use `<JobLink>` / `useJobPath()` inside JobSewa and `localizePath()` / `PortalHandoffLink` inside OnlineHome.
