"use client";

import React, { useState } from "react";
import {
  X,
  Send,
  MapPin,
  ArrowUpRight,
  Loader2,
  User,
  Phone,
  LogIn,
  Headset,
  CheckCircle2,
} from "lucide-react";
import { toast } from "sonner";
import {
  buildPlatformWhatsAppUrl,
  PLATFORM_SUPPORT_CONFIG,
} from "@onlinehome/schemas";
import { useAuth } from "@/contexts/AuthContext";
import { useLocale } from "@/contexts/LocaleContext";

const STORAGE_KEY = "onlinehome_wa_caller_v1";

function WhatsAppSvg({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
    </svg>
  );
}

export default function FloatingWhatsAppWidget() {
  const { user, profile, authMe, openAuthModal } = useAuth();
  const { dict, locale } = useLocale();

  const [open, setOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const [nameInput, setNameInput] = useState("");
  const [phoneInput, setPhoneInput] = useState("");
  const [messageInput, setMessageInput] = useState("");
  const [lastSentWaHref, setLastSentWaHref] = useState<string | null>(null);

  const directWaHref = buildPlatformWhatsAppUrl(
    "Hello OnlineHome, I have a query",
  );

  const handleOpenToggle = () => {
    const nextOpen = !open;
    setOpen(nextOpen);
    if (!nextOpen) return;

    setLastSentWaHref(null);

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

    const detectedName =
      authMe?.fullName ||
      profile?.full_name ||
      user?.user_metadata?.full_name ||
      cachedName ||
      "";
    const detectedPhone =
      authMe?.phone ||
      user?.user_metadata?.phoneNumber ||
      cachedPhone ||
      "";

    setNameInput((prev) => prev || detectedName);
    setPhoneInput((prev) => prev || detectedPhone);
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
      "Hello OnlineHome,",
      `Name: ${cleanName}`,
      `Phone: ${cleanPhone}`,
      `Message: ${cleanMessage}`,
    ].join("\n");

    const waHref = buildPlatformWhatsAppUrl(fullWhatsAppText);

    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ name: cleanName, phoneNumber: cleanPhone }),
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
      await fetch("/api/v1/support/whatsapp-lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          name: cleanName,
          phoneNumber: cleanPhone,
          source: "onlinehome_chat_now_whatsapp",
          message: cleanMessage,
        }),
      });
      setMessageInput("");
    } catch {
      // Non-fatal: WhatsApp already opened for the visitor
    } finally {
      setSending(false);
    }
  };

  const officeAddress =
    locale === "ne"
      ? PLATFORM_SUPPORT_CONFIG.addressNe
      : PLATFORM_SUPPORT_CONFIG.addressEn;

  return (
    <>
      {/* Raised Floating Round WhatsApp Button + "Chat Now" Badge (Always Sticky at Bottom-Right) */}
      {!open && (
        <div
          style={{
            marginBottom: "env(safe-area-inset-bottom, 0px)",
          }}
          className="onlinehome-shell oh-embed-hide fixed bottom-5 right-3.5 sm:bottom-8 sm:right-6 z-[1200] flex flex-col items-center transition-all duration-200"
        >
          <button
            type="button"
            onClick={handleOpenToggle}
            aria-label="Open OnlineHome WhatsApp Chat"
            title="Chat Now on WhatsApp"
            className="group relative flex flex-col items-center cursor-pointer focus-visible:outline-none"
          >
            <span className="relative flex items-center justify-center w-14 h-14 rounded-full bg-[#25D366] hover:bg-[#1ebe5d] text-white border-2 border-white shadow-[0_8px_28px_rgba(37,211,102,0.5)] group-hover:scale-105 active:scale-95 transition-all duration-200">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-full bg-[#25D366]/40 animate-ping"
              />
              <WhatsAppSvg className="relative z-10 w-7 h-7 fill-current shrink-0" />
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
          aria-label={dict.support.onlinehomeDesk}
          className="onlinehome-shell oh-embed-hide fixed inset-x-3 bottom-3 top-18 sm:inset-auto sm:bottom-6 sm:right-6 sm:w-[400px] sm:max-h-[calc(100dvh-2.5rem)] z-[1300] flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-[#efeae2] shadow-2xl animate-in fade-in zoom-in-95 duration-150"
        >
          {/* Header */}
          <div className="bg-[#075E54] text-white px-4 py-3 flex items-center justify-between gap-2 shrink-0 shadow-sm">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-10 h-10 rounded-full bg-[#25D366] text-white flex items-center justify-center shrink-0 ring-2 ring-white/25">
                <WhatsAppSvg className="w-5 h-5 fill-current" />
              </div>
              <div className="min-w-0">
                <h2 className="text-sm sm:text-base font-extrabold leading-tight truncate">
                  {dict.support.onlinehomeDesk}
                </h2>
                <p className="text-[11px] text-emerald-100 flex items-center gap-1.5 truncate">
                  <span className="w-2 h-2 rounded-full bg-[#25D366] inline-block shrink-0" />
                  <span className="truncate">
                    {dict.support.whatsappSupport} ({PLATFORM_SUPPORT_CONFIG.primaryPhone})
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
          <div className="flex-1 overflow-y-auto p-3.5 sm:p-4 space-y-3">
            {/* Instant 1-Tap Quick Actions */}
            <div className="grid grid-cols-2 gap-2">
              <a
                href={directWaHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] text-white px-3 py-2 text-xs font-extrabold shadow-xs transition-colors"
              >
                <WhatsAppSvg className="w-4 h-4 fill-current shrink-0" />
                <span className="truncate">{dict.support.directWhatsapp}</span>
              </a>
              <a
                href={`tel:${PLATFORM_SUPPORT_CONFIG.primaryPhone}`}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0d3056] hover:bg-[#103b6b] text-white px-3 py-2 text-xs font-extrabold shadow-xs transition-colors"
              >
                <Phone className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{dict.support.callNow}</span>
              </a>
            </div>

            {/* Automated Welcome + Kalanki Office Map Card */}
            <div className="bg-white rounded-2xl rounded-tl-xs p-3.5 shadow-xs border border-slate-200/80 space-y-2.5">
              <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wide text-[#075E54]">
                <Headset className="w-3.5 h-3.5" />
                <span>OnlineHome Nepal — Support</span>
              </div>

              <p className="text-xs sm:text-sm text-slate-800 leading-relaxed">
                {dict.support.welcomeOnlineHome}
              </p>

              <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-2.5 space-y-1.5 text-xs text-slate-700">
                <div className="flex items-start gap-2">
                  <MapPin className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <p className="font-bold text-slate-900 leading-snug">
                      {officeAddress}
                    </p>
                    <a
                      href={PLATFORM_SUPPORT_CONFIG.mapNavigateUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-1 inline-flex items-center gap-1 font-bold text-[#0d3056] hover:text-emerald-700 underline underline-offset-2"
                    >
                      <span>{dict.support.navigateOffice}</span>
                      <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
                    </a>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-0.5">
                  <a
                    href={`tel:${PLATFORM_SUPPORT_CONFIG.primaryPhone}`}
                    className="inline-flex items-center gap-1 font-bold text-slate-900 hover:text-emerald-700"
                  >
                    <Phone className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                    {PLATFORM_SUPPORT_CONFIG.primaryPhone}
                  </a>
                  <a
                    href={`tel:${PLATFORM_SUPPORT_CONFIG.partnerPhone}`}
                    className="font-semibold text-slate-600 hover:text-emerald-700"
                  >
                    {PLATFORM_SUPPORT_CONFIG.partnerPhoneDisplay}
                  </a>
                </div>
              </div>
            </div>

            {/* Post-send fallback helper */}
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
                  <WhatsAppSvg className="w-4 h-4 fill-current shrink-0" />
                  <span>{dict.support.openWhatsappNow}</span>
                </a>
              </div>
            )}

            {/* Single 1-Step Direct WhatsApp Message Form */}
            <div className="bg-white rounded-2xl p-3.5 sm:p-4 shadow-sm border border-slate-200 space-y-3">
              <form onSubmit={handleSendToWhatsApp} className="space-y-2.5">
                <div className="space-y-1">
                  <label
                    htmlFor="oh-live-chat-name"
                    className="text-xs font-bold text-slate-700 flex items-center gap-1"
                  >
                    <User className="w-3.5 h-3.5 text-slate-400" />
                    <span>{dict.support.yourName}</span>
                  </label>
                  <input
                    id="oh-live-chat-name"
                    type="text"
                    required
                    placeholder={dict.support.namePlaceholder}
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                    className="w-full h-10 rounded-xl border border-slate-300 bg-white px-3 text-base sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#25D366]/50"
                  />
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="oh-live-chat-phone"
                    className="text-xs font-bold text-slate-700 flex items-center gap-1"
                  >
                    <Phone className="w-3.5 h-3.5 text-slate-400" />
                    <span>{dict.support.yourPhone}</span>
                  </label>
                  <input
                    id="oh-live-chat-phone"
                    type="tel"
                    required
                    placeholder={dict.support.phonePlaceholder}
                    value={phoneInput}
                    onChange={(e) => setPhoneInput(e.target.value)}
                    className="w-full h-10 rounded-xl border border-slate-300 bg-white px-3 text-base sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#25D366]/50"
                  />
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="oh-live-chat-message"
                    className="text-xs font-bold text-slate-700"
                  >
                    {dict.support.yourMessage}
                  </label>
                  <textarea
                    id="oh-live-chat-message"
                    required
                    rows={3}
                    placeholder={dict.support.messagePlaceholderOnlineHome}
                    value={messageInput}
                    onChange={(e) => setMessageInput(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-base sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#25D366]/50 resize-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={sending}
                  className="w-full h-11 rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] disabled:opacity-65 text-white font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-sm cursor-pointer transition-colors"
                >
                  {sending ? (
                    <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                  ) : (
                    <WhatsAppSvg className="w-4 h-4 fill-current shrink-0" />
                  )}
                  <span>
                    {dict.support.sendOnWhatsapp} ({PLATFORM_SUPPORT_CONFIG.primaryPhoneDisplay})
                  </span>
                  <Send className="w-3.5 h-3.5 shrink-0" />
                </button>
              </form>

              {!user && (
                <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
                  <span className="text-slate-500 font-medium">
                    {dict.support.haveAccount}
                  </span>
                  <div className="flex items-center gap-2.5 font-bold">
                    <button
                      type="button"
                      onClick={() => {
                        setOpen(false);
                        openAuthModal({ mode: "signin" });
                      }}
                      className="inline-flex items-center gap-1 text-[#0d3056] hover:underline cursor-pointer"
                    >
                      <LogIn className="w-3.5 h-3.5" />
                      <span>{dict.nav.login}</span>
                    </button>
                    <span className="text-slate-300">|</span>
                    <button
                      type="button"
                      onClick={() => {
                        setOpen(false);
                        openAuthModal({ mode: "signup" });
                      }}
                      className="inline-flex items-center gap-1 text-emerald-700 hover:underline cursor-pointer"
                    >
                      <span>{dict.nav.signup}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
