"use client";

import React, { useState } from "react";
import { JobLink as Link } from "@/components/jobsewa/portal-link";
import { usePathname } from "next/navigation";
import {
  X,
  Send,
  MapPin,
  ArrowUpRight,
  Loader2,
  User,
  Phone,
  LogIn,
  UserPlus,
  Headset,
  CheckCircle2,
} from "lucide-react";
import { toast } from "sonner";
import { WhatsAppIcon } from "@/components/jobsewa/icons/whatsapp";
import { Input } from "@/components/jobsewa/ui/input";
import { Button } from "@/components/jobsewa/ui/button";
import { getChatUserIdentityAction } from "@/actions/chat";
import { saveWhatsAppLeadAction } from "@/actions/jobs";
import {
  buildWhatsAppHref,
  JOBSEWA_OFFICE,
} from "@/lib/jobsewa/support-config";
import { useLocale } from "@/contexts/LocaleContext";

interface ChatAuthUser {
  id: number;
  name: string;
  email: string;
  phoneNumber: string | null;
  role: string;
}

const STORAGE_KEY = "jobsewa_wa_caller_v1";

export function FloatingWhatsAppButton() {
  const pathname = usePathname() || "/";
  const { dict } = useLocale();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [identityLoaded, setIdentityLoaded] = useState(false);
  const [currentUser, setCurrentUser] = useState<ChatAuthUser | null>(null);

  const [nameInput, setNameInput] = useState("");
  const [phoneInput, setPhoneInput] = useState("");
  const [messageInput, setMessageInput] = useState("");
  const [lastSentWaHref, setLastSentWaHref] = useState<string | null>(null);

  const handleOpenToggle = async () => {
    const nextOpen = !open;
    setOpen(nextOpen);
    if (!nextOpen) return;

    setLastSentWaHref(null);

    if (!identityLoaded) {
      setLoading(true);
      try {
        let cachedName = "";
        let cachedPhone = "";
        try {
          const cachedRaw = window.localStorage.getItem(STORAGE_KEY);
          if (cachedRaw) {
            const parsed = JSON.parse(cachedRaw) as {
              name?: string;
              phoneNumber?: string;
            };
            cachedName = (parsed.name || "").trim();
            cachedPhone = (parsed.phoneNumber || "").trim();
          }
        } catch {
          // Ignore storage errors
        }

        const user = await getChatUserIdentityAction().catch(() => null);
        setCurrentUser(user);
        setNameInput((prev) => prev || user?.name || cachedName || "");
        setPhoneInput((prev) => prev || user?.phoneNumber || cachedPhone || "");
        setIdentityLoaded(true);
      } finally {
        setLoading(false);
      }
    }
  };

  const handleSendToWhatsApp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (sending) return;

    const cleanName = nameInput.trim();
    const cleanPhone = phoneInput.trim();
    const cleanMessage = messageInput.trim();
    const digitsOnly = cleanPhone.replace(/\D/g, "");

    if (cleanName.length < 2) {
      toast.error("Please enter your full name.");
      return;
    }
    if (digitsOnly.length < 7 || digitsOnly.length > 15) {
      toast.error("Please enter a valid phone / WhatsApp number.");
      return;
    }
    if (!cleanMessage) {
      toast.error("Please write a message first.");
      return;
    }

    const fullWhatsAppText = [
      "Hello Job Sewa,",
      `Name: ${cleanName}`,
      `Phone: ${cleanPhone}`,
      `Message: ${cleanMessage}`,
    ].join("\n");

    const waHref = buildWhatsAppHref(
      JOBSEWA_OFFICE.primaryWaDigits,
      fullWhatsAppText
    );

    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ name: cleanName, phoneNumber: cleanPhone })
      );
    } catch {
      // Ignore storage errors
    }

    // Open WhatsApp synchronously inside the click handler (fallback to same-tab assign if popup blocked)
    const popup = window.open(waHref, "_blank", "noopener,noreferrer");
    if (!popup) {
      window.location.assign(waHref);
    }

    setLastSentWaHref(waHref);
    setSending(true);
    try {
      await saveWhatsAppLeadAction({
        name: cleanName,
        phoneNumber: cleanPhone,
        source: "chat_now_whatsapp",
        message: cleanMessage,
      });
      setMessageInput("");
    } catch {
      // Non-fatal: WhatsApp already opened for the visitor
    } finally {
      setSending(false);
    }
  };

  const loginRedirectHref = `/jobs/login?redirect=${encodeURIComponent(pathname)}`;
  const registerRedirectHref = `/jobs/register?redirect=${encodeURIComponent(pathname)}`;

  return (
    <>
      {/* Raised Floating Round WhatsApp Button + "Chat Now" Badge (Always Sticky at Bottom-Right) */}
      {!open && (
        <div
          style={{
            marginBottom: "env(safe-area-inset-bottom, 0px)",
          }}
          className="fixed bottom-5 right-3.5 md:bottom-10 md:right-6 z-[1200] flex flex-col items-center transition-all duration-200"
        >
          <button
            type="button"
            onClick={() => void handleOpenToggle()}
            aria-label="Open Job Sewa WhatsApp Chat"
            title="Chat Now on WhatsApp"
            className="group relative flex flex-col items-center cursor-pointer focus-visible:outline-none"
          >
            <span className="relative flex items-center justify-center w-14 h-14 rounded-full bg-[#25D366] hover:bg-[#1ebe5d] text-white border-2 border-white shadow-[0_8px_28px_rgba(37,211,102,0.5)] group-hover:scale-105 active:scale-95 transition-all duration-200">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-full bg-[#25D366]/40 animate-ping"
              />
              <WhatsAppIcon className="relative z-10 w-7 h-7 fill-current shrink-0" />
            </span>

            <span className="mt-1 relative z-20 rounded-full bg-[#0d3056] text-white border border-white/95 px-2.5 py-0.5 text-[11px] font-extrabold tracking-wide shadow-md whitespace-nowrap group-hover:bg-[#103b6b] transition-colors">
              {dict.support.chatNow}
            </span>
          </button>
        </div>
      )}

      {/* 1-Step WhatsApp Handoff Drawer */}
      {open && (
        <section
          role="dialog"
          aria-label="Job Sewa Support Desk"
          className="fixed inset-x-3 bottom-3 top-18 sm:inset-auto sm:bottom-6 sm:right-6 sm:w-[400px] sm:max-h-[calc(100dvh-2.5rem)] z-[1300] flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-[#efeae2] shadow-2xl animate-in fade-in zoom-in-95 duration-150"
        >
          {/* Header */}
          <div className="bg-[#075E54] text-white px-4 py-3 flex items-center justify-between gap-2 shrink-0 shadow-sm">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-10 h-10 rounded-full bg-[#25D366] text-white flex items-center justify-center shrink-0 ring-2 ring-white/25">
                <WhatsAppIcon className="w-5 h-5 fill-current" />
              </div>
              <div className="min-w-0">
                <h2 className="text-sm sm:text-base font-extrabold leading-tight truncate">
                  {dict.support.jobsewaDesk}
                </h2>
                <p className="text-[11px] text-emerald-100 flex items-center gap-1.5 truncate">
                  <span className="w-2 h-2 rounded-full bg-[#25D366] inline-block shrink-0" />
                  <span className="truncate">
                    {dict.support.whatsappSupport} ({JOBSEWA_OFFICE.primaryPhone})
                  </span>
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close Chat Drawer"
              className="p-1.5 rounded-full hover:bg-white/15 text-white/90 hover:text-white transition-colors cursor-pointer shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Drawer Body */}
          {loading ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-slate-600 gap-2">
              <Loader2 className="w-6 h-6 animate-spin text-[#075E54]" />
              <p className="text-xs font-semibold">Loading support desk...</p>
            </div>
          ) : (
            <div className="flex-1 overflow-y-auto p-3.5 sm:p-4 space-y-3">
              {/* Instant 1-Tap Quick Actions */}
              <div className="grid grid-cols-2 gap-2">
                <a
                  href={buildWhatsAppHref(
                    JOBSEWA_OFFICE.primaryWaDigits,
                    "Hello Job Sewa, I have a query",
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] text-white px-3 py-2 text-xs font-extrabold shadow-xs transition-colors"
                >
                  <WhatsAppIcon className="w-4 h-4 fill-current shrink-0" />
                  <span className="truncate">{dict.support.directWhatsapp}</span>
                </a>
                <a
                  href={`tel:${JOBSEWA_OFFICE.primaryPhone}`}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0d3056] hover:bg-[#103b6b] text-white px-3 py-2 text-xs font-extrabold shadow-xs transition-colors"
                >
                  <Phone className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{dict.support.callNow}</span>
                </a>
              </div>

              {/* Automated 1st Office Welcome Card */}
              <div className="bg-white rounded-2xl rounded-tl-xs p-3.5 shadow-xs border border-slate-200/80 space-y-2.5">
                <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wide text-[#075E54]">
                  <Headset className="w-3.5 h-3.5" />
                  <span>Job Sewa Support — Welcome</span>
                </div>

                <p className="text-xs sm:text-sm text-slate-800 leading-relaxed">
                  {dict.support.welcomeJobSewa}
                </p>

                <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-2.5 space-y-1.5 text-xs text-slate-700">
                  <div className="flex items-start gap-2">
                    <MapPin className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <p className="font-bold text-slate-900 leading-snug">
                        {dict.footer.officeAddress}
                      </p>
                      <a
                        href={JOBSEWA_OFFICE.mapNavigateUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1 inline-flex items-center gap-1 font-bold text-[#0d3056] hover:text-emerald-700 underline underline-offset-2"
                      >
                        <span>{dict.support.navigateOffice}</span>
                        <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
                      </a>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 pt-0.5">
                    <Phone className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                    <a
                      href={`tel:${JOBSEWA_OFFICE.primaryPhone}`}
                      className="font-bold text-slate-900 hover:text-emerald-700"
                    >
                      {JOBSEWA_OFFICE.primaryPhone}
                    </a>
                  </div>
                </div>
              </div>

              {/* Post-send fallback helper in case mobile browser needs an explicit tap */}
              {lastSentWaHref && (
                <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-3 space-y-2">
                  <p className="text-xs font-bold text-emerald-900 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                    <span>{dict.support.savedOpeningWhatsapp}</span>
                  </p>
                  <a
                    href={lastSentWaHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-wa-bypass="true"
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] text-white px-3 py-2 text-xs font-extrabold shadow-xs transition-colors"
                  >
                    <WhatsAppIcon className="w-4 h-4 fill-current shrink-0" />
                    <span>{dict.support.openWhatsappNow}</span>
                  </a>
                </div>
              )}

              {/* Single 1-Step Direct WhatsApp Message Form */}
              <div className="bg-white rounded-2xl p-3.5 sm:p-4 shadow-sm border border-slate-200 space-y-3">
                <form onSubmit={handleSendToWhatsApp} className="space-y-2.5">
                  <div className="space-y-1">
                    <label
                      htmlFor="live-chat-name"
                      className="text-xs font-bold text-slate-700 flex items-center gap-1"
                    >
                      <User className="w-3.5 h-3.5 text-slate-400" />
                      <span>{dict.support.yourName}</span>
                    </label>
                    <Input
                      id="live-chat-name"
                      type="text"
                      required
                      placeholder={dict.support.namePlaceholder}
                      value={nameInput}
                      onChange={(e) => setNameInput(e.target.value)}
                      className="h-10 text-base sm:text-sm"
                    />
                  </div>

                  <div className="space-y-1">
                    <label
                      htmlFor="live-chat-phone"
                      className="text-xs font-bold text-slate-700 flex items-center gap-1"
                    >
                      <Phone className="w-3.5 h-3.5 text-slate-400" />
                      <span>{dict.support.yourPhone}</span>
                    </label>
                    <Input
                      id="live-chat-phone"
                      type="tel"
                      required
                      placeholder={dict.support.phonePlaceholder}
                      value={phoneInput}
                      onChange={(e) => setPhoneInput(e.target.value)}
                      className="h-10 text-base sm:text-sm"
                    />
                  </div>

                  <div className="space-y-1">
                    <label
                      htmlFor="live-chat-message"
                      className="text-xs font-bold text-slate-700"
                    >
                      {dict.support.yourMessage}
                    </label>
                    <textarea
                      id="live-chat-message"
                      required
                      rows={3}
                      placeholder={dict.support.messagePlaceholderJobSewa}
                      value={messageInput}
                      onChange={(e) => setMessageInput(e.target.value)}
                      className="w-full rounded-xl border border-input bg-background px-3 py-2 text-base sm:text-sm text-slate-900 placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#25D366]/50 resize-none"
                    />
                  </div>

                  <Button
                    type="submit"
                    disabled={sending}
                    className="w-full h-11 rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] text-white font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-sm cursor-pointer"
                  >
                    {sending ? (
                      <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                    ) : (
                      <WhatsAppIcon className="w-4 h-4 fill-current shrink-0" />
                    )}
                    <span>
                      {dict.support.sendOnWhatsapp} ({JOBSEWA_OFFICE.primaryPhone})
                    </span>
                    <Send className="w-3.5 h-3.5 shrink-0" />
                  </Button>
                </form>

                {!currentUser && (
                  <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
                    <span className="text-slate-500 font-medium">
                      {dict.support.haveAccount}
                    </span>
                    <div className="flex items-center gap-2.5 font-bold">
                      <Link
                        href={loginRedirectHref}
                        onClick={() => setOpen(false)}
                        className="inline-flex items-center gap-1 text-[#0d3056] hover:underline"
                      >
                        <LogIn className="w-3.5 h-3.5" />
                        <span>{dict.nav.login}</span>
                      </Link>
                      <span className="text-slate-300">|</span>
                      <Link
                        href={registerRedirectHref}
                        onClick={() => setOpen(false)}
                        className="inline-flex items-center gap-1 text-emerald-700 hover:underline"
                      >
                        <UserPlus className="w-3.5 h-3.5" />
                        <span>{dict.nav.signup}</span>
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </section>
      )}
    </>
  );
}
