# OnlineHome Total — Quickstart (2-Computer Workflow & Play Store)

## 1. Single Root `.env` (Zero Duplicate `.env` Files!)
There is **only ONE `.env` file** in the entire repository: `./.env` at the monorepo root.
- **Next.js (`apps/web`)** reads `./.env` automatically via `apps/web/next.config.mjs`.
- **Prisma (`packages/db`)** reads `./.env` automatically via `packages/db/scripts/run-with-root-env.mjs`.
- **Both Expo Mobile Apps** (`apps/mobile-onlinehome` & `apps/mobile-jobsewa`) read **only safe public keys** (`SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `EXPO_PUBLIC_*`) from `./.env` in local dev — server secrets (`DATABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, etc.) are never bundled into mobile apps.

---

## 2. Sync `.env` Across Two Computers via GitHub (Encrypted `.env.enc`)

Plaintext `.env` stays gitignored (so GitHub Push Protection never blocks your pushes or revokes Google/Supabase keys). Instead, commit the AES-256-GCM encrypted `.env.enc`:

### On Computer #1 (whenever you update `.env`):
```bash
pnpm env:lock
git add .env.enc
git commit -m "Update encrypted env vault"
git push
```

### On Computer #2 (fresh clone or pull):
```bash
git pull
pnpm install
pnpm env:unlock
```
Enter your vault passphrase once and your single root `.env` is ready immediately!

---

## 3. Daily Commands (Run From Monorepo Root — Never `npx expo start` at Root!)

```bash
# Start OnlineHome + JobSewa Web App (http://localhost:3000)
pnpm web

# Start OnlineHome Full Mobile App (Expo SDK 58 — scan QR with Expo Go)
pnpm mobile

# Start Standalone JobSewa Mobile App (Expo SDK 58)
pnpm mobile:jobs
```

> **Tip for testing Mobile against your local Web server**: Add one line in root `.env` while developing locally:
> `EXPO_PUBLIC_API_BASE_URL=http://192.168.1.178:3000` (replace with your PC's Wi-Fi IP).

---

## 4. Deploying Separate Mobile Apps to Google Play Store

Each mobile app has its own `eas.json`, Android `package`, iOS `bundleIdentifier`, and Play Store signing profile:

- **OnlineHome App (`np.com.onlinehome.app`)**:
  ```bash
  cd apps/mobile-onlinehome
  npx eas build --platform android --profile production
  ```
- **JobSewa App (`org.jobsewa.app`)**:
  ```bash
  cd apps/mobile-jobsewa
  npx eas build --platform android --profile production
  ```
In Expo Dashboard (per project), set only `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` (already public). No root `.env` is ever uploaded to Google Play!
