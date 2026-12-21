"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { X, Mail, Lock, User as UserIcon, Phone, Sparkles, Loader2 } from "lucide-react";
import type { User } from "@supabase/supabase-js";
import { useLocale } from "@/contexts/LocaleContext";
import { ENABLE_FACEBOOK_AUTH } from "@/lib/auth/flags";
import { isValidContactPhone, normalizeContactPhone } from "@onlinehome/schemas";
import { toast } from "sonner";

export interface AuthModalOptions {
  mode?: "signin" | "signup";
  title?: string;
  subtitle?: string;
  hasDraft?: boolean;
  nextPath?: string;
  onAuthenticated?: (user: User) => void | Promise<void>;
}

interface JustInTimeAuthModalProps {
  open: boolean;
  options: AuthModalOptions;
  onClose: () => void;
  onSignInEmail: (email: string, password: string) => Promise<{ data: any; error: any }>;
  onSignUpEmail: (email: string, password: string, metadata?: any) => Promise<{ data: any; error: any }>;
  onSignInOAuth: (provider: "google" | "facebook", nextPath?: string) => Promise<{ data: any; error: any }>;
  onSyncProfile: () => Promise<void>;
}

const GoogleSvg = () => (
  <svg className="h-6 w-6 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
    <path
      fill="#4285F4"
      d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
    />
    <path
      fill="#34A853"
      d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z"
    />
    <path
      fill="#FBBC05"
      d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 000 10.76l3.98-3.09z"
    />
    <path
      fill="#EA4335"
      d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
    />
  </svg>
);

const FacebookSvg = () => (
  <svg className="h-6 w-6 shrink-0 fill-current" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
  </svg>
);

export function JustInTimeAuthModal({
  open,
  options,
  onClose,
  onSignInEmail,
  onSignUpEmail,
  onSignInOAuth,
  onSyncProfile,
}: JustInTimeAuthModalProps) {
  const { dict, locale } = useLocale();
  const router = useRouter();

  const [showEmailForm, setShowEmailForm] = useState(false);
  const [mode, setMode] = useState<"signin" | "signup">(options.mode || "signin");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [loading, setLoading] = useState<"google" | "facebook" | "email" | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setShowEmailForm(false);
      setMode(options.mode || "signin");
      setErrorMsg(null);
      setLoading(null);
    }
  }, [open, options.mode]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleOAuth = async (provider: "google" | "facebook") => {
    setErrorMsg(null);
    setLoading(provider);
    try {
      const currentPath =
        options.nextPath ||
        (typeof window !== "undefined"
          ? `${window.location.pathname}${window.location.search}`
          : "/");
      const { error } = await onSignInOAuth(provider, currentPath);
      if (error) {
        setErrorMsg(error.message || dict.errors.INTERNAL_ERROR);
        setLoading(null);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : dict.errors.INTERNAL_ERROR);
      setLoading(null);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!email.trim() || !password) {
      setErrorMsg(
        locale === "ne"
          ? "कृपया इमेल र पासवर्ड भर्नुहोस्।"
          : "Please enter your email and password.",
      );
      return;
    }

    if (mode === "signup" && fullName.trim().length < 2) {
      setErrorMsg(
        locale === "ne" ? "कृपया आफ्नो पूरा नाम भर्नुहोस्।" : "Please enter your full name.",
      );
      return;
    }

    if (mode === "signup" && !isValidContactPhone(contactPhone)) {
      setErrorMsg(dict.auth.phoneInvalid);
      return;
    }

    setLoading("email");
    try {
      if (mode === "signin") {
        const { data, error } = await onSignInEmail(email, password);
        if (error) {
          setErrorMsg(error.message || "Invalid email or password.");
          setLoading(null);
          return;
        }
        await onSyncProfile();
        router.refresh();
        const cb = options.onAuthenticated;
        onClose();
        if (data?.user && cb) {
          await cb(data.user);
        }
        toast.success(locale === "ne" ? "सफलतापूर्वक साइन इन भयो!" : "Signed in successfully!");
      } else {
        const { data, error } = await onSignUpEmail(email, password, {
          full_name: fullName.trim(),
          name: fullName.trim(),
          phoneNumber: normalizeContactPhone(contactPhone),
        });
        if (error) {
          setErrorMsg(error.message || "Could not create account.");
          setLoading(null);
          return;
        }
        if (data?.session && data?.user) {
          await onSyncProfile();
          router.refresh();
          const cb = options.onAuthenticated;
          onClose();
          if (cb) await cb(data.user);
          toast.success(
            locale === "ne"
              ? "खाता खुल्यो र विवरण सुरक्षित भयो!"
              : "Account created & details saved!",
          );
        } else {
          toast.success(
            locale === "ne"
              ? "कृपया खाता पुष्टि गर्न आफ्नो इमेल जाँच गर्नुहोस्।"
              : "Check your email to confirm your account, then continue.",
          );
          onClose();
        }
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : dict.errors.INTERNAL_ERROR);
    } finally {
      setLoading(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[1200] flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-sm p-0 sm:p-4 animate-in fade-in duration-150"
      role="dialog"
      aria-modal="true"
      aria-label={options.title || dict.auth.jitTitle}
      onClick={onClose}
    >
      <div
        className="relative w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-white shadow-2xl border border-slate-200 overflow-hidden max-h-[92dvh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top brand bar */}
        <div className="h-1.5 w-full bg-gradient-to-r from-emerald-600 via-teal-500 to-[#0d3056]" />

        <div className="p-6 space-y-5">
          {/* Header */}
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800 border border-emerald-200/80 mb-2">
                <Sparkles className="h-3 w-3 text-emerald-600" />
                {dict.brand.onlinehome} · {dict.brand.jobsewa}
              </span>
              <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">
                {options.title || (mode === "signup" ? dict.auth.createAccount : dict.auth.jitTitle)}
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-1">
                {options.subtitle || dict.auth.jitSubtitle}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors cursor-pointer shrink-0"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {options.hasDraft && (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-xs font-semibold text-emerald-900">
              {dict.auth.draftSavedHint}
            </div>
          )}

          {/* 1-Tap Social Auth (Google primary + optional Email toggle) */}
          <div className="grid grid-cols-1 gap-3">
            <button
              type="button"
              disabled={loading !== null}
              onClick={() => void handleOAuth("google")}
              className="flex w-full min-h-[52px] items-center justify-center gap-3.5 rounded-2xl border-2 border-slate-200 bg-white px-4 py-3 text-base font-extrabold text-slate-800 shadow-xs hover:bg-slate-50 hover:border-slate-300 active:scale-[0.99] transition-all cursor-pointer disabled:opacity-60"
            >
              {loading === "google" ? (
                <Loader2 className="h-6 w-6 animate-spin text-emerald-700" />
              ) : (
                <GoogleSvg />
              )}
              <span>{dict.auth.continueGoogle}</span>
            </button>

            {ENABLE_FACEBOOK_AUTH && (
              <button
                type="button"
                disabled={loading !== null}
                onClick={() => void handleOAuth("facebook")}
                className="flex w-full min-h-[52px] items-center justify-center gap-3.5 rounded-2xl bg-[#1877F2] px-4 py-3 text-base font-extrabold text-white shadow-sm hover:bg-[#166fe5] active:scale-[0.99] transition-all cursor-pointer disabled:opacity-60"
              >
                {loading === "facebook" ? (
                  <Loader2 className="h-6 w-6 animate-spin text-white" />
                ) : (
                  <FacebookSvg />
                )}
                <span>{dict.auth.continueFacebook}</span>
              </button>
            )}

            {!showEmailForm && (
              <button
                type="button"
                disabled={loading !== null}
                onClick={() => setShowEmailForm(true)}
                className="flex w-full min-h-[52px] items-center justify-center gap-3 rounded-2xl border-2 border-slate-200 bg-slate-50/70 px-4 py-3 text-base font-extrabold text-slate-800 hover:bg-slate-100 active:scale-[0.99] transition-all cursor-pointer disabled:opacity-60"
              >
                <Mail className="h-5 w-5 text-emerald-700" />
                <span>{dict.auth.continueEmail}</span>
              </button>
            )}
          </div>

          {errorMsg && !showEmailForm && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
              {errorMsg}
            </div>
          )}

          {showEmailForm && (
            <>
              {/* Divider */}
              <div className="relative flex items-center justify-center">
                <div className="w-full border-t border-slate-200" />
                <span className="bg-white px-3 text-xs font-semibold text-slate-500 whitespace-nowrap">
                  {dict.auth.orEmail}
                </span>
                <div className="w-full border-t border-slate-200" />
              </div>

              {/* Mode Tabs */}
              <div className="grid grid-cols-2 rounded-xl bg-slate-100 p-1 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => {
                    setMode("signin");
                    setErrorMsg(null);
                  }}
                  className={`rounded-lg py-2 transition-all cursor-pointer ${
                    mode === "signin"
                      ? "bg-white text-emerald-800 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {dict.nav.login}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode("signup");
                    setErrorMsg(null);
                  }}
                  className={`rounded-lg py-2 transition-all cursor-pointer ${
                    mode === "signup"
                      ? "bg-white text-emerald-800 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {dict.nav.signup}
                </button>
              </div>

              {errorMsg && (
                <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
                  {errorMsg}
                </div>
              )}

              {/* Email Form */}
              <form onSubmit={handleEmailSubmit} className="space-y-3">
            {mode === "signup" && (
              <div className="relative">
                <UserIcon className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder={dict.auth.fullName}
                  className="w-full rounded-xl border border-slate-300 pl-9 pr-3 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 outline-none"
                />
              </div>
            )}

            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={dict.auth.email}
                className="w-full rounded-xl border border-slate-300 pl-9 pr-3 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 outline-none"
              />
            </div>

            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={dict.auth.password}
                className="w-full rounded-xl border border-slate-300 pl-9 pr-3 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 outline-none"
              />
            </div>

            {mode === "signup" && (
              <div className="relative">
                <Phone className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type="tel"
                  required
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  placeholder={dict.auth.contactPhoneRequired}
                  className="w-full rounded-xl border border-slate-300 pl-9 pr-3 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 outline-none"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={loading !== null}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 py-2.5 text-sm font-bold text-white shadow-sm transition-colors cursor-pointer disabled:opacity-60"
            >
              {loading === "email" && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{mode === "signin" ? dict.auth.signIn : dict.auth.signUp}</span>
            </button>
          </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default JustInTimeAuthModal;
