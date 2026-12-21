import type { Metadata } from "next";
import { JobLink as Link } from "@/components/jobsewa/portal-link";
import { ShieldCheck, Lock, Database, MapPin, Mail, Phone, Trash2, Users } from "lucide-react";

export const metadata: Metadata = {
  title: "Privacy Policy | Job Sewa: Nepal Jobs & Hiring",
  description:
    "Official Privacy Policy for Job Sewa: Nepal Jobs & Hiring (Android app org.jobsewa.app and jobsewa.org) operated by Ashok Neupane in Kathmandu, Nepal.",
  alternates: {
    canonical: "https://www.jobsewa.org/privacy-policy",
  },
};

export default function JobSewaPrivacyPolicyPage() {
  return (
    <main className="min-h-screen bg-slate-50 py-10 sm:py-14 px-4">
      <div className="mx-auto max-w-4xl space-y-8">
        {/* Header Card */}
        <header className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-10 shadow-sm">
          <div className="inline-flex items-center gap-2 rounded-full bg-blue-50 px-3.5 py-1.5 text-xs font-bold text-[#0d3056] mb-4">
            <ShieldCheck className="h-4 w-4 text-blue-600" />
            <span>Job Sewa: Nepal Jobs &amp; Hiring (org.jobsewa.app)</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900">
            Privacy Policy / गोपनीयता नीति
          </h1>
          <p className="mt-3 text-sm sm:text-base leading-relaxed text-slate-600">
            Effective Date: <strong>December 21, 2026</strong> · Developer:{" "}
            <strong>Ashok Neupane</strong> · Website:{" "}
            <strong>https://www.jobsewa.org</strong> · Android Package:{" "}
            <strong>org.jobsewa.app</strong>
          </p>
          <p className="mt-4 text-sm sm:text-base leading-relaxed text-slate-700">
            This Privacy Policy explains how <strong>Job Sewa: Nepal Jobs &amp; Hiring</strong>{" "}
            (&ldquo;Job Sewa&rdquo;, &ldquo;we&rdquo;, &ldquo;our&rdquo;, or &ldquo;us&rdquo;)
            accesses, collects, uses, stores, protects, and deletes personal information when you
            use our Android mobile application (<code>org.jobsewa.app</code>) and website (
            <code>jobsewa.org</code>). By using Job Sewa, you agree to the practices described
            below.
          </p>
        </header>

        {/* Core Policy Sections */}
        <section className="grid gap-6">
          {/* 1. Data We Collect */}
          <article className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                <Database className="h-5 w-5" />
              </div>
              <h2 className="text-xl font-bold text-slate-900">
                1. Information We Collect (हामीले संकलन गर्ने जानकारी)
              </h2>
            </div>
            <p className="text-sm sm:text-base text-slate-700 leading-relaxed">
              You can browse public job listings on Job Sewa as a guest without creating an
              account. When you sign in, apply for a job, submit a free job enquiry, or post a
              vacancy as an employer, we collect only the data necessary to operate those features:
            </p>
            <ul className="list-disc pl-5 space-y-2 text-sm sm:text-base text-slate-700 leading-relaxed">
              <li>
                <strong>Account &amp; Profile Information:</strong> Full name, email address,
                account User ID (when signing in via Email/Password or Google Sign-In), and your
                optional contact phone number for interview scheduling and Kalanki office
                coordination.
              </li>
              <li>
                <strong>Job Seeker Applications &amp; Files:</strong> Optional CV/resume files
                (PDF or image selected by you), preferred job roles, city, saved job bookmarks,
                free job enquiry messages, and application status history.
              </li>
              <li>
                <strong>Employer Listings:</strong> Company name, vacancy title, description,
                salary range, work type, and hiring contact details submitted when posting jobs.
              </li>
              <li>
                <strong>Optional Approximate Location (<code>ACCESS_COARSE_LOCATION</code>):</strong>{" "}
                Only if you choose to tap &ldquo;Detect City&rdquo; while the app is open, we read
                your approximate city-level location to highlight nearby jobs in Nepal. You can
                also pick your city manually at any time. We <strong>never</strong> access precise
                GPS location or background location in Job Sewa.
              </li>
              <li>
                <strong>Device Push Notification Token (<code>POST_NOTIFICATIONS</code>):</strong>{" "}
                Optional push notification token (via Firebase Cloud Messaging / Expo) used solely
                to notify you about application updates and relevant job alerts.
              </li>
              <li>
                <strong>Service Records:</strong> Optional records of employer service requests or
                verification status if an employer chooses direct candidate contact unlock via our
                website or Kalanki office.
              </li>
            </ul>
          </article>

          {/* 2. How We Use Information */}
          <article className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                <Users className="h-5 w-5" />
              </div>
              <h2 className="text-xl font-bold text-slate-900">
                2. How We Use Your Information &amp; Contact Privacy
              </h2>
            </div>
            <ul className="list-disc pl-5 space-y-2 text-sm sm:text-base text-slate-700 leading-relaxed">
              <li>Authenticate your account securely and sync your profile across web and mobile.</li>
              <li>Match job seekers with verified full-time, part-time, contract, and remote vacancies in Nepal.</li>
              <li>Allow employers to publish vacancies, review applications, and schedule interviews.</li>
              <li>Respond to direct job enquiries, support messages, and feedback submitted to our Kalanki, Kathmandu office.</li>
              <li>
                <strong>Strict Contact Privacy Gate:</strong> Job seeker phone numbers and email
                addresses are <strong>never displayed publicly</strong> on open listings. Applicant
                contact details remain masked for employers unless explicitly authorized/unlocked
                for that vacancy or coordinated through our vetted Kalanki placement staff.
              </li>
            </ul>
          </article>

          {/* 3. No Ads, No Selling Data, Processors */}
          <article className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                <Lock className="h-5 w-5" />
              </div>
              <h2 className="text-xl font-bold text-slate-900">
                3. Data Sharing, Zero Ads &amp; Security (डाटा सुरक्षा)
              </h2>
            </div>
            <ul className="list-disc pl-5 space-y-2 text-sm sm:text-base text-slate-700 leading-relaxed">
              <li>
                <strong>No Third-Party Ads or Data Selling:</strong> Job Sewa contains{" "}
                <strong>zero third-party advertisements</strong> and does <strong>not</strong> sell,
                rent, or trade your personal information to data brokers or advertisers.
              </li>
              <li>
                <strong>Trusted Infrastructure Providers:</strong> We use industry-standard cloud
                processors strictly to operate the service: <strong>Supabase</strong>{" "}
                (authentication, PostgreSQL database, encrypted file storage),{" "}
                <strong>Google Sign-In &amp; Firebase Cloud Messaging</strong> (optional OAuth
                sign-in and push notifications), and <strong>Vercel</strong> (API and web hosting).
              </li>
              <li>
                <strong>Encryption in Transit:</strong> All communication between the Job Sewa
                Android app, website, and backend servers is encrypted in transit using{" "}
                <strong>HTTPS / TLS</strong>. Authentication tokens on mobile are stored in
                encrypted device storage.
              </li>
            </ul>
          </article>

          {/* 4. Retention & Account Deletion */}
          <article className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-50 text-rose-700">
                <Trash2 className="h-5 w-5" />
              </div>
              <h2 className="text-xl font-bold text-slate-900">
                4. Data Retention, Your Rights &amp; Account Deletion
              </h2>
            </div>
            <p className="text-sm sm:text-base text-slate-700 leading-relaxed">
              We retain your account information only for as long as your account remains active or
              as needed to provide job placement and employer services. You have the right to
              access, update, export, or permanently delete your account and personal data at any
              time.
            </p>
            <p className="text-sm sm:text-base text-slate-700 leading-relaxed">
              To request permanent account and data deletion, visit our dedicated{" "}
              <Link
                href="/jobs/data-deletion-policy"
                className="font-bold text-blue-700 underline underline-offset-4 hover:text-blue-900"
              >
                Account &amp; Data Deletion Page (jobsewa.org/data-deletion-policy)
              </Link>{" "}
              or email{" "}
              <a
                href="mailto:jobsewa1@gmail.com"
                className="font-bold text-blue-700 underline underline-offset-4"
              >
                jobsewa1@gmail.com
              </a>
              . Requests are verified and completed within <strong>7 business days</strong>.
            </p>
          </article>

          {/* 5. Children's Privacy & Updates */}
          <article className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-3">
            <h2 className="text-xl font-bold text-slate-900">
              5. Children&apos;s Privacy &amp; Policy Changes
            </h2>
            <p className="text-sm sm:text-base text-slate-700 leading-relaxed">
              Job Sewa is intended for users aged <strong>13 and older</strong>. We do not
              knowingly collect personal information from children under 13. If you believe a child
              under 13 has provided personal information, please contact us immediately at{" "}
              <code>jobsewa1@gmail.com</code> so we can delete it promptly. We may update this
              Privacy Policy from time to time and will post the updated effective date on this
              page.
            </p>
          </article>

          {/* 6. Nepali Summary */}
          <article className="rounded-2xl border border-blue-100 bg-blue-50/70 p-6 sm:p-8 space-y-3">
            <h2 className="text-xl font-bold text-[#0d3056]">
              नेपाली सारांश (Nepali Privacy Summary)
            </h2>
            <p className="text-sm sm:text-base text-slate-800 leading-relaxed">
              <strong>Job Sewa (jobsewa.org / org.jobsewa.app)</strong> ले तपाईंको नाम, इमेल,
              फोन नम्बर, ऐच्छिक बायोडाटा (CV) र ऐच्छिक शहर लोकेसन केवल रोजगारी खोज्न, आवेदन दिन र
              रोजगारदातासँग सम्पर्क समन्वय गर्न मात्र प्रयोग गर्छ। हामी तेस्रो पक्षका विज्ञापन
              देखाउँदैनौं र तपाईंको व्यक्तिगत जानकारी कहिल्यै बिक्री वा अनधिकृत रूपमा साझा गर्दैनौं।
              तपाईंको सबै डाटा HTTPS/TLS मार्फत सुरक्षित रहन्छ र तपाईंले जुनसुकै बेला आफ्नो खाता र
              व्यक्तिगत डाटा हटाउन अनुरोध गर्न सक्नुहुन्छ।
            </p>
          </article>

          {/* 7. Contact Box */}
          <article className="rounded-2xl border border-slate-200 bg-[#0d3056] p-6 sm:p-8 text-white space-y-4">
            <h2 className="text-xl font-bold">Contact Us / सम्पर्क जानकारी</h2>
            <p className="text-sm text-blue-100 leading-relaxed">
              If you have any questions about this Privacy Policy or how your data is handled in{" "}
              <strong>Job Sewa: Nepal Jobs &amp; Hiring (org.jobsewa.app)</strong>, reach us anytime:
            </p>
            <div className="grid gap-3 sm:grid-cols-3 text-sm">
              <a
                href="mailto:jobsewa1@gmail.com"
                className="flex items-center gap-2.5 rounded-xl bg-white/10 px-4 py-3 hover:bg-white/20 transition-colors"
              >
                <Mail className="h-4 w-4 text-teal-300 shrink-0" />
                <span className="truncate font-semibold">jobsewa1@gmail.com</span>
              </a>
              <a
                href="tel:+9779851331644"
                className="flex items-center gap-2.5 rounded-xl bg-white/10 px-4 py-3 hover:bg-white/20 transition-colors"
              >
                <Phone className="h-4 w-4 text-teal-300 shrink-0" />
                <span className="font-semibold">+977 9851331644</span>
              </a>
              <div className="flex items-center gap-2.5 rounded-xl bg-white/10 px-4 py-3">
                <MapPin className="h-4 w-4 text-teal-300 shrink-0" />
                <span className="font-semibold">Kalanki, Kathmandu, Nepal</span>
              </div>
            </div>
          </article>
        </section>
      </div>
    </main>
  );
}
