"use client";

import React, { useState } from "react";
import { Loader2, Phone, CheckCircle2, LogOut } from "lucide-react";
import { toast } from "sonner";
import { useLocale } from "@/contexts/LocaleContext";
import { isValidContactPhone, normalizeContactPhone } from "@onlinehome/schemas";

interface MandatoryPhoneModalProps {
  open: boolean;
  fullName?: string;
  email?: string;
  onSavePhone: (normalizedPhone: string) => Promise<void>;
  onSignOut: () => Promise<void>;
}

export function MandatoryPhoneModal({
  open,
  fullName,
  email,
  onSavePhone,
  onSignOut,
}: MandatoryPhoneModalProps) {
  const { dict } = useLocale();
  const [phone, setPhone] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!isValidContactPhone(phone)) {
      setErrorMsg(dict.auth.phoneInvalid);
      return;
    }
    const normalized = normalizeContactPhone(phone);
    setSaving(true);
    try {
      await onSavePhone(normalized);
      setPhone("");
      toast.success(dict.auth.phoneUpdated);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not save phone number. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[1300] flex items-end sm:items-center justify-center bg-slate-950/70 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={dict.auth.phoneRequiredTitle}
    >
      <div className="relative w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
        <div className="h-1.5 w-full bg-gradient-to-r from-emerald-600 via-teal-500 to-[#0d3056]" />
        <div className="p-6 space-y-5">
          <div className="text-center space-y-2">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700 border border-emerald-200">
              <Phone className="h-7 w-7" />
            </div>
            <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">
              {dict.auth.phoneRequiredTitle}
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              {dict.auth.phoneRequiredSubtitle}
            </p>
          </div>

          {(fullName || email) && (
            <div className="rounded-2xl bg-slate-50 border border-slate-200 px-3.5 py-2.5 text-center">
              {fullName && (
                <p className="text-sm font-bold text-slate-900 truncate">{fullName}</p>
              )}
              {email && (
                <p className="text-xs text-slate-500 truncate">{email}</p>
              )}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="mandatory-phone-input"
                className="block text-sm font-bold text-slate-800 mb-1.5"
              >
                {dict.auth.contactPhoneRequired}
              </label>
              <div className="relative">
                <Phone className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
                <input
                  id="mandatory-phone-input"
                  type="tel"
                  required
                  autoFocus
                  autoComplete="tel"
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.target.value);
                    if (errorMsg) setErrorMsg(null);
                  }}
                  placeholder={dict.auth.phonePlaceholder}
                  className="block w-full min-h-[50px] pl-11 pr-4 py-3 border-2 border-slate-200 rounded-2xl text-base text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
                />
              </div>
            </div>

            {errorMsg && (
              <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
                {errorMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={saving}
              className="flex w-full min-h-[50px] items-center justify-center gap-2 rounded-2xl bg-emerald-700 hover:bg-emerald-800 px-4 py-3 text-base font-extrabold text-white shadow-sm transition-colors cursor-pointer disabled:opacity-60"
            >
              {saving ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <CheckCircle2 className="h-5 w-5" />
              )}
              <span>{dict.auth.phoneSave}</span>
            </button>
          </form>

          <div className="text-center pt-1">
            <button
              type="button"
              disabled={saving}
              onClick={() => void onSignOut()}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800 underline underline-offset-4 cursor-pointer disabled:opacity-50"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>{dict.auth.switchAccount}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default MandatoryPhoneModal;
