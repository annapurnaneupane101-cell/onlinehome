import React from "react";
import Link from "next/link";
import {
  TrashIcon,
  ShieldCheckIcon,
  PhoneIcon,
  EnvelopeIcon,
  ClockIcon,
} from "@heroicons/react/24/outline";
import { AccountDeletionForm } from "@/components/legal/AccountDeletionForm";

export const metadata = {
  title: "Account & Data Deletion Policy | OnlineHome Nepal & Mistri Sewa",
  description:
    "How to permanently delete your Online Home (com.org.onlinehome), Mistri Sewa (np.com.mistrisewa.app), or onlinehome.com.np account and personal data.",
  alternates: {
    canonical: "https://onlinehome.com.np/data-deletion-policy",
  },
};

export default function DataDeletionPolicyPage() {
  return (
    <main className="min-h-screen bg-slate-50 py-12 sm:py-16 px-4">
      <div className="container mx-auto max-w-4xl space-y-8">
        {/* Header */}
        <header className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-10 shadow-sm">
          <div className="inline-flex items-center gap-2 rounded-full bg-rose-50 px-3.5 py-1.5 text-xs font-bold text-rose-700 mb-4">
            <TrashIcon className="h-4 w-4" />
            <span>OnlineHome Nepal · Mistri Sewa · Job Sewa</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
            Account &amp; Data Deletion Policy / खाता तथा डाटा हटाउने नीति
          </h1>
          <p className="mt-3 text-sm sm:text-base text-slate-600">
            Last Updated: <strong>December 21, 2026</strong> · Developer:{" "}
            <strong>Ashok Neupane</strong> · Support:{" "}
            <strong>onlinehomektm@gmail.com</strong>
          </p>
          <p className="mt-4 text-sm sm:text-base text-slate-700 leading-relaxed">
            You can request permanent deletion of your <strong>Online Home</strong> (
            <code>com.org.onlinehome</code>), <strong>Mistri Sewa</strong> (
            <code>np.com.mistrisewa.app</code>), or <strong>Job Sewa</strong> (
            <code>org.jobsewa.app</code>) account and all associated personal data at any time using
            the online form below, via email, or by phone/WhatsApp.
          </p>
        </header>

        {/* Online Deletion Request Form */}
        <AccountDeletionForm defaultApp="onlinehome" supportEmail="onlinehomektm@gmail.com" />

        {/* Alternative Contact Options */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-4">
          <h2 className="text-xl font-bold text-slate-900">
            Direct Contact Options (प्रत्यक्ष सम्पर्क विकल्पहरू)
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2">
              <div className="flex items-center gap-2 font-bold text-slate-900">
                <EnvelopeIcon className="h-5 w-5 text-blue-600" />
                <span>Email Support</span>
              </div>
              <p className="text-sm text-slate-700">
                Email{" "}
                <a
                  href="mailto:onlinehomektm@gmail.com?subject=Account%20Deletion%20Request"
                  className="font-bold text-blue-700 underline underline-offset-4"
                >
                  onlinehomektm@gmail.com
                </a>{" "}
                from your registered account email stating which app account you want deleted.
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2">
              <div className="flex items-center gap-2 font-bold text-slate-900">
                <PhoneIcon className="h-5 w-5 text-emerald-600" />
                <span>Phone / WhatsApp (Kalanki Office)</span>
              </div>
              <p className="text-sm text-slate-700">
                Call or WhatsApp{" "}
                <a
                  href="tel:+9779851331644"
                  className="font-bold text-emerald-700 underline underline-offset-4"
                >
                  +977 9851331644
                </a>{" "}
                with your registered email/phone for quick identity verification.
              </p>
            </div>
          </div>
        </section>

        {/* Deleted vs Retained Breakdown */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-4">
          <div className="flex items-center gap-2.5">
            <ShieldCheckIcon className="h-6 w-6 text-blue-600" />
            <h2 className="text-xl font-bold text-slate-900">
              What Data Is Deleted &amp; Processing Timeline
            </h2>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 space-y-2">
              <h3 className="font-bold text-emerald-950">Permanently Deleted</h3>
              <ul className="list-disc pl-5 space-y-1 text-sm text-emerald-900">
                <li>Authentication account (Supabase Auth &amp; Google OAuth link)</li>
                <li>Name, email address, profile photo, and contact phone number</li>
                <li>Saved location pins, property requests, and Mistri Sewa repair requests</li>
                <li>Uploaded property photos, repair photos, or CVs</li>
                <li>Push notification tokens and saved preferences</li>
              </ul>
            </div>

            <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 space-y-2">
              <h3 className="font-bold text-amber-950">Limited Legal Retention</h3>
              <ul className="list-disc pl-5 space-y-1 text-sm text-amber-900">
                <li>
                  Completed financial or tax invoice records (if any) may be retained in minimal
                  anonymized form only as required by applicable Nepal law.
                </li>
                <li>
                  Automated database backups rotate out permanently within <strong>30 days</strong>.
                </li>
              </ul>
            </div>
          </div>

          <div className="flex items-start gap-2.5 rounded-xl bg-slate-100 p-4 text-sm text-slate-700">
            <ClockIcon className="h-5 w-5 shrink-0 text-slate-600 mt-0.5" />
            <p>
              <strong>Timeline:</strong> Requests are verified and completed within{" "}
              <strong>7 business days</strong> (and fully cleared from backups within 30 days). Read
              our full{" "}
              <Link
                href="/privacy-policy"
                className="font-bold text-blue-700 underline underline-offset-4"
              >
                Privacy Policy
              </Link>
              .
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
