"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Phone, User, Briefcase, ArrowRight, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { WhatsAppIcon } from "@/components/jobsewa/icons/whatsapp";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/jobsewa/ui/dialog";
import { Input } from "@/components/jobsewa/ui/input";
import { Button } from "@/components/jobsewa/ui/button";
import { saveWhatsAppLeadAction } from "@/actions/jobs";
import { createClient } from "@/lib/jobsewa/supabase";
import { withBasePath } from "@/lib/jobsewa/utils";
import { useJobPath } from "@/components/jobsewa/portal-link";
import { ENABLE_FACEBOOK_AUTH } from "@/lib/auth/flags";

const STORAGE_KEY = "jobsewa_wa_caller_v1";

interface CallerProfile {
  name: string;
  phoneNumber: string;
}

interface PendingWhatsAppTarget {
  href: string;
  jobId: number | null;
  jobTitle: string | null;
  companyName: string | null;
  source: string;
  message: string | null;
}

interface WhatsAppLeadCaptureProps {
  initialUser?: {
    id: number;
    name: string;
    phoneNumber?: string | null;
  } | null;
}

function buildEnrichedWhatsAppUrl(
  rawHref: string,
  callerName: string,
  callerPhone: string
): { finalHref: string; messageText: string } {
  try {
    const url = new URL(rawHref);
    const existingText =
      url.searchParams.get("text") || "Hello Job Sewa, I have a query";
    const callerTag = `Name: ${callerName} | Phone: ${callerPhone}`;
    const enrichedText = existingText.includes(callerPhone)
      ? existingText
      : `${existingText}\n(${callerTag})`;
    url.searchParams.set("text", enrichedText);
    return { finalHref: url.toString(), messageText: enrichedText };
  } catch {
    return {
      finalHref: rawHref,
      messageText: `Caller: ${callerName} (${callerPhone})`,
    };
  }
}

export function WhatsAppLeadCapture({ initialUser }: WhatsAppLeadCaptureProps) {
  const router = useRouter();
  const jp = useJobPath();
  const [open, setOpen] = useState(false);
  const [pendingTarget, setPendingTarget] =
    useState<PendingWhatsAppTarget | null>(null);
  const [name, setName] = useState(initialUser?.name || "");
  const [phoneNumber, setPhoneNumber] = useState(
    initialUser?.phoneNumber || ""
  );
  const [customMessage, setCustomMessage] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [oauthLoading, setOauthLoading] = useState<"google" | "facebook" | null>(
    null
  );

  // Sync initialUser or cached caller profile on mount
  useEffect(() => {
    try {
      const cachedRaw = window.localStorage.getItem(STORAGE_KEY);
      const cached: CallerProfile | null = cachedRaw
        ? JSON.parse(cachedRaw)
        : null;

      if (initialUser?.name) {
        setName(initialUser.name);
      } else if (cached?.name) {
        setName(cached.name);
      }

      if (initialUser?.phoneNumber) {
        setPhoneNumber(initialUser.phoneNumber);
      } else if (cached?.phoneNumber) {
        setPhoneNumber(cached.phoneNumber);
      }
    } catch {
      // Ignore storage read errors
    }
  }, [initialUser]);

  // Document-level click listener for all JobSewa WhatsApp links
  useEffect(() => {
    const handleDocumentClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;

      const targetEl = e.target as HTMLElement | null;
      const anchor = targetEl?.closest?.(
        'a[href*="wa.me/"]'
      ) as HTMLAnchorElement | null;
      if (!anchor) return;
      if (anchor.dataset.waBypass === "true") return;

      const rawHref = anchor.getAttribute("href") || "";
      if (!rawHref) return;

      let decodedMessage: string | null = null;
      try {
        const parsedUrl = new URL(rawHref);
        decodedMessage = parsedUrl.searchParams.get("text");
      } catch {
        decodedMessage = null;
      }

      const rawJobId = anchor.dataset.jobId
        ? Number.parseInt(anchor.dataset.jobId, 10)
        : null;
      const jobId =
        rawJobId && Number.isInteger(rawJobId) && rawJobId > 0 ? rawJobId : null;
      const jobTitle = anchor.dataset.jobTitle || null;
      const companyName = anchor.dataset.companyName || null;
      const source = anchor.dataset.whatsappSource || "direct_call";

      // Check if we already know both name & phone number
      let knownName = (initialUser?.name || "").trim();
      let knownPhone = (initialUser?.phoneNumber || "").trim();

      if (!knownName || !knownPhone) {
        try {
          const cachedRaw = window.localStorage.getItem(STORAGE_KEY);
          if (cachedRaw) {
            const cached = JSON.parse(cachedRaw) as CallerProfile;
            if (!knownName && cached.name) knownName = cached.name.trim();
            if (!knownPhone && cached.phoneNumber) {
              knownPhone = cached.phoneNumber.trim();
            }
          }
        } catch {
          // Ignore storage errors
        }
      }

      if (knownName.length >= 2 && knownPhone.replace(/\D/g, "").length >= 7) {
        // Fast path: enrich link and auto-log to Supabase without showing modal
        const { finalHref, messageText } = buildEnrichedWhatsAppUrl(
          rawHref,
          knownName,
          knownPhone
        );
        anchor.href = finalHref;

        void saveWhatsAppLeadAction({
          name: knownName,
          phoneNumber: knownPhone,
          jobId,
          jobTitle,
          companyName,
          source,
          message: messageText,
        });
        return;
      }

      // Guest or missing phone number -> open quick capture modal before launching WhatsApp
      e.preventDefault();
      e.stopPropagation();

      if (knownName) setName(knownName);
      if (knownPhone) setPhoneNumber(knownPhone);
      setErrorMsg(null);
      setPendingTarget({
        href: rawHref,
        jobId,
        jobTitle,
        companyName,
        source,
        message: decodedMessage,
      });
      setOpen(true);
    };

    document.addEventListener("click", handleDocumentClick, true);
    return () => {
      document.removeEventListener("click", handleDocumentClick, true);
    };
  }, [initialUser]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingTarget) return;

    const cleanName = name.trim();
    const cleanPhone = phoneNumber.trim();
    const digitsOnly = cleanPhone.replace(/\D/g, "");

    if (cleanName.length < 2) {
      setErrorMsg("Please enter your full name.");
      return;
    }
    if (digitsOnly.length < 7 || digitsOnly.length > 15) {
      setErrorMsg("Please enter a valid phone / WhatsApp number (e.g. 9851331644).");
      return;
    }

    setErrorMsg(null);
    setSubmitting(true);

    const baseHref = pendingTarget.href;
    let hrefToEnrich = baseHref;
    const trimmedCustom = customMessage.trim();
    if (trimmedCustom) {
      try {
        const u = new URL(baseHref);
        const prevText = u.searchParams.get("text") || "Hello Job Sewa";
        u.searchParams.set("text", `${prevText}\nMessage: ${trimmedCustom}`);
        hrefToEnrich = u.toString();
      } catch {
        // Keep base href
      }
    }

    const { finalHref, messageText } = buildEnrichedWhatsAppUrl(
      hrefToEnrich,
      cleanName,
      cleanPhone
    );

    // Save in localStorage so subsequent clicks are instant
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ name: cleanName, phoneNumber: cleanPhone })
      );
    } catch {
      // Ignore storage errors
    }

    // Open WhatsApp synchronously in user gesture handler, with mobile same-tab fallback
    const popup = window.open(finalHref, "_blank", "noopener,noreferrer");
    if (!popup) {
      window.location.assign(finalHref);
    }

    try {
      const res = await saveWhatsAppLeadAction({
        name: cleanName,
        phoneNumber: cleanPhone,
        jobId: pendingTarget.jobId,
        jobTitle: pendingTarget.jobTitle,
        companyName: pendingTarget.companyName,
        source: pendingTarget.source,
        message: messageText,
      });

      if (res.success) {
        if (!initialUser) {
          toast.success("Connecting you to Job Sewa on WhatsApp!", {
            description:
              "Want to save Liked Jobs & apply faster? Finish creating your free account.",
            action: {
              label: "Create Account",
              onClick: () =>
                router.push(
                  jp(`/jobs/register?name=${encodeURIComponent(cleanName)}&phone=${encodeURIComponent(cleanPhone)}`)
                ),
            },
            duration: 7000,
          });
        } else {
          toast.success("Connecting you to Job Sewa on WhatsApp...");
        }
      }
    } finally {
      setSubmitting(false);
      setCustomMessage("");
      setOpen(false);
      setPendingTarget(null);
    }
  };

  const handleSocialQuickSignIn = async (provider: "google" | "facebook") => {
    setErrorMsg(null);
    setOauthLoading(provider);
    try {
      const nextPath = `${window.location.pathname}${window.location.search}`;
      if (provider === "google") {
        window.location.assign(
          `${withBasePath("/api/auth/google/start")}?portal=jobsewa&next=${encodeURIComponent(nextPath)}`,
        );
        return;
      }

      const supabase = createClient();
      const { error } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: `${window.location.origin}${withBasePath(jp("/jobs/auth/callback"))}?next=${encodeURIComponent(nextPath)}`,
        },
      });
      if (error) {
        setErrorMsg(error.message || `${provider} sign-in could not start.`);
        setOauthLoading(null);
      }
    } catch {
      setErrorMsg(`Unable to start ${provider} sign-in right now.`);
      setOauthLoading(null);
    }
  };

  const targetDigitsMatch = pendingTarget?.href?.match(/wa\.me\/(\d+)/);
  const targetDisplayPhone = targetDigitsMatch
    ? `+${targetDigitsMatch[1]}`
    : "+9779851331644";

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="w-[calc(100vw-1.5rem)] max-w-[430px] sm:max-w-md rounded-2xl border border-emerald-200/90 bg-white p-4 sm:p-6 shadow-2xl">
        <DialogHeader className="text-left pr-6">
          <div className="mb-1.5 flex items-center gap-3">
            <div className="flex h-11 w-11 sm:h-12 sm:w-12 shrink-0 items-center justify-center rounded-2xl bg-[#25D366] text-white shadow-md shadow-[#25D366]/25">
              <WhatsAppIcon className="h-5.5 w-5.5 sm:h-6 sm:w-6 fill-current" />
            </div>
            <DialogTitle className="text-lg sm:text-xl font-extrabold text-slate-900 leading-snug">
              Direct Call / WhatsApp Support
            </DialogTitle>
          </div>
          <DialogDescription className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            Enter your name and phone number so our Job Sewa team can assist you
            and follow up on your inquiry.
          </DialogDescription>
        </DialogHeader>

        {pendingTarget?.jobTitle && (
          <div className="flex items-start gap-2.5 min-w-0 rounded-xl bg-blue-50/80 border border-blue-200/70 px-3 py-2.5 text-xs sm:text-sm text-blue-950">
            <Briefcase className="w-4 h-4 text-[#1d63dc] shrink-0 mt-0.5" />
            <span className="min-w-0 break-words leading-snug font-semibold">
              Inquiring about:{" "}
              <strong className="font-extrabold">{pendingTarget.jobTitle}</strong>
              {pendingTarget.companyName ? ` (${pendingTarget.companyName})` : ""}
            </span>
          </div>
        )}

        {!initialUser && (
          <div className="space-y-2.5">
            <div className={`grid gap-2 ${ENABLE_FACEBOOK_AUTH ? "grid-cols-2" : "grid-cols-1"}`}>
              <Button
                type="button"
                variant="outline"
                disabled={oauthLoading !== null || submitting}
                onClick={() => void handleSocialQuickSignIn("google")}
                className="w-full h-10 rounded-xl border-slate-300 bg-white hover:bg-slate-50 text-slate-800 font-bold text-xs flex items-center justify-center gap-2 cursor-pointer"
              >
                {oauthLoading === "google" ? (
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                ) : (
                  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                    />
                  </svg>
                )}
                <span>{ENABLE_FACEBOOK_AUTH ? "Google" : "Continue with Google"}</span>
              </Button>

              {ENABLE_FACEBOOK_AUTH && (
                <Button
                  type="button"
                  disabled={oauthLoading !== null || submitting}
                  onClick={() => void handleSocialQuickSignIn("facebook")}
                  className="w-full h-10 rounded-xl bg-[#1877F2] hover:bg-[#0f6ae0] text-white font-bold text-xs flex items-center justify-center gap-2 cursor-pointer"
                >
                  {oauthLoading === "facebook" ? (
                    <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                  ) : (
                    <svg viewBox="0 0 24 24" aria-hidden="true" className="w-4 h-4 shrink-0">
                      <path
                        fill="currentColor"
                        d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073Z"
                      />
                    </svg>
                  )}
                  <span>Facebook</span>
                </Button>
              )}
            </div>

            <div className="relative flex items-center justify-center">
              <div className="border-t border-slate-200 w-full" />
              <span className="bg-white px-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400 whitespace-nowrap">
                or quick WhatsApp inquiry
              </span>
              <div className="border-t border-slate-200 w-full" />
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="min-w-0 w-full space-y-3.5 sm:space-y-4 mt-0.5">
          <div className="space-y-1.5 min-w-0">
            <label
              htmlFor="wa-caller-name"
              className="text-xs sm:text-sm font-bold text-slate-800 flex items-center gap-1.5"
            >
              <User className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              <span>Full Name</span> <span className="text-red-500">*</span>
            </label>
            <Input
              id="wa-caller-name"
              type="text"
              required
              placeholder="e.g. Aarav Sharma"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full min-w-0 h-11 text-base"
            />
          </div>

          <div className="space-y-1.5 min-w-0">
            <label
              htmlFor="wa-caller-phone"
              className="text-xs sm:text-sm font-bold text-slate-800 flex items-center gap-1.5"
            >
              <Phone className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              <span>Phone / WhatsApp Number</span>{" "}
              <span className="text-red-500">*</span>
            </label>
            <Input
              id="wa-caller-phone"
              type="tel"
              required
              placeholder="e.g. 9851331644"
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              className="w-full min-w-0 h-11 text-base"
            />
          </div>

          <div className="space-y-1.5 min-w-0">
            <label
              htmlFor="wa-caller-message"
              className="text-xs sm:text-sm font-bold text-slate-800 block"
            >
              Message (Optional)
            </label>
            <Input
              id="wa-caller-message"
              type="text"
              placeholder="Write your query for WhatsApp..."
              value={customMessage}
              onChange={(e) => setCustomMessage(e.target.value)}
              className="w-full min-w-0 h-11 text-base"
            />
          </div>

          {errorMsg && (
            <p className="text-xs sm:text-sm font-semibold text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2 break-words">
              {errorMsg}
            </p>
          )}

          <Button
            type="submit"
            disabled={submitting}
            className="w-full min-w-0 h-auto min-h-11 sm:min-h-12 py-2.5 px-3 sm:px-4 rounded-xl bg-[#046c2a] hover:bg-[#1b7a37] text-white font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-md cursor-pointer whitespace-normal text-center leading-snug"
          >
            {submitting ? (
              <Loader2 className="w-4 h-4 animate-spin shrink-0" />
            ) : (
              <WhatsAppIcon className="w-4 h-4 sm:w-4.5 sm:h-4.5 fill-current shrink-0" />
            )}
            <span className="truncate">
              Continue to WhatsApp{" "}
              <span className="hidden sm:inline">({targetDisplayPhone})</span>
            </span>
            <ArrowRight className="w-4 h-4 shrink-0" />
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
