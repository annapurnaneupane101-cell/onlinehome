/**
 * Auth UI feature flags.
 * Keep Facebook Login cleanly hidden while Meta Business Verification is pending;
 * flip `NEXT_PUBLIC_ENABLE_FACEBOOK_AUTH=true` in `.env` / Vercel to restore anytime.
 */
export const ENABLE_FACEBOOK_AUTH =
  process.env.NEXT_PUBLIC_ENABLE_FACEBOOK_AUTH === "true";
