"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import type { Provider } from "@supabase/supabase-js";
import { createClient } from "@/lib/jobsewa/supabase";
import { withBasePath } from "@/lib/jobsewa/utils";
import { useJobPath } from "@/components/jobsewa/portal-link";
import { ENABLE_FACEBOOK_AUTH } from "@/lib/auth/flags";

type SocialProvider = Extract<Provider, "google" | "facebook">;

const OAUTH_ERROR_MESSAGES: Record<string, string> = {
  oauth_cancelled: "Sign-in was cancelled.",
  oauth_failed: "We couldn't sign you in with that account. Please try again.",
  oauth_server_error: "Sign-in failed on the server while creating your account. Please try again.",
};

interface SocialAuthButtonsProps {
  /** Role applied only when the social sign-in creates a brand-new Job Sewa account. */
  role?: "applicant" | "employer";
  /** Error code from `?error=` after a failed OAuth redirect. */
  oauthError?: string;
  /** Optional relative path to return to after OAuth finishes. */
  redirectTo?: string | null;
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" className="h-6 w-6 shrink-0">
      <path fill="#FFC107" d="M43.611 20.083H42V20H24v8h11.303c-1.649 4.657-6.08 8-11.303 8-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 12.955 4 4 12.955 4 24s8.955 20 20 20 20-8.955 20-20c0-1.341-.138-2.65-.389-3.917Z" />
      <path fill="#FF3D00" d="m6.306 14.691 6.571 4.819C14.655 15.108 18.961 12 24 12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 16.318 4 9.656 8.337 6.306 14.691Z" />
      <path fill="#4CAF50" d="M24 44c5.166 0 9.86-1.977 13.409-5.192l-6.19-5.238A11.91 11.91 0 0 1 24 36c-5.202 0-9.619-3.317-11.283-7.946l-6.522 5.025C9.505 39.556 16.227 44 24 44Z" />
      <path fill="#1976D2" d="M43.611 20.083H42V20H24v8h11.303a12.04 12.04 0 0 1-4.087 5.571l.003-.002 6.19 5.238C36.971 39.205 44 34 44 24c0-1.341-.138-2.65-.389-3.917Z" />
    </svg>
  );
}

function FacebookIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-6 w-6 shrink-0">
      <path fill="currentColor" d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073Z" />
    </svg>
  );
}

export default function SocialAuthButtons({
  role = "applicant",
  oauthError,
  redirectTo,
}: SocialAuthButtonsProps) {
  const [pending, setPending] = useState<SocialProvider | null>(null);
  const jp = useJobPath();

  useEffect(() => {
    if (oauthError) {
      toast.error(OAUTH_ERROR_MESSAGES[oauthError] ?? "Social sign-in failed. Please try again.");
    }
  }, [oauthError]);

  const signIn = async (provider: SocialProvider) => {
    setPending(provider);
    // Remember the chosen role for callback (used only for brand-new accounts).
    document.cookie = `rs_signup_role=${role}; path=/; max-age=600; samesite=lax`;

    const safeNextPath =
      redirectTo && redirectTo.startsWith("/") && !redirectTo.startsWith("//")
        ? jp(redirectTo)
        : jp("/jobs");

    if (provider === "google") {
      const startUrl = `${withBasePath("/api/auth/google/start")}?portal=jobsewa&role=${encodeURIComponent(role)}&next=${encodeURIComponent(safeNextPath)}`;
      window.location.assign(startUrl);
      return;
    }

    const safeNext =
      redirectTo && redirectTo.startsWith("/") && !redirectTo.startsWith("//")
        ? `?next=${encodeURIComponent(jp(redirectTo))}`
        : "";

    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo: `${window.location.origin}${withBasePath(jp("/jobs/auth/callback"))}${safeNext}` },
    });

    if (error) {
      toast.error(error.message);
      setPending(null);
    }
  };

  const base =
    "flex min-h-[52px] w-full cursor-pointer items-center justify-center gap-3.5 rounded-2xl px-4 py-3 text-base font-extrabold shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-70";

  return (
    <div className="space-y-3">
      <button
        type="button"
        onClick={() => signIn("google")}
        disabled={pending !== null}
        className={`${base} border border-gray-300 bg-white text-gray-800 hover:bg-gray-50 focus-visible:ring-blue-500`}
      >
        {pending === "google" ? <Loader2 className="h-5 w-5 animate-spin text-gray-500" /> : <GoogleIcon />}
        Continue with Google
      </button>

      {ENABLE_FACEBOOK_AUTH && (
        <button
          type="button"
          onClick={() => signIn("facebook")}
          disabled={pending !== null}
          className={`${base} border border-[#1877F2] bg-[#1877F2] text-white hover:bg-[#0f6ae0] focus-visible:ring-[#1877F2]`}
        >
          {pending === "facebook" ? <Loader2 className="h-5 w-5 animate-spin" /> : <FacebookIcon />}
          Continue with Facebook
        </button>
      )}
    </div>
  );
}
