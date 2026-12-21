import type { Metadata } from "next";
import { JobLink as Link } from "@/components/jobsewa/portal-link";
import { Mail, MessageCircle, ShieldCheck, Trash2, Clock } from "lucide-react";
import { AccountDeletionForm } from "@/components/legal/AccountDeletionForm";

export const metadata: Metadata = {
  title: "Account & Data Deletion Policy | Job Sewa: Nepal Jobs & Hiring",
  description:
    "How to permanently delete your Job Sewa (org.jobsewa.app / jobsewa.org) account and associated personal data.",
  alternates: {
    canonical: "https://www.jobsewa.org/data-deletion-policy",
  },
};

export default function JobSewaDataDeletionPage() {
  return (
    <main className="min-h-screen bg-slate-50 py-10 sm:py-14 px-4">
      <div className="mx-auto max-w-4xl space-y-8">
        {/* Header */}
        <header className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-10 shadow-sm">
          <div className="inline-flex items-center gap-2 rounded-full bg-rose-50 px-3.5 py-1.5 text-xs font-bold text-rose-700 mb-4">
            <Trash2 className="h-4 w-4" />
            <span>Job Sewa: Nepal Jobs &amp; Hiring (org.jobsewa.app)</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900">
            Account &amp; Data Deletion Policy / खाता तथा डाटा हटाउने नीति
          </h1>
          <p className="mt-3 text-sm sm:text-base text-slate-600">
            Last Updated: <strong>December 21, 2026</strong> · Developer:{" "}
            <strong>Ashok Neupane</strong> · Support:{" "}
            <strong>jobsewa1@gmail.com</strong>
          </p>
          <p className="mt-4 text-sm sm:text-base leading-relaxed text-slate-700">
            You have full control over your <strong>Job Sewa</strong> account and personal data.
            Follow any of the options below to permanently delete your account or request deletion
            of specific uploaded data (such as your CV/resume or job enquiries) without needing to
            keep the app installed.
          </p>
        </header>

        {/* Online Deletion Request Form */}
        <AccountDeletionForm defaultApp="jobsewa" supportEmail="jobsewa1@gmail.com" />

        {/* Step-by-Step Alternative Methods */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-5">
          <h2 className="text-xl font-bold text-slate-900">
            Other Ways to Request Deletion (अन्य माध्यमहरू)
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2">
              <div className="flex items-center gap-2 font-bold text-slate-900">
                <Mail className="h-4 w-4 text-blue-600" />
                <span>Option 1: Email Support</span>
              </div>
              <p className="text-sm text-slate-700 leading-relaxed">
                Send an email from your registered email address to{" "}
                <a
                  href="mailto:jobsewa1@gmail.com?subject=Job%20Sewa%20Account%20Deletion%20Request"
                  className="font-bold text-blue-700 underline underline-offset-4"
                >
                  jobsewa1@gmail.com
                </a>{" "}
                with subject <strong>&ldquo;Job Sewa Account Deletion Request&rdquo;</strong>.
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2">
              <div className="flex items-center gap-2 font-bold text-slate-900">
                <MessageCircle className="h-4 w-4 text-emerald-600" />
                <span>Option 2: Phone / WhatsApp</span>
              </div>
              <p className="text-sm text-slate-700 leading-relaxed">
                Call or WhatsApp our Kalanki support desk at{" "}
                <a
                  href="tel:+9779851331644"
                  className="font-bold text-emerald-700 underline underline-offset-4"
                >
                  +977 9851331644
                </a>{" "}
                and share your registered email address for quick identity verification.
              </p>
            </div>
          </div>
          <p className="text-sm text-slate-600">
            <strong>In-App Access:</strong> Inside the Job Sewa Android app, open the{" "}
            <strong>Account (Profile)</strong> tab → <strong>Privacy &amp; Legal</strong> →{" "}
            <strong>Request Account &amp; Data Deletion</strong> to reach this page directly.
          </p>
        </section>

        {/* What Data Is Deleted vs Retained */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-4">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-5 w-5 text-blue-600" />
            <h2 className="text-xl font-bold text-slate-900">
              Data Deleted &amp; Retention Timeline
            </h2>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 space-y-2">
              <h3 className="font-bold text-emerald-950">Permanently Deleted Data</h3>
              <ul className="list-disc pl-5 space-y-1 text-sm text-emerald-900">
                <li>Authentication account (Supabase Auth / Google login link)</li>
                <li>Name, email address, profile photo, and contact phone number</li>
                <li>Uploaded CVs / resumes and job seeker profile details</li>
                <li>Saved job bookmarks, job applications, and free job enquiries</li>
                <li>Push notification tokens and saved city preferences</li>
              </ul>
            </div>

            <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 space-y-2">
              <h3 className="font-bold text-amber-950">Limited Legal Retention (If Applicable)</h3>
              <ul className="list-disc pl-5 space-y-1 text-sm text-amber-900">
                <li>
                  If an employer completed a paid service transaction, minimal accounting/invoice
                  records required by Nepal tax law may be retained in anonymized form for the
                  statutory period.
                </li>
                <li>
                  Standard database backups rotate out automatically within{" "}
                  <strong>30 days</strong>.
                </li>
              </ul>
            </div>
          </div>

          <div className="flex items-start gap-2.5 rounded-xl bg-slate-100 p-4 text-sm text-slate-700">
            <Clock className="h-5 w-5 shrink-0 text-slate-600 mt-0.5" />
            <p>
              <strong>Processing Time:</strong> Account deletion requests are verified and removed
              from active systems within <strong>7 business days</strong> (and fully purged from
              backups within 30 days). See our full{" "}
              <Link
                href="/jobs/privacy-policy"
                className="font-bold text-blue-700 underline underline-offset-4"
              >
                Privacy Policy
              </Link>{" "}
              for details.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
