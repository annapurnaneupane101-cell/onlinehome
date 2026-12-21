"use client";

import React, { useState } from "react";
import { CheckCircle2, Loader2, ShieldAlert, Trash2 } from "lucide-react";

type AppChoice = "jobsewa" | "onlinehome" | "mistrisewa" | "all";

const APP_LABELS: Record<AppChoice, string> = {
  jobsewa: "Job Sewa (org.jobsewa.app / jobsewa.org)",
  onlinehome: "Online Home (com.org.onlinehome / onlinehome.com.np)",
  mistrisewa: "Mistri Sewa (np.com.mistrisewa.app)",
  all: "All OnlineHome / Job Sewa / Mistri Sewa Accounts",
};

export function AccountDeletionForm({
  defaultApp = "jobsewa",
  supportEmail = "jobsewa1@gmail.com",
}: {
  defaultApp?: AppChoice;
  supportEmail?: string;
}) {
  const [fullName, setFullName] = useState("");
  const [accountEmail, setAccountEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [selectedApp, setSelectedApp] = useState<AppChoice>(defaultApp);
  const [details, setDetails] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [referenceId, setReferenceId] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanName = fullName.trim();
    const cleanEmail = accountEmail.trim();
    const cleanPhone = phone.trim();

    if (cleanName.length < 2) {
      setError("Please enter your full name (at least 2 characters).");
      return;
    }
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError("Please enter the valid email address linked to your account.");
      return;
    }
    if (cleanPhone.replace(/\D/g, "").length < 7) {
      setError("Please enter a valid contact phone number for verification.");
      return;
    }

    setSubmitting(true);
    try {
      const message = [
        "[ACCOUNT & DATA DELETION REQUEST]",
        `App: ${APP_LABELS[selectedApp]}`,
        `Registered Email: ${cleanEmail}`,
        `Contact Phone: ${cleanPhone}`,
        details.trim() ? `Notes: ${details.trim()}` : "Request: Permanently delete my account and associated personal data.",
      ].join("\n");

      const res = await fetch("/api/v1/support/whatsapp-lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: cleanName,
          phoneNumber: cleanPhone,
          source: `account_deletion_${selectedApp}`,
          message,
        }),
      });

      const json = (await res.json().catch(() => null)) as {
        ok?: boolean;
        data?: { id?: number | string };
        error?: { message?: string };
      } | null;

      if (!res.ok || !json?.ok) {
        throw new Error(
          json?.error?.message ||
            `Could not submit request right now. Please email ${supportEmail} directly.`,
        );
      }

      setReferenceId(String(json.data?.id ?? "SUBMITTED"));
      setFullName("");
      setAccountEmail("");
      setPhone("");
      setDetails("");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : `Could not submit request right now. Please email ${supportEmail}.`,
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (referenceId) {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-emerald-950">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="h-6 w-6 shrink-0 text-emerald-600 mt-0.5" />
          <div className="space-y-2">
            <h3 className="text-lg font-bold">
              Account Deletion Request Received (Ref #{referenceId})
            </h3>
            <p className="text-sm leading-relaxed text-emerald-900">
              Your account and personal data deletion request has been logged with our support
              team. We verify ownership and complete permanent deletion within{" "}
              <strong>7 business days</strong> (maximum 30 days). You will receive confirmation at
              your registered email or phone.
            </p>
            <p className="text-xs text-emerald-800">
              तपाईंको खाता र व्यक्तिगत डाटा हटाउने अनुरोध सफलतापूर्वक दर्ता भएको छ (Ref #{referenceId})।
              हाम्रो टोलीले ७ कार्यदिन भित्र तपाईंको खाता स्थायी रूपमा हटाउनेछ।
            </p>
            <button
              type="button"
              onClick={() => setReferenceId(null)}
              className="mt-2 inline-flex items-center text-xs font-semibold text-emerald-700 underline underline-offset-4 hover:text-emerald-900 cursor-pointer"
            >
              Submit another request
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-rose-200 bg-white p-6 shadow-sm space-y-4"
    >
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-600">
          <Trash2 className="h-5 w-5" />
        </div>
        <div>
          <h3 className="text-lg font-bold text-slate-900">
            Online Account &amp; Data Deletion Request Form
          </h3>
          <p className="text-sm text-slate-600">
            खाता र व्यक्तिगत डाटा स्थायी रूपमा हटाउन तलको फारम भर्नुहोस् (Processed within 7 business
            days).
          </p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="del-fullname"
            className="block text-xs font-bold uppercase tracking-wide text-slate-700 mb-1.5"
          >
            Full Name *
          </label>
          <input
            id="del-fullname"
            type="text"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="e.g., Ram Sharma"
            className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="del-email"
            className="block text-xs font-bold uppercase tracking-wide text-slate-700 mb-1.5"
          >
            Registered Account Email *
          </label>
          <input
            id="del-email"
            type="email"
            required
            value={accountEmail}
            onChange={(e) => setAccountEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="del-phone"
            className="block text-xs font-bold uppercase tracking-wide text-slate-700 mb-1.5"
          >
            Phone Number (for verification) *
          </label>
          <input
            id="del-phone"
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+977 98XXXXXXXX"
            className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="del-app"
            className="block text-xs font-bold uppercase tracking-wide text-slate-700 mb-1.5"
          >
            App / Service *
          </label>
          <select
            id="del-app"
            value={selectedApp}
            onChange={(e) => setSelectedApp(e.target.value as AppChoice)}
            className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
          >
            <option value="jobsewa">{APP_LABELS.jobsewa}</option>
            <option value="onlinehome">{APP_LABELS.onlinehome}</option>
            <option value="mistrisewa">{APP_LABELS.mistrisewa}</option>
            <option value="all">{APP_LABELS.all}</option>
          </select>
        </div>
      </div>

      <div>
        <label
          htmlFor="del-notes"
          className="block text-xs font-bold uppercase tracking-wide text-slate-700 mb-1.5"
        >
          Additional Details (Optional)
        </label>
        <textarea
          id="del-notes"
          rows={3}
          value={details}
          onChange={(e) => setDetails(e.target.value)}
          placeholder="Specify whether you want full account deletion or removal of specific uploaded files (e.g., CV/resume or listing photos)."
          className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
        />
      </div>

      {error ? (
        <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
          <ShieldAlert className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      ) : null}

      <button
        type="submit"
        disabled={submitting}
        className="inline-flex items-center justify-center gap-2 rounded-xl bg-rose-600 px-5 py-3 text-sm font-bold text-white shadow-sm hover:bg-rose-700 disabled:opacity-60 transition-colors cursor-pointer"
      >
        {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
        <span>{submitting ? "Submitting Request..." : "Submit Account & Data Deletion Request"}</span>
      </button>
    </form>
  );
}
