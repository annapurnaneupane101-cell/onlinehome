"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Phone, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/jobsewa/ui/dialog";
import { Input } from "@/components/jobsewa/ui/input";
import { Button } from "@/components/jobsewa/ui/button";
import { saveUserPhoneNumberAction } from "@/actions/auth";

interface PhoneOnboardingModalProps {
  user: {
    id: number;
    name: string;
    phoneNumber?: string | null;
  } | null;
}

const CALLER_STORAGE_KEY = "jobsewa_wa_caller_v1";

export function PhoneOnboardingModal({ user }: PhoneOnboardingModalProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [phone, setPhone] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const needsPhone = Boolean(user && !user.phoneNumber?.trim());

  useEffect(() => {
    if (!user || !needsPhone) {
      setOpen(false);
      return;
    }

    try {
      const snoozedKey = `jobsewa_phone_snoozed_${user.id}`;
      if (window.sessionStorage.getItem(snoozedKey) === "1") {
        return;
      }

      const cachedRaw = window.localStorage.getItem(CALLER_STORAGE_KEY);
      if (cachedRaw) {
        const cached = JSON.parse(cachedRaw) as { phoneNumber?: string };
        if (cached?.phoneNumber) setPhone(cached.phoneNumber);
      }
    } catch {
      // Ignore storage errors
    }

    setOpen(true);
  }, [user, needsPhone]);

  if (!user || !needsPhone) return null;

  const handleSnooze = () => {
    try {
      window.sessionStorage.setItem(`jobsewa_phone_snoozed_${user.id}`, "1");
    } catch {
      // Ignore
    }
    setOpen(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;

    const cleanPhone = phone.trim();
    const digits = cleanPhone.replace(/\D/g, "");
    if (digits.length < 7 || digits.length > 15) {
      setErrorMsg("Please enter a valid mobile number (e.g. 9851331644).");
      return;
    }

    setErrorMsg(null);
    setSaving(true);
    try {
      const res = await saveUserPhoneNumberAction(cleanPhone);
      if (!res.success) {
        setErrorMsg(res.message || "Could not save mobile number.");
        return;
      }

      try {
        window.localStorage.setItem(
          CALLER_STORAGE_KEY,
          JSON.stringify({ name: user.name, phoneNumber: cleanPhone })
        );
      } catch {
        // Ignore
      }

      toast.success("Mobile number saved! You are ready for jobs & live chat.");
      setOpen(false);
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) handleSnooze();
      }}
    >
      <DialogContent className="w-[calc(100vw-1.5rem)] max-w-[430px] sm:max-w-md rounded-2xl border border-blue-200/90 bg-white p-4 sm:p-6 shadow-2xl">
        <DialogHeader className="text-left pr-6">
          <div className="mb-1.5 flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#0d3056] text-white shadow-md">
              <Phone className="h-5 w-5" />
            </div>
            <DialogTitle className="text-lg sm:text-xl font-extrabold text-slate-900 leading-snug">
              Complete Your Profile
            </DialogTitle>
          </div>
          <DialogDescription className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            Welcome, <strong className="text-slate-900">{user.name}</strong>! Add
            your Mobile / WhatsApp number so Job Sewa &amp; employers can call or
            message you about interviews and live chat.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-3.5 mt-1">
          <div className="space-y-1.5">
            <label
              htmlFor="onboarding-phone-input"
              className="text-xs sm:text-sm font-bold text-slate-800 flex items-center gap-1.5"
            >
              <Phone className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              <span>Mobile / WhatsApp Number</span>{" "}
              <span className="text-red-500">*</span>
            </label>
            <Input
              id="onboarding-phone-input"
              type="tel"
              required
              autoFocus
              placeholder="e.g. 9851331644"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full h-11 text-base"
            />
          </div>

          {errorMsg && (
            <p className="text-xs sm:text-sm font-semibold text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              {errorMsg}
            </p>
          )}

          <div className="flex items-start gap-2 rounded-xl bg-emerald-50/80 border border-emerald-200/70 px-3 py-2 text-[11px] sm:text-xs text-emerald-950">
            <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
            <span>
              Your account is already signed in. Adding your number unlocks
              1-click Live Chat &amp; Direct Call updates.
            </span>
          </div>

          <Button
            type="submit"
            disabled={saving}
            className="w-full h-11 rounded-xl bg-[#046c2a] hover:bg-[#1b7a37] text-white font-extrabold text-sm flex items-center justify-center gap-2 shadow-md cursor-pointer"
          >
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{saving ? "Saving..." : "Save Mobile Number & Continue"}</span>
          </Button>

          <button
            type="button"
            onClick={handleSnooze}
            className="w-full text-center text-xs font-semibold text-slate-500 hover:text-slate-700 py-1 cursor-pointer"
          >
            Skip for now
          </button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
