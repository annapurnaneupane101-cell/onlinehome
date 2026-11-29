# Unified Supabase Database Schema (`edprxvdtxhpeoxztcmon`)

> **Canonical Prisma Schema**: [packages/db/prisma/schema.prisma](file:///home/aayan-neupane/Desktop/onlinehome.com.np%20Full%20Projects/packages/db/prisma/schema.prisma) (`schemas = ["auth", "public"]`)
> **Additive Foundation Migration**: [001_onlinehome_total_foundation.sql](file:///home/aayan-neupane/Desktop/onlinehome.com.np%20Full%20Projects/packages/db/prisma/migrations/001_onlinehome_total_foundation.sql)
> **Idempotent Seed**: [seed.mjs](file:///home/aayan-neupane/Desktop/onlinehome.com.np%20Full%20Projects/packages/db/prisma/seed.mjs)

---

## 1. Zero-Downtime Evolution Summary

All **32 existing live tables** (15 Real Estate + 17 JobSewa) coexist untouched alongside **6 new Shared Platform tables** and **5 new Home Maintenance tables** (**43 `public` tables total**), plus additive nullable `_ne` bilingual columns and `location_id` foreign keys on existing vertical tables.

---

## 2. Shared Platform Entities (6 New Tables in `public`)

| Table (`public.*`) | Prisma Model | Primary Key | Purpose |
|---|---|---|---|
| `user_capabilities` | `UserCapability` | `UUID` | Multi-capability RBAC (`customer`, `job_seeker`, `gharbeti`, `employer`, `technician`, `field_agent`, `support_admin`, `admin`) |
| `auth_handoff_tokens` | `AuthHandoffToken` | `UUID` | Single-use 30-second SHA-256-hashed tokens for `onlinehome.com.np` ↔ `jobsewa.org` SSO |
| `locations` | `Location` | `SERIAL` | Bilingual (`name_en`, `name_ne`) Kathmandu Valley & Nepal geographic directory with lat/lng |
| `payments` | `Payment` | `UUID` | Unified multi-vertical payment ledger (eSewa ePay v2, Khalti KPG-2, Manual QR, Cash) with atomic vertical sync |
| `device_push_tokens` | `DevicePushToken` | `UUID` | Expo Push & Web Push device registry with per-device `locale` (`en` / `ne`) and `app_id` |
| `audit_logs` | `AuditLog` | `BIGSERIAL` | Immutable audit trail for payment approvals, capability changes, and technician dispatches |

---

## 3. Vertical A: Real Estate (15 Existing Tables + Bilingual Columns)

`profiles` (+ `preferred_locale`), `listing` (+ `post_title_ne`, `description_ne`, `address_ne`, `location_id`), `listingImages`, `listingVideos`, `water_types` (+ `name_ne`), `listing_water_types`, `pending_listings` (+ `post_title_ne`, `description_ne`, `address_ne`, `location_id`), `pendinglistingimages`, `property_requests`, `requestedproperties`, `sent_notifications`, `verification_codes`, `chatwoot_contacts`, `subscribers`, `testByAshok`.

---

## 4. Vertical B: JobSewa (17 Existing Tables + Bilingual Columns)

`users` (`auth_user_id` bridged to `auth.users.id`), `employers`, `applicants`, `jobs` (+ `title_ne`, `description_ne`, `location_ne`, `location_id`), `job_applications`, `saved_jobs`, `agency_settings`, `job_vacancy_unlocks`, `agency_candidate_tracks`, `whatsapp_leads`, `support_chat_sessions`, `support_chat_messages`, `support_admins`, `push_subscriptions`, `roomsewa_options`, `roomsewa_vacancies` (+ `title_ne`, `description_ne`), `roomsewa_applications`.

---

## 5. Vertical C: Home Maintenance (5 New Tables in `public`)

| Table (`public.*`) | Prisma Model | Primary Key | Purpose |
|---|---|---|---|
| `service_categories` | `ServiceCategory` | `SERIAL` | Bilingual EN/NE Kathmandu repair categories & default NPR 500 inspection fee |
| `service_providers` | `ServiceProvider` | `UUID` | Vetted in-house & partner technicians (`user_id` ready for future technician portal) |
| `service_provider_categories` | `ServiceProviderCategory` | `(provider_id, category_id)` | Many-to-many specialties join table |
| `service_bookings` | `ServiceBooking` | `UUID` | Managed Office-Dispatch bookings (`REQUESTED` → `CONFIRMED` → `ASSIGNED` → `IN_PROGRESS` → `COMPLETED`) |
| `service_reviews` | `ServiceReview` | `UUID` | Post-job 1–5 star customer ratings updating `service_providers.avg_rating` |
