# OnlineHome Total — Technical Architecture Blueprint (`SPEC.md`)

> **Status**: Architecture Locked (Pre-Implementation Blueprint)
> **Scope**: Unified platform powering **OnlineHome** (`onlinehome.com.np` + Expo Mobile App 1) and **JobSewa** (`jobsewa.org` + Expo Mobile App 2) across Real Estate, Jobs, and Home Maintenance in Kathmandu, Nepal.
> **Constraint**: Solo developer · Strict 12-week delivery timeline · Zero phone/SMS OTP auth (Email + Google + Facebook only) · Zero destructive migration of live production database `edprxvdtxhpeoxztcmon`.

---

## 0. Locked Architectural Decisions

| # | Area | Locked Decision |
|---|---|---|
| 1 | **Monorepo & Web Topology** | **Turborepo + `pnpm`** monorepo with **one unified Next.js 16 app** (`apps/web`, migrated from [nextJSApp/](file:///home/aayan-neupane/Desktop/onlinehome.com.np%20Full%20Projects/nextJSApp)) serving both `onlinehome.com.np` and `jobsewa.org` via `proxy.ts`, alongside `apps/mobile-onlinehome`, `apps/mobile-jobsewa`, and shared `packages/*`. JobSewa modules remain strictly isolated for future extraction if ever needed. |
| 2 | **Shared API Layer** | **Versioned REST API (`/api/v1/*`) via Hono** mounted inside `apps/web` (`app/api/v1/[[...route]]/route.ts`), backed by shared domain services (`packages/core`), Zod contracts (`packages/schemas`), and a typed TanStack Query client (`packages/api-client`). Extractable to a standalone Node/Bun server later with zero mobile endpoint changes. |
| 3 | **Auth, Cross-Domain SSO & RBAC** | **100% Supabase Auth (Email/Password + Google OAuth + Facebook OAuth — strictly NO phone/SMS authentication)**. Retire legacy JobSewa JSON-cookie/SHA-256 auth and `/agent` separate cookies. **Multi-Capability RBAC** (one account can hold multiple roles simultaneously) + **Secure One-Time Token Handoff SSO** between `onlinehome.com.np` and `jobsewa.org`. |
| 4 | **Database Evolution** | **Additive, zero-downtime schema evolution** in the `public` schema on live Supabase project `edprxvdtxhpeoxztcmon`. Keep all 32 existing live tables intact (15 Real Estate + 17 JobSewa), keep `public.profiles` ↔ `public.users` bridged via `auth.users.id`, add clean Shared tables + Home Maintenance tables + nullable `_ne` bilingual columns. |
| 5 | **Home Maintenance Model** | **Managed Office-Dispatch Model** (mirrors the existing Kalanki office & field-agent flow): Customer selects category + Kathmandu location + photos + NPR 500 inspection/booking fee (or pay-on-visit) → Admin assigns vetted technician → live status tracker (`REQUESTED` → `CONFIRMED` → `ASSIGNED` → `IN_PROGRESS` → `COMPLETED`) + post-job rating. |
| 6 | **Nepal Payments Engine** | **Unified Payment Orchestrator (`/api/v1/payments/*`)** writing to one shared `payments` ledger: automated **eSewa ePay v2** + **Khalti KPG-2** (in-app WebView checkout on Expo) **plus** Manual QR (eSewa / Kumari Bank / Fonepay) / Cash-at-Office fallback with 1-click Admin verification. |
| 7 | **Nepali / English i18n** | **Full Bilingual SEO & Data**: `/en/*` and `/ne/*` URL prefixes on Web (`next-intl` + `hreflang` + 308 redirects for legacy unprefixed URLs), shared `packages/i18n` dictionaries (`i18next` on Expo), and additive `_en` / `_ne` database columns with automatic fallback (`field_ne ?? field_en`). |
| 8 | **Mobile Architecture & Scope** | **Expo Managed Workflow + Expo Router + NativeWind** sharing `packages/mobile-ui` and `packages/mobile-features` (`auth`, `jobs`, `payments`, `i18n`). Ship all customer/seeker/employer/gharbeti flows in `apps/mobile-onlinehome` within 12 weeks (Admin/Kalanki Agent stays web-only); scaffold `apps/mobile-jobsewa` as a thin shell reusing `packages/mobile-features/jobs`. |
| 9 | **Git, Vercel & Release Targets** | **Single root Git monorepo** preserving `nextJSApp` commit history via `git mv` into `apps/web`, Vercel Root Directory = `apps/web`, EAS Build targeting **Google Play Store live by Week 12** with **iOS TestFlight / App Store ready in parallel**. |

### Non-Negotiable Platform Invariants (Carried Forward)
1. **Receive-Only RoomSewa Sync**: `ROOMSEWA_API_BASE_URL` (`https://api.roomsewa.com.np/rsewa/api/v1/business/jobs`) is strictly **`GET`-only**. Never send `POST`, `PUT`, `PATCH`, or `DELETE` upstream.
2. **Contact Privacy Gates**:
   - **Gharbeti Privacy**: `listing.gharbeti_number` and `listing.real_address_` are **never** exposed to public/unauthenticated users or standard `customer`/`gharbeti` roles; only `admin` and `field_agent` capabilities may read them.
   - **Applicant Privacy**: Employers only receive raw `applicantPhone` and `applicantEmail` when `job_vacancy_unlocks.is_unlocked = true` for `(job_id, employer_id)`, or when the caller holds `admin` / `field_agent` / `support_admin` capability.
3. **No Phone/SMS Authentication**: Login and signup are strictly Email/Password, Google OAuth, and Facebook OAuth via Supabase Auth. Phone numbers are stored solely as optional/form contact fields for real-world Kathmandu coordination (room visits, Kalanki interviews, technician arrival).

---

## 1. Monorepo Architecture (Turborepo + `pnpm`)

### 1.1 High-Level System Topology

```mermaid
flowchart TB
    subgraph Clients["Client Applications (4 Targets)"]
        W1["onlinehome.com.np\n(Next.js 16 · /en/* & /ne/*)"]
        W2["jobsewa.org\n(Next.js 16 via proxy.ts · /en/* & /ne/*)"]
        M1["apps/mobile-onlinehome\n(Expo Router · Full Super-App)"]
        M2["apps/mobile-jobsewa\n(Expo Router · JobSewa Thin Shell)"]
    end

    subgraph SharedClient["Shared Client Packages"]
        API_CLI["packages/api-client\n(Typed fetch + TanStack Query)"]
        SCHEMAS["packages/schemas\n(Zod DTOs + Domain Constants)"]
        I18N["packages/i18n\n(EN/NE Dictionaries)"]
        MUI["packages/mobile-ui\n(NativeWind Primitives)"]
        MFEAT["packages/mobile-features\n(Shared Auth, Jobs, Payments Screens)"]
    end

    subgraph Backend["Unified Backend inside apps/web (Extractable)"]
        PROXY["proxy.ts\n(Host Router + Locale Router + Headers)"]
        HONO["Hono REST API\n/api/v1/[[...route]]"]
        CORE["packages/core\n(Domain Services, RBAC, Payments, SSO)"]
        DB["packages/db\n(Prisma 6 Client + Schema)"]
    end

    subgraph Infra["Managed Infrastructure"]
        SUPA_AUTH["Supabase Auth\n(Email + Google + Facebook)"]
        SUPA_DB[("Supabase PostgreSQL\nedprxvdtxhpeoxztcmon")]
        SUPA_ST["Supabase Storage\n(Photos, CVs, Receipts)"]
        PAY["eSewa ePay v2 + Khalti KPG-2"]
        RS["RoomSewa Jobs API\n(Strictly GET-Only)"]
    end

    W1 --> PROXY
    W2 --> PROXY
    PROXY --> HONO
    M1 --> MFEAT --> API_CLI
    M2 --> MFEAT
    M1 --> MUI
    M2 --> MUI
    W1 --> API_CLI
    W2 --> API_CLI
    API_CLI --> SCHEMAS
    API_CLI --> HONO
    M1 --> I18N
    M2 --> I18N
    W1 --> I18N
    W2 --> I18N

    HONO --> CORE --> DB --> SUPA_DB
    CORE --> SUPA_AUTH
    CORE --> SUPA_ST
    CORE --> PAY
    CORE -. "GET only" .-> RS
```

### 1.2 Directory Structure

```text
onlinehome-total/                       # Single root Git repo (preserved from nextJSApp)
├── pnpm-workspace.yaml
├── turbo.json
├── package.json                        # Root scripts: dev, build, typecheck, lint, db:*
├── .env                                # Single canonical local env (never duplicated)
├── SPEC.md                             # This technical blueprint
├── AGENTS.md                           # Updated monorepo operating rules
├── BUSINESS_LOGIC.md
├── DATABASE_SCHEMA.md
│
├── apps/
│   ├── web/                            # Migrated from nextJSApp/ (Next.js 16, React 19, Tailwind v4)
│   │   ├── proxy.ts                    # Dual-domain (onlinehome.com.np <-> jobsewa.org) + /en|/ne locale router
│   │   ├── app/
│   │   │   ├── api/v1/[[...route]]/route.ts   # Hono REST API mount point (unlocalized)
│   │   │   ├── api/payments/...        # Legacy webhook aliases redirecting/delegating to /api/v1/payments/*
│   │   │   ├── manifest.webmanifest/   # Domain-aware PWA manifest
│   │   │   ├── robots.ts               # Domain-aware robots.txt
│   │   │   ├── sitemap.ts              # Domain + locale-aware sitemap with hreflang
│   │   │   └── [locale]/               # en | ne (next-intl)
│   │   │       ├── (onlinehome)/       # Real Estate, Home Maintenance, unified Account/Auth
│   │   │       ├── jobs/               # JobSewa portal (rewritten to / on jobsewa.org)
│   │   │       ├── admin/              # Unified Admin Control Center (Properties + Jobs + Maintenance + Payments)
│   │   │       └── agent/              # Unified Field Agent & Kalanki Training Desk
│   │   ├── components/
│   │   │   ├── onlinehome/             # Real Estate + Maintenance web UI
│   │   │   └── jobsewa/                # Strictly isolated JobSewa web UI (uses <JobLink>)
│   │   └── vercel.json                 # Monorepo-aware pnpm/turbo build settings
│   │
│   ├── mobile-onlinehome/              # Expo Managed App 1 (Now: Full OnlineHome Super-App)
│   │   ├── app.config.ts               # bundleIdentifier: np.com.onlinehome.app, scheme: onlinehome
│   │   ├── eas.json                    # development / preview / production profiles
│   │   └── app/                        # Expo Router tabs: Home, Properties, Maintenance, Jobs, Account
│   │
│   └── mobile-jobsewa/                 # Expo Managed App 2 (Future: Scaffolded thin shell on Day 1)
│       ├── app.config.ts               # bundleIdentifier: org.jobsewa.app, scheme: jobsewa
│       ├── eas.json
│       └── app/                        # Mounts screens directly from @onlinehome/mobile-features/jobs & auth
│
└── packages/
    ├── db/                             # @onlinehome/db — Prisma 6 schema, migrations, singleton client, seeders
    ├── schemas/                        # @onlinehome/schemas — Zod v4 schemas, DTOs, enums, Nepal constants (Zero React/Node deps)
    ├── core/                           # @onlinehome/core — Pure server-side domain services (Auth, RBAC, SSO, Listings, Jobs, Maintenance, Payments, RoomSewa GET-only)
    ├── api-client/                     # @onlinehome/api-client — Typed HTTP fetcher + TanStack Query hooks (Web + React Native compatible)
    ├── i18n/                           # @onlinehome/i18n — EN/NE translation JSON namespaces + pickLocalized() helper
    ├── mobile-ui/                      # @onlinehome/mobile-ui — NativeWind design tokens, Buttons, Cards, Sheets, StatusBadges, LocaleToggle
    ├── mobile-features/                # @onlinehome/mobile-features — Reusable Expo feature screens (auth/, jobs/, payments/, account/)
    ├── config-typescript/              # Shared tsconfig presets (base, nextjs, expo, library)
    └── config-eslint/                  # Shared ESLint 9 flat config presets
```

### 1.3 Package Dependency DAG (Enforcing Clean Boundaries)
- `packages/schemas` & `packages/i18n`: **Leaf packages** (zero internal dependencies, zero Node-only APIs — 100% isomorphic across Web, API, and Expo).
- `packages/db`: Depends only on Prisma + `@prisma/client` (server-only).
- `packages/core`: Depends on `packages/db`, `packages/schemas`, `packages/i18n` (server-only; never imported by Expo apps or browser bundles).
- `packages/api-client`: Depends on `packages/schemas` + `@tanstack/react-query` (client-isomorphic; injects platform token provider — cookies on Web, `expo-secure-store` Bearer token on Expo).
- `packages/mobile-ui` & `packages/mobile-features`: Depend on `packages/api-client`, `packages/schemas`, `packages/i18n` (React Native / Expo only).
- `apps/web`: Imports `packages/core`, `packages/db`, `packages/schemas`, `packages/api-client`, `packages/i18n`. JobSewa web folders (`app/[locale]/jobs/*`, `components/jobsewa/*`) remain strictly isolated from OnlineHome web UI components so extracting a second Next.js app later requires only moving those folders.

### 1.4 Turborepo & Deployment Pipeline
- **Package Manager**: `pnpm@9` (via `corepack enable`), `node-linker=hoisted` or pnpm strict with Expo Metro `watchFolders` configured cleanly in each mobile app's `metro.config.js` to resolve symlinked workspace packages without duplicate React versions.
- **React Version Pinning**: Keep React 19 compatibility aligned across `apps/web` (Next.js 16 + React 19) and Expo SDK 53/54 (React 19 + React Native 0.79+), preventing dual-React hook mismatches in Metro.
- **Vercel Deployment**:
  - Set Vercel Project **Root Directory** to `apps/web`.
  - Enable **Include files outside the root directory** in Vercel Project Settings.
  - Build command: `cd ../.. && pnpm turbo run build --filter=@onlinehome/web`.
  - Attach both custom domains (`onlinehome.com.np`, `www.onlinehome.com.np`, `jobsewa.org`, `www.jobsewa.org`) to the single Vercel deployment.

---

## 2. Multi-Domain, Multi-Locale Routing & Shared Auth / RBAC

### 2.1 Combined Host + Locale Router (`apps/web/proxy.ts`)

Every incoming request passes through a deterministic 4-stage pipeline in `proxy.ts`:

1. **Bypass Static & API Routes**: `/api/*`, `/_next/*`, `/sw.js`, `/manifest.webmanifest`, `/robots.txt`, `/sitemap.xml`, and static assets bypass locale/domain rewrites (except setting security headers and `x-portal-domain`).
2. **Host Classification**:
   - `jobsewa.org`, `www.jobsewa.org`, `*.jobsewa.org`, `jobsewa.localhost` → `x-portal-domain: jobsewa`.
   - Everything else (`onlinehome.com.np`, `localhost`) → `x-portal-domain: onlinehome`.
3. **Locale Detection & Canonicalization (`/en/*` & `/ne/*`)**:
   - Supported locales: `["en", "ne"]`, default `"en"`.
   - Unprefixed legacy URLs (e.g., `onlinehome.com.np/rent`, `onlinehome.com.np/jobs/browse`, `jobsewa.org/browse`) inspect the `NEXT_LOCALE` cookie (defaulting to `en`) and emit a **308 Permanent Redirect** (or 307 when cookie-driven `ne`) to `/{locale}/...` so existing indexed Google URLs never 404.
4. **Domain Rewrite & Auto-Cutover**:
   - On `jobsewa.org`:
     - Canonicalize `jobsewa.org/{locale}/jobs/*` → `308` to `jobsewa.org/{locale}/*`.
     - Internally rewrite `jobsewa.org/{locale}/<path>` → `/{locale}/jobs/<path>` (and `jobsewa.org/{locale}` → `/{locale}/jobs`).
   - On `onlinehome.com.np`:
     - When `NEXT_PUBLIC_JOBSEWA_URL=https://jobsewa.org` is enabled, `onlinehome.com.np/{locale}/jobs/*` emits a `308` redirect to `https://jobsewa.org/{locale}/*` (preserving locale & query string) for zero duplicate SEO content.

#### Canonical URL Matrix

| User-Facing URL | Portal | Internal Next.js Route | SEO `hreflang` Pair |
|---|---|---|---|
| `https://onlinehome.com.np/en` | OnlineHome | `/en` | `en` ↔ `/ne` |
| `https://onlinehome.com.np/ne/rent` | OnlineHome | `/ne/rent` | `ne` ↔ `/en/rent` |
| `https://onlinehome.com.np/en/services` | Maintenance | `/en/services` | `en` ↔ `/ne/services` |
| `https://onlinehome.com.np/en/jobs/browse` (pre-cutover) | JobSewa | `/en/jobs/browse` | `en` ↔ `/ne/jobs/browse` |
| `https://jobsewa.org/en/browse` (post-cutover) | JobSewa | `/en/jobs/browse` | `en` ↔ `/ne/browse` |
| `https://jobsewa.org/ne/hire` | JobSewa | `/ne/jobs/hire` | `ne` ↔ `/en/hire` |
| `https://onlinehome.com.np/api/v1/*` | Shared API | `/api/v1/[[...route]]` | `noindex` |

### 2.2 Unified Authentication (Strictly Email + Google + Facebook — Zero SMS Auth)

- **Single Identity Provider**: Supabase Auth (`edprxvdtxhpeoxztcmon`) owns `auth.users.id` (UUID).
- **Allowed Auth Methods**:
  1. Email + Password (with email verification link + password reset via Supabase Auth / SMTP).
  2. Google OAuth (Web PKCE + Expo `expo-web-browser` / `expo-auth-session` PKCE).
  3. Facebook OAuth (Web PKCE + Expo `expo-web-browser` PKCE).
  - **Explicitly Excluded**: Phone/SMS OTP login (`signInWithOtp({ phone })` disabled in Supabase Auth settings and never exposed in UI or API).
- **Mandatory Security Remediations (Retiring Legacy Auth in Phase 1)**:
  - Delete unencrypted `session`, `rs_persona`, and `rs_active_user_id` cookie authentication in `actions/auth.ts`.
  - Remove SHA-256 password hashing, the hardcoded `"Password@123"` bypass, and auto-account creation during login.
  - Retire separate `agent_token` / `agent_role` cookie login in `proxy.ts` and `/api/login/agent`; field agents sign in with their standard Supabase account carrying the `field_agent` capability.
  - Re-verify existing `public.users` records missing `auth_user_id` via an admin migration/backfill script so every real user is linked to `auth.users.id`.
- **Expo Mobile Auth Flow**:
  - Uses `@supabase/supabase-js` with a custom `expo-secure-store` storage adapter (`persistSession: true`, `autoRefreshToken: true`, `detectSessionInUrl: false`).
  - Google/Facebook login uses `supabase.auth.signInWithOAuth({ provider, options: { redirectTo: makeRedirectUri({ path: "auth/callback" }), skipBrowserRedirect: true } })`, opens `WebBrowser.openAuthSessionAsync`, and exchanges `?code=` via `supabase.auth.exchangeCodeForSession(code)`.
  - Deep-link schemes registered in Supabase Auth Redirect URLs:
    - `onlinehome://auth/callback`
    - `jobsewa://auth/callback`
    - `https://onlinehome.com.np/api/v1/auth/callback`
    - `https://jobsewa.org/api/v1/auth/callback`
  - Every mobile API call attaches `Authorization: Bearer <supabase_access_token>` to `/api/v1/*`.

### 2.3 Secure Cross-Domain One-Time Token Handoff SSO (`onlinehome.com.np` ↔ `jobsewa.org`)

Because browsers block sharing `HttpOnly` cookies between `onlinehome.com.np` and `jobsewa.org`, clicking a cross-portal link (e.g., Home Switcher "Jobs" card on `onlinehome.com.np` → `jobsewa.org`) uses a short-lived, single-use server-verified token exchange:

```mermaid
sequenceDiagram
    participant U as Browser
    participant OH as onlinehome.com.np
    participant DB as Supabase DB (auth_handoff_tokens)
    participant JS as jobsewa.org
    participant SA as Supabase Auth Admin

    U->>OH: Click "Open JobSewa" (authenticated via Supabase cookie)
    OH->>OH: POST /api/v1/auth/handoff/create { targetOrigin, nextPath }
    OH->>DB: Insert SHA-256(rawToken), auth_user_id, target_origin, expires_at (30s)
    OH-->>U: 303 Redirect (Referrer-Policy: no-referrer) to jobsewa.org/api/v1/auth/handoff/exchange?t=rawToken&next=/en/browse
    U->>JS: GET /api/v1/auth/handoff/exchange?t=rawToken&next=/en/browse
    JS->>DB: Atomic UPDATE ... SET consumed_at = NOW() WHERE token_hash = SHA-256(rawToken) AND consumed_at IS NULL AND expires_at > NOW() AND target_origin = currentOrigin
    DB-->>JS: Valid row { auth_user_id }
    JS->>SA: admin.generateLink({ type: "magiclink", email }) -> hashed_token
    JS->>SA: serverClient.auth.verifyOtp({ token_hash, type: "magiclink" })
    SA-->>JS: Sets HttpOnly Supabase session cookies scoped to jobsewa.org
    JS-->>U: 303 Redirect to https://jobsewa.org/en/browse (token stripped from URL)
```

**Security Properties**:
- Token is 32 bytes cryptographically random (`crypto.randomBytes(32).toString("base64url")`); only its SHA-256 hash is stored in Postgres.
- Strict 30-second TTL, atomic single-use (`consumed_at`), strict `target_origin` allowlist (`onlinehome.com.np`, `jobsewa.org`, localhost dev origins), and `Referrer-Policy: no-referrer` + `Cache-Control: no-store`.
- If unauthenticated on the source domain, link navigates directly without handoff. If handoff expires or fails, gracefully redirects to the target URL unauthenticated (user can sign in normally with Google/Facebook/Email).

### 2.4 Multi-Capability RBAC Model

One `auth.users.id` UUID can hold multiple additive capabilities simultaneously via `public.user_capabilities`:

| Capability | Default? | Granted By | Permissions |
|---|---|---|---|
| `customer` | Yes (on signup) | Automatic | Browse properties/jobs/services, submit room requests, book home maintenance, pay NPR 500 fees, review services. |
| `job_seeker` | Yes (on signup) | Automatic | Create applicant profile, upload CV, bookmark/apply to jobs, view Kalanki training status. |
| `gharbeti` | Opt-in | Self-service (when posting property) | Submit & manage own property listings (`pending_listings` / `listing`). |
| `employer` | Opt-in | Self-service (on hiring/posting job) | Create company profile, post free vacancies, view applicants (masked until Rs. 1,000 unlock approved). |
| `technician` | Restricted | Admin only | View assigned maintenance bookings, update job progress (web now, mobile post-Week-12). |
| `field_agent` | Restricted | Admin only | View Gharbeti phone/address for assigned showings, run Kalanki candidate training pipeline (`agency_candidate_tracks`), view masked/unmasked candidate contacts. |
| `support_admin` | Restricted | Admin only | Access live support inbox (`support_chat_sessions`), moderate leads. |
| `admin` | Restricted | Super-Admin / DB seed | Full access across Real Estate, JobSewa, Home Maintenance dispatch, Payment verification, Settings, and Capability management. |

**Backward-Compatible Sync Bridge**:
- A shared `ensureUserIdentity(authUser)` helper in `packages/core` guarantees that every authenticated user has:
  1. A `public.profiles` row (`user_id = auth.users.id`)
  2. A `public.users` row (`auth_user_id = auth.users.id`, preserving integer PK for all 17 JobSewa FKs)
  3. Default `customer` + `job_seeker` rows in `public.user_capabilities` (plus auto-backfilling `admin` / `field_agent` / `employer` from existing `profiles.user_role`, `users.role`, and `support_admins`).

---

## 3. Database Schema Design (`edprxvdtxhpeoxztcmon`, Additive in `public`)

All **32 existing live tables** remain untouched and operational. We add **6 shared platform tables**, **4 Home Maintenance tables**, and **additive nullable bilingual columns** to existing vertical tables.

### 3.1 Entity Relationship Overview

```mermaid
erDiagram
    AUTH_USERS ||--|| PROFILES : "1:1 (legacy RE)"
    AUTH_USERS ||--|| USERS : "1:1 (legacy Jobs INT bridge)"
    AUTH_USERS ||--o{ USER_CAPABILITIES : "has many roles"
    AUTH_USERS ||--o{ DEVICE_PUSH_TOKENS : "registers devices"
    AUTH_USERS ||--o{ AUTH_HANDOFF_TOKENS : "cross-domain SSO"
    AUTH_USERS ||--o{ PAYMENTS : "initiates"
    LOCATIONS ||--o{ LISTING : "optional FK"
    LOCATIONS ||--o{ JOBS : "optional FK"
    LOCATIONS ||--o{ SERVICE_BOOKINGS : "location_id"
    SERVICE_CATEGORIES ||--o{ SERVICE_BOOKINGS : "category_id"
    SERVICE_CATEGORIES ||--o{ SERVICE_PROVIDER_CATEGORIES : "m:n"
    SERVICE_PROVIDERS ||--o{ SERVICE_PROVIDER_CATEGORIES : "m:n"
    SERVICE_PROVIDERS ||--o{ SERVICE_BOOKINGS : "assigned_provider_id"
    SERVICE_BOOKINGS ||--o| SERVICE_REVIEWS : "1:1 review"
    SERVICE_BOOKINGS ||--o{ PAYMENTS : "reference_id"
    PROPERTY_REQUESTS ||--o{ PAYMENTS : "reference_id"
    JOB_VACANCY_UNLOCKS ||--o{ PAYMENTS : "reference_id"
    AGENCY_CANDIDATE_TRACKS ||--o{ PAYMENTS : "reference_id"
```

### 3.2 New Shared Entities (6 Tables in `public`)

1. **`user_capabilities`**
   - `id UUID PK DEFAULT gen_random_uuid()`
   - `user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE`
   - `capability TEXT NOT NULL` (`customer | job_seeker | gharbeti | employer | technician | field_agent | support_admin | admin`)
   - `granted_by UUID NULL REFERENCES auth.users(id)`
   - `created_at TIMESTAMPTZ DEFAULT now()`
   - `UNIQUE (user_id, capability)` · Index on `(user_id)` and `(capability)`.

2. **`auth_handoff_tokens`**
   - `id UUID PK DEFAULT gen_random_uuid()`
   - `token_hash TEXT UNIQUE NOT NULL` (SHA-256 hex)
   - `user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE`
   - `source_origin TEXT NOT NULL`
   - `target_origin TEXT NOT NULL`
   - `next_path TEXT NOT NULL DEFAULT '/'`
   - `expires_at TIMESTAMPTZ NOT NULL` (30s TTL)
   - `consumed_at TIMESTAMPTZ NULL`
   - `created_at TIMESTAMPTZ DEFAULT now()`
   - Index on `(expires_at)` for periodic cleanup.

3. **`locations`** (Normalized Kathmandu Valley & Nepal Geographic Directory)
   - `id SERIAL PK`
   - `slug TEXT UNIQUE NOT NULL` (e.g., `kalanki-kathmandu`, `baneshwor-kathmandu`, `lalitpur-jhamsikhel`)
   - `name_en TEXT NOT NULL` (e.g., `Kalanki, Kathmandu`)
   - `name_ne TEXT NOT NULL` (e.g., `कलंकी, काठमाडौं`)
   - `district_en TEXT NOT NULL` (`Kathmandu`, `Lalitpur`, `Bhaktapur`, `Kaski`, etc.)
   - `district_ne TEXT NOT NULL`
   - `province_en TEXT NOT NULL`
   - `province_ne TEXT NOT NULL`
   - `latitude DOUBLE PRECISION NULL`
   - `longitude DOUBLE PRECISION NULL`
   - `is_kathmandu_valley BOOLEAN DEFAULT false`
   - `is_popular BOOLEAN DEFAULT false`
   - `sort_order INT DEFAULT 100`

4. **`payments`** (Unified Multi-Vertical Payment Ledger)
   - `id UUID PK DEFAULT gen_random_uuid()`
   - `idempotency_key TEXT UNIQUE NOT NULL`
   - `user_id UUID NULL REFERENCES auth.users(id)`
   - `vertical TEXT NOT NULL` (`REAL_ESTATE | JOBSEWA | MAINTENANCE`)
   - `purpose TEXT NOT NULL` (`ROOM_SHOWING_FEE | JOB_TRAINING_FEE | JOB_DIRECT_UNLOCK | MAINTENANCE_INSPECTION_FEE | MAINTENANCE_FINAL_PAYMENT`)
   - `reference_type TEXT NOT NULL` (`property_request | agency_candidate_track | job_vacancy_unlock | service_booking`)
   - `reference_id TEXT NOT NULL` (stores UUID or INT ID as text)
   - `provider TEXT NOT NULL` (`ESEWA | KHALTI | MANUAL_QR_ESEWA | MANUAL_QR_BANK | CASH_AT_OFFICE`)
   - `amount_npr INT NOT NULL` (whole NPR, e.g. `500`, `1000`)
   - `currency TEXT NOT NULL DEFAULT 'NPR'`
   - `status TEXT NOT NULL DEFAULT 'INITIATED'` (`INITIATED | PENDING_VERIFICATION | COMPLETED | FAILED | CANCELLED | REFUNDED`)
   - `provider_txn_uuid TEXT UNIQUE NULL` (our generated `OH-...` / `JS-...` / `HM-...` UUID sent to eSewa/Khalti)
   - `provider_ref_id TEXT NULL` (eSewa `transaction_code` / Khalti `pidx` / `transaction_id` / manual ref)
   - `receipt_url TEXT NULL` (Supabase Storage URL for manual QR screenshots)
   - `sender_identifier TEXT NULL` (sender eSewa ID / bank account name for manual QR)
   - `gateway_payload JSONB NULL` (sanitized raw verification response for audit)
   - `verified_by_user_id UUID NULL REFERENCES auth.users(id)` (for manual Admin approvals)
   - `admin_note TEXT NULL`
   - `verified_at TIMESTAMPTZ NULL`
   - `created_at TIMESTAMPTZ DEFAULT now()`
   - `updated_at TIMESTAMPTZ DEFAULT now()`
   - Indexes on `(user_id, created_at DESC)`, `(vertical, status)`, `(reference_type, reference_id)`.

5. **`device_push_tokens`** (Unified Expo Push + Web Push Registry)
   - `id UUID PK DEFAULT gen_random_uuid()`
   - `user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE`
   - `app_id TEXT NOT NULL` (`onlinehome_mobile | jobsewa_mobile | web`)
   - `platform TEXT NOT NULL` (`android | ios | web`)
   - `token TEXT UNIQUE NOT NULL` (Expo Push Token `ExponentPushToken[...]` or Web Push endpoint)
   - `locale TEXT NOT NULL DEFAULT 'en'`
   - `is_active BOOLEAN NOT NULL DEFAULT true`
   - `last_seen_at TIMESTAMPTZ DEFAULT now()`
   - `created_at TIMESTAMPTZ DEFAULT now()`

6. **`audit_logs`** (Security & Admin Operations Trail)
   - `id BIGSERIAL PK`
   - `actor_user_id UUID NULL REFERENCES auth.users(id)`
   - `action TEXT NOT NULL` (e.g., `PAYMENT_APPROVED`, `PROVIDER_ASSIGNED`, `CAPABILITY_GRANTED`, `GHARBETI_CONTACT_VIEWED`)
   - `entity_type TEXT NOT NULL`
   - `entity_id TEXT NOT NULL`
   - `metadata JSONB NULL`
   - `created_at TIMESTAMPTZ DEFAULT now()`

### 3.3 New Vertical C: Home Maintenance Entities (4 Tables in `public`)

1. **`service_categories`**
   - `id SERIAL PK`
   - `slug TEXT UNIQUE NOT NULL` (`plumbing`, `electrical`, `painting`, `ac-appliance`, `carpentry`, `cleaning`, `water-tank-solar`, `general-handyman`)
   - `name_en TEXT NOT NULL` · `name_ne TEXT NOT NULL`
   - `description_en TEXT NULL` · `description_ne TEXT NULL`
   - `icon_name TEXT NOT NULL` (Lucide icon key shared by Web & Mobile)
   - `inspection_fee_npr INT NOT NULL DEFAULT 500`
   - `estimated_min_npr INT NULL` · `estimated_max_npr INT NULL`
   - `is_active BOOLEAN NOT NULL DEFAULT true`
   - `sort_order INT NOT NULL DEFAULT 100`
   - `created_at TIMESTAMPTZ DEFAULT now()`

2. **`service_providers`** (Vetted Technicians — Managed by Admin, `user_id` Ready for Future Self-Service)
   - `id UUID PK DEFAULT gen_random_uuid()`
   - `user_id UUID UNIQUE NULL REFERENCES auth.users(id) ON DELETE SET NULL`
   - `full_name TEXT NOT NULL`
   - `phone TEXT NOT NULL` (contact privacy: shown only to Admin & Customer once booking is `ASSIGNED`)
   - `email TEXT NULL`
   - `avatar_url TEXT NULL`
   - `base_location_id INT NULL REFERENCES locations(id)`
   - `bio_en TEXT NULL` · `bio_ne TEXT NULL`
   - `experience_years INT DEFAULT 0`
   - `is_verified BOOLEAN NOT NULL DEFAULT true`
   - `is_active BOOLEAN NOT NULL DEFAULT true`
   - `avg_rating DECIMAL(3,2) DEFAULT 0`
   - `completed_jobs_count INT DEFAULT 0`
   - `created_at TIMESTAMPTZ DEFAULT now()`
   - `updated_at TIMESTAMPTZ DEFAULT now()`

   Join table **`service_provider_categories`**: `(provider_id UUID, category_id INT)` composite PK.

3. **`service_bookings`**
   - `id UUID PK DEFAULT gen_random_uuid()`
   - `booking_code TEXT UNIQUE NOT NULL` (human-friendly, e.g. `OHM-2026-0042`)
   - `customer_user_id UUID NOT NULL REFERENCES auth.users(id)`
   - `category_id INT NOT NULL REFERENCES service_categories(id)`
   - `location_id INT NULL REFERENCES locations(id)`
   - `address_en TEXT NOT NULL`
   - `address_ne TEXT NULL`
   - `landmark TEXT NULL`
   - `latitude DOUBLE PRECISION NULL`
   - `longitude DOUBLE PRECISION NULL`
   - `contact_name TEXT NOT NULL`
   - `contact_phone TEXT NOT NULL`
   - `issue_title_en TEXT NOT NULL`
   - `issue_title_ne TEXT NULL`
   - `issue_description_en TEXT NOT NULL`
   - `issue_description_ne TEXT NULL`
   - `issue_photos JSONB NOT NULL DEFAULT '[]'` (array of Supabase Storage URLs, max 5)
   - `preferred_date DATE NOT NULL`
   - `preferred_slot TEXT NOT NULL` (`MORNING_8_11 | MIDDAY_11_14 | AFTERNOON_14_17 | EVENING_17_20`)
   - `status TEXT NOT NULL DEFAULT 'REQUESTED'` (`REQUESTED | CONFIRMED | ASSIGNED | IN_PROGRESS | COMPLETED | CANCELLED`)
   - `assigned_provider_id UUID NULL REFERENCES service_providers(id)`
   - `assigned_by_admin_id UUID NULL REFERENCES auth.users(id)`
   - `assigned_at TIMESTAMPTZ NULL`
   - `inspection_fee_npr INT NOT NULL DEFAULT 500`
   - `payment_preference TEXT NOT NULL DEFAULT 'PAY_NOW'` (`PAY_NOW | PAY_ON_VISIT`)
   - `inspection_fee_paid BOOLEAN NOT NULL DEFAULT false`
   - `final_quote_npr INT NULL`
   - `final_paid BOOLEAN NOT NULL DEFAULT false`
   - `admin_notes TEXT NULL`
   - `cancellation_reason TEXT NULL`
   - `completed_at TIMESTAMPTZ NULL`
   - `created_at TIMESTAMPTZ DEFAULT now()`
   - `updated_at TIMESTAMPTZ DEFAULT now()`
   - Indexes on `(customer_user_id, created_at DESC)`, `(status, preferred_date)`, `(assigned_provider_id, status)`.

4. **`service_reviews`**
   - `id UUID PK DEFAULT gen_random_uuid()`
   - `booking_id UUID UNIQUE NOT NULL REFERENCES service_bookings(id) ON DELETE CASCADE`
   - `customer_user_id UUID NOT NULL REFERENCES auth.users(id)`
   - `provider_id UUID NOT NULL REFERENCES service_providers(id)`
   - `rating SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5)`
   - `comment_en TEXT NULL`
   - `comment_ne TEXT NULL`
   - `created_at TIMESTAMPTZ DEFAULT now()`

### 3.4 Additive Bilingual & Location Columns on Existing Tables (Zero-Breaking)

| Existing Table | Additive Nullable Columns | Notes |
|---|---|---|
| `public.listing` | `post_title_ne TEXT`, `description_ne TEXT`, `address_ne TEXT`, `location_id INT REFERENCES locations(id)` | Existing `post_title`, `description`, `address` remain canonical EN/primary fallback. |
| `public.pending_listings` | `post_title_ne TEXT`, `description_ne TEXT`, `address_ne TEXT`, `location_id INT REFERENCES locations(id)` | Copied to `listing` upon Admin approval. |
| `public.water_types` | `name_ne TEXT` | Seeded with Nepali translations (`२४ घण्टा धाराको पानी`, etc.). |
| `public.jobs` | `title_ne TEXT`, `description_ne TEXT`, `location_ne TEXT`, `location_id INT REFERENCES locations(id)` | Existing `title`, `description`, `location` remain canonical EN/primary fallback. |
| `public.roomsewa_vacancies` | `title_ne TEXT`, `description_ne TEXT` | Preserved locally across receive-only `GET` syncs. |

---

## 4. Shared API Layer (`/api/v1/*` via Hono inside `apps/web`)

### 4.1 Architecture & Middleware Stack

Mounted at `apps/web/app/api/v1/[[...route]]/route.ts` exporting `GET`, `POST`, `PUT`, `PATCH`, `DELETE`, `OPTIONS` via `hono/vercel`:

1. **`requestId` & structured logging**
2. **`cors`**: Allows `onlinehome.com.np`, `jobsewa.org`, local dev origins, and native mobile requests (`Authorization`, `Accept-Language`, `X-Client-App`).
3. **`localeMiddleware`**: Resolves `en` | `ne` from `?lang=` query param → `Accept-Language` header → `en` default.
4. **`authMiddleware` (Dual-Transport, Single Logic)**:
   - If `Authorization: Bearer <jwt>` is present (Expo Mobile apps): validates token with Supabase (`supabase.auth.getUser(jwt)`).
   - Otherwise (Next.js Web client): validates `@supabase/ssr` HTTP-only cookies via `supabaseServer.auth.getUser()`.
   - Resolves unified `AuthContext` (`authUserId`, `profileId`, `jobUserId`, `email`, `capabilities: Set<Capability>`).
5. **`requireCapability(...caps)`**: Declarative RBAC middleware returning clean `401` / `403` JSON envelopes.
6. **`zodValidator`**: Uses schemas directly from `@onlinehome/schemas`.

### 4.2 Standard JSON Envelopes

```ts
// Success (single or paginated)
{
  "ok": true,
  "data": T,
  "meta": { "locale": "en" | "ne", "page": 1, "limit": 20, "total": 142, "hasMore": true } // optional
}

// Error
{
  "ok": false,
  "error": {
    "code": "UNAUTHORIZED" | "FORBIDDEN" | "VALIDATION_ERROR" | "NOT_FOUND" | "PAYMENT_VERIFICATION_FAILED" | "INTERNAL_ERROR",
    "message": "Localized user-friendly message",
    "details": {} // Zod field errors when applicable
  }
}
```

### 4.3 `/api/v1/*` Endpoint Catalog

| Group | Endpoints | Auth / Capability |
|---|---|---|
| **Health & Meta** | `GET /api/v1/health`, `GET /api/v1/locations`, `GET /api/v1/settings/public` | Public |
| **Auth & SSO** | `GET /api/v1/auth/me`, `PATCH /api/v1/auth/me`, `POST /api/v1/auth/capabilities/enable` (`gharbeti`/`employer`), `POST /api/v1/auth/handoff/create`, `GET /api/v1/auth/handoff/exchange`, `POST /api/v1/devices/push-token`, `DELETE /api/v1/devices/push-token` | Authenticated (`exchange` is token-gated) |
| **Real Estate** | `GET /api/v1/properties` (search, action, type, price, bbox/location, lang), `GET /api/v1/properties/:id` (strictly masks `gharbeti_number`/`real_address_` unless `admin`/`field_agent`), `POST /api/v1/properties` (creates `pending_listings`), `GET /api/v1/properties/mine`, `POST /api/v1/property-requests`, `GET /api/v1/property-requests/mine` | Public read / Auth write |
| **Jobs (JobSewa)** | `GET /api/v1/jobs`, `GET /api/v1/jobs/options`, `GET /api/v1/jobs/:id`, `POST /api/v1/jobs` (`employer`/`admin`), `PATCH /api/v1/jobs/:id`, `POST /api/v1/jobs/:id/apply`, `GET /api/v1/jobs/applications/mine`, `GET /api/v1/jobs/saved`, `POST /api/v1/jobs/:id/save`, `GET /api/v1/employer/jobs`, `GET /api/v1/employer/applications` (masks contacts unless unlocked), `POST /api/v1/roomsewa/sync` (`admin` — **GET-only upstream**) | Public read / Capability-gated write |
| **Home Maintenance** | `GET /api/v1/maintenance/categories`, `POST /api/v1/maintenance/bookings`, `GET /api/v1/maintenance/bookings/mine`, `GET /api/v1/maintenance/bookings/:id`, `PATCH /api/v1/maintenance/bookings/:id/cancel`, `POST /api/v1/maintenance/bookings/:id/review` | Public categories / Auth customer |
| **Payments** | `POST /api/v1/payments/initiate` (eSewa v2 / Khalti KPG-2 / Manual QR), `GET /api/v1/payments/esewa/callback`, `GET /api/v1/payments/khalti/callback`, `POST /api/v1/payments/:id/manual-proof`, `GET /api/v1/payments/mine`, `GET /api/v1/payments/:id/status` | Auth (callbacks verify server-to-server) |
| **Uploads** | `POST /api/v1/uploads/signed-url` (scoped Supabase Storage upload URLs for property photos, CVs, maintenance photos, payment screenshots) | Authenticated |
| **Admin / Agent Ops** | `GET /api/v1/admin/payments`, `POST /api/v1/admin/payments/:id/approve`, `POST /api/v1/admin/payments/:id/reject`, `GET /api/v1/admin/maintenance/bookings`, `PATCH /api/v1/admin/maintenance/bookings/:id/assign`, `PATCH /api/v1/admin/maintenance/bookings/:id/status`, `GET/POST/PATCH /api/v1/admin/maintenance/providers`, `POST /api/v1/admin/capabilities` | `admin` / `field_agent` |

### 4.4 Shared Client (`packages/api-client`)
- Exports a platform-agnostic `createApiClient({ baseUrl, getAccessToken, getLocale })` plus TanStack Query v5 hooks (`useProperties`, `useJobs`, `useMaintenanceCategories`, `useCreateBooking`, `useInitiatePayment`, `useMe`).
- Web SSR Server Components call `packages/core` services **directly** (no self-HTTP loopback latency), while Web Client Components and both Expo apps call `/api/v1/*` through `@onlinehome/api-client`.

---

## 5. Unified Nepal Payment Engine (eSewa + Khalti + Manual QR)

### 5.1 Supported Fee Purposes & Legacy Sync Effects

When a `payments` row transitions to `COMPLETED` (inside a Prisma `$transaction`):

| Purpose | Default Fee | Side-Effect Executed Atomically |
|---|---|---|
| `ROOM_SHOWING_FEE` | NPR 500 | Updates `property_requests.hasPaid = "yes"` & notifies Admin/Field Partners. |
| `JOB_TRAINING_FEE` | NPR 500 | Updates `agency_candidate_tracks.training_fee_paid = true`, `training_fee_amount = 500`, `stage = "TRAINING_PAID"`. |
| `JOB_DIRECT_UNLOCK` | NPR 1,000 | Upserts `job_vacancy_unlocks` with `service_mode = "DIRECT_UNLOCK"`, `is_unlocked = true`, `status = "APPROVED"`. |
| `MAINTENANCE_INSPECTION_FEE` | NPR 500 | Sets `service_bookings.inspection_fee_paid = true`, advances `REQUESTED` → `CONFIRMED`, alerts Admin dispatch. |
| `MAINTENANCE_FINAL_PAYMENT` | Final Quote | Sets `service_bookings.final_paid = true`. |

### 5.2 Gateway Verification & Security Hardening
- **eSewa ePay v2**:
  1. `POST /api/v1/payments/initiate` creates a `payments` row (`INITIATED`), computes HMAC-SHA256 signature with server-only `ESEWA_SECRET_KEY`, and returns `{ checkoutType: "FORM_POST", formUrl, fields }` (plus an HTML auto-submit bridge URL `/api/v1/payments/esewa/checkout/:paymentId` for Expo WebView).
  2. Callback `/api/v1/payments/esewa/callback` **mandates** HMAC signature verification (never optional!) **AND** calls eSewa's server-to-server Status Check API (`/api/epay/transaction/status/`) to verify `status === "COMPLETE"` and `total_amount === payment.amount_npr` before marking `COMPLETED`.
- **Khalti KPG-2**:
  1. `POST /api/v1/payments/initiate` calls Khalti's `POST /api/v2/epayment/initiate/` with `amount: amount_npr * 100` (paisa), `purchase_order_id: payment.provider_txn_uuid`, `return_url: .../api/v1/payments/khalti/callback`, persists `pidx` in `provider_ref_id`, and returns `{ checkoutType: "REDIRECT_URL", paymentUrl }`.
  2. Callback `/api/v1/payments/khalti/callback` calls Khalti's server-to-server `POST /api/v2/epayment/lookup/` with `pidx`, verifies `status === "Completed"` and `total_amount === amount_npr * 100`, then atomically commits `COMPLETED`.
- **Manual QR / Cash Fallback**:
  - Returns official eSewa / Kumari Bank QR metadata from `agency_settings`, allows uploading a receipt screenshot via `POST /api/v1/payments/:id/manual-proof` (`status = PENDING_VERIFICATION`), and Admin verifies with 1 click in `/admin`.
- **Expo Mobile WebView Flow & Store Compliance**:
  - `@onlinehome/mobile-features/payments` renders a shared `<NepalPaymentModal>` WebView pointing at the checkout URL and intercepts the terminal redirect URL (`.../payments/result?status=success|failed&paymentId=...`) to close the modal and invalidate React Query caches.
  - **App Store / Play Store Policy**: All paid services represent real-world physical services delivered in Kathmandu (in-person room visits, Kalanki office training, physical home repairs, B2B staffing unlock) — exempt from 30% digital IAP mandates under Apple Guideline 3.1.3(e) and Google Play Physical Goods/Services policy.

---

## 6. Full Bilingual SEO & Localization (`en` & `ne`)

- **Shared Translation Package (`packages/i18n`)**:
  - JSON namespaces: `common.json`, `auth.json`, `properties.json`, `jobs.json`, `maintenance.json`, `payments.json`, `errors.json` under `locales/en/` and `locales/ne/`.
  - Shared helper `pickLocalized(record, baseField, locale)` returns `record[${baseField}_ne] || record[${baseField}_en] || record[baseField] || ""` so partially translated listings or jobs never show empty strings.
  - Shared Nepali number/currency formatter (`NPR 15,000` / `रु. १५,०००` toggleable, or standard Latin numerals `रु. 15,000` which Kathmandu users prefer for prices/phones).
- **Web (`next-intl`)**:
  - Root layout under `app/[locale]/layout.tsx` sets `<html lang={locale}>`, loads `Noto Sans Devanagari` alongside existing display fonts when `locale === "ne"`.
  - Every public route emits `alternates.languages` (`en`, `ne`, `x-default`) and domain-aware canonical URLs in `generateMetadata()` and `sitemap.ts`.
- **Mobile (`i18next` + `react-i18next`)**:
  - Consumes the exact same JSON files from `@onlinehome/i18n`, detects device locale via `expo-localization`, persists user toggle in `AsyncStorage`, and sends `Accept-Language: en|ne` on all API calls + stores preferred `locale` on `device_push_tokens` for localized push notifications.

---

## 7. Expo Mobile Architecture (`apps/mobile-onlinehome` & `apps/mobile-jobsewa`)

### 7.1 Tech Stack (Identical Across Both Apps)
- **Expo Managed Workflow** (SDK 53/54, React 19, TypeScript strict)
- **Navigation**: `expo-router` (file-based tabs + modal stacks + deep links)
- **Styling**: `nativewind` v4 (Tailwind utility parity with Web)
- **Data / State**: `@tanstack/react-query` v5 via `@onlinehome/api-client`
- **Auth**: `@supabase/supabase-js` + `expo-secure-store` + `expo-web-browser` (Email + Google + Facebook)
- **Maps & Media**: `react-native-maps` (or Leaflet/MapLibre fallback), `expo-image`, `expo-image-picker`, `expo-document-picker` (CV PDF upload)
- **Notifications**: `expo-notifications` registering into `device_push_tokens`

### 7.2 Code Reuse Strategy Between Mobile App 1 & Mobile App 2

| Module | Package Location | Used By `mobile-onlinehome` | Used By `mobile-jobsewa` |
|---|---|---|---|
| Design System & Primitives | `packages/mobile-ui` | Yes (Blue/Emerald OnlineHome theme) | Yes (JobSewa brand theme tokens) |
| Login / Register / OAuth (Email, Google, Facebook) | `packages/mobile-features/auth` | Yes | Yes |
| Job Browse, Search, Detail, 1-Click Apply, Saved Jobs, Employer Post/Applicants | `packages/mobile-features/jobs` | Yes (Jobs Tab) | Yes (Primary Tabs) |
| eSewa / Khalti WebView + Manual QR Upload | `packages/mobile-features/payments` | Yes | Yes |
| Account, Capabilities Switcher, EN/NE Switcher | `packages/mobile-features/account` | Yes | Yes |
| Property Map, Browse, Detail, Add Listing, Room Request | `apps/mobile-onlinehome` | Yes | No |
| Home Maintenance Categories, Booking Wizard, Live Tracker, Review | `apps/mobile-onlinehome` | Yes | No |

### 7.3 Scope Guardrail for the 12-Week Solo Deadline
- **In Scope for Mobile App 1 (`apps/mobile-onlinehome`)**: All Customer, Tenant/Buyer, Gharbeti, Job Seeker, and Employer flows across Properties, Home Maintenance, and Jobs + EN/NE + Payments + Push Notifications.
- **Web-Only During Weeks 1–12**: Admin Control Center (`/admin`), Kalanki Agent Training Desk (`/agent`), Home Maintenance Technician Dispatch Board, and RoomSewa Sync console (already responsive mobile-web in `apps/web`).
- **Mobile App 2 (`apps/mobile-jobsewa`)**: Scaffolded in Phase 5 as a working Expo Router thin shell reusing `packages/mobile-features/{auth,jobs,payments,account}` — builds cleanly in EAS preview and is ready for standalone store submission post-Week-12 with minimal polish.

---

## 8. Phased 12-Week Solo Roadmap (6 Testable Milestones)

| Phase | Weeks | Focus | Key Deliverables | Exit / Verification Milestone |
|---|---|---|---|---|
| **Phase 1** | **Weeks 1–2** | **Monorepo, Additive DB, Unified Auth & API Core** | Turborepo + `pnpm` migration preserving Git history; `packages/{db,schemas,core,api-client,i18n}`; additive SQL/Prisma migration (6 shared + 4 maintenance tables + `_ne` columns); retire legacy JobSewa & agent cookies; Hono `/api/v1/*` with Dual-Transport Auth + RBAC + Health/Locations/Me/SSO Handoff endpoints; Vercel `apps/web` green build. | `pnpm turbo typecheck lint build` passes; existing `onlinehome.com.np` & `/jobs` smoke-pass; `/api/v1/auth/me` works with BOTH Web cookies AND Supabase Bearer JWT; legacy `"Password@123"` / raw JSON cookie removed. |
| **Phase 2** | **Weeks 3–4** | **Bilingual SEO, Unified Payments & Real Estate/Jobs v1 APIs** | `next-intl` `/en/*` & `/ne/*` routing in `proxy.ts` + `hreflang` + legacy 308 redirects; full `/api/v1/properties/*` & `/api/v1/jobs/*` endpoints (with privacy gates & GET-only RoomSewa sync); Unified Payment Orchestrator (eSewa ePay v2 + Khalti KPG-2 sandbox/live verification + Manual QR); bilingual EN/NE dictionaries for core UI. | Automated eSewa & Khalti sandbox payment completes end-to-end into `payments` ledger and triggers legacy sync flags; `/en/rent` & `/ne/rent` & `jobsewa.localhost/ne/browse` render with valid `hreflang`; privacy tests prove unauthenticated/employer calls never leak protected phone numbers. |
| **Phase 3** | **Weeks 5–6** | **Home Maintenance Vertical (Web + API) & Cross-Domain SSO** | Customer booking wizard (`/services`, category picker, Kathmandu location, photo upload, NPR 500 Pay-Now/Pay-on-Visit), live booking status tracker, post-job review; Admin Maintenance Dispatch Desk (manage categories/technicians, assign provider, update status, verify payments); Cross-domain One-Time Token Handoff SSO live-tested between `onlinehome.com.np` & `jobsewa.org` (via local `jobsewa.localhost` + staging). | Full maintenance lifecycle passes end-to-end (`REQUESTED` → `CONFIRMED` via payment → `ASSIGNED` → `IN_PROGRESS` → `COMPLETED` → 5-star review); cross-domain handoff signs a user from `localhost:3000` into `jobsewa.localhost:3000` with single-use token rejection on replay. |
| **Phase 4** | **Weeks 7–8** | **Expo Monorepo Foundation & Mobile App 1 (Auth + Properties)** | Initialize `apps/mobile-onlinehome` (Expo Managed + Expo Router + NativeWind), `packages/mobile-ui`, and `packages/mobile-features/{auth,account}`; Email + Google + Facebook PKCE OAuth with `expo-secure-store`; EN/NE toggle; Properties tab (filters, Kathmandu map view, listing detail, free Gharbeti listing submit, Room Request form). | Android & iOS dev builds boot via EAS/Expo Go; Google/Facebook/Email login issues valid Bearer JWT; switching EN ↔ NE updates live screens & API payloads; submitting a property request creates a row in Supabase. |
| **Phase 5** | **Weeks 9–10** | **Mobile App 1 (Maintenance + Jobs + Payments + Push) & Mobile App 2 Shell** | Build `packages/mobile-features/{jobs,payments}` (Job browse/apply/CV upload, Employer post/unlock, `<NepalPaymentModal>` eSewa/Khalti WebView + QR upload); build Home Maintenance tabs in `mobile-onlinehome`; wire Expo Push Notifications (`device_push_tokens`); scaffold `apps/mobile-jobsewa` thin shell mounting the shared job & auth feature packages. | End-to-end payment works inside Expo WebView for Room Request, Maintenance Booking, and Employer Unlock; push notification delivers on status change; `apps/mobile-jobsewa` compiles & logs into the same Supabase account showing synced applied/saved jobs. |
| **Phase 6** | **Weeks 11–12** | **Hardening, Bilingual QA, Production Cutover & Store Launch** | Full security audit (RLS + RBAC + payment replay tests), performance optimization (bundle size, image CDN, DB indexes), Nepali translation polish across Web & Mobile, production Vercel deployment (`onlinehome.com.np` + `jobsewa.org` DNS ready), **Google Play Store production submission** (`apps/mobile-onlinehome`), and **iOS TestFlight / App Store Connect build**. | Zero P0/P1 bugs; all 5 revenue loops verified in production; `onlinehome.com.np` live with `/en` & `/ne`; Android `.aab` live/approved on Google Play Console; iOS `.ipa` uploaded to TestFlight via EAS Submit. |
