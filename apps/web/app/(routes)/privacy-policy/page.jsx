import React from "react";
import Link from "next/link";
import {
  ShieldCheckIcon,
  DocumentTextIcon,
  LockClosedIcon,
  MapPinIcon,
  TrashIcon,
  PhoneIcon,
  EnvelopeIcon,
} from "@heroicons/react/24/outline";

export const metadata = {
  title: "Privacy Policy | OnlineHome Nepal & Mistri Sewa",
  description:
    "Official Privacy Policy for Online Home (com.org.onlinehome), Mistri Sewa (np.com.mistrisewa.app), and onlinehome.com.np operated by Ashok Neupane in Kathmandu, Nepal.",
  alternates: {
    canonical: "https://onlinehome.com.np/privacy-policy",
  },
};

export default function PrivacyPolicyPage() {
  return (
    <main className="min-h-screen bg-gradient-to-b from-slate-50 to-white py-12 sm:py-16 px-4">
      <div className="container mx-auto max-w-4xl space-y-8">
        {/* Header */}
        <header className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-10 shadow-sm">
          <div className="inline-flex items-center gap-2 rounded-full bg-blue-50 px-3.5 py-1.5 text-xs font-bold text-blue-800 mb-4">
            <ShieldCheckIcon className="h-4 w-4" />
            <span>OnlineHome Nepal · Mistri Sewa · onlinehome.com.np</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
            Privacy Policy / गोपनीयता नीति
          </h1>
          <p className="mt-3 text-sm sm:text-base text-slate-600">
            Effective Date: <strong>December 21, 2026</strong> · Developer:{" "}
            <strong>Ashok Neupane</strong> · Apps Covered:{" "}
            <strong>Online Home (com.org.onlinehome)</strong> &amp;{" "}
            <strong>Mistri Sewa: Nepal Home Repair (np.com.mistrisewa.app)</strong>
          </p>
          <p className="mt-4 text-sm sm:text-base text-slate-700 leading-relaxed">
            This Privacy Policy describes how <strong>OnlineHome Nepal</strong> (
            <code>onlinehome.com.np</code>), the <strong>Online Home</strong> Android app (
            <code>com.org.onlinehome</code>), and the <strong>Mistri Sewa</strong> Android app (
            <code>np.com.mistrisewa.app</code>) collect, use, store, protect, and delete user
            information. (For Job Sewa, see{" "}
            <a
              href="https://www.jobsewa.org/privacy-policy"
              className="font-semibold text-blue-700 underline underline-offset-4"
            >
              jobsewa.org/privacy-policy
            </a>
            .)
          </p>
        </header>

        {/* Sections */}
        <section className="space-y-6">
          <article className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-4">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-blue-50 p-2.5 text-blue-700">
                <DocumentTextIcon className="h-6 w-6" />
              </div>
              <h2 className="text-xl font-bold text-slate-900">
                1. Information We Collect (हामीले संकलन गर्ने जानकारी)
              </h2>
            </div>
            <p className="text-sm sm:text-base text-slate-700 leading-relaxed">
              Guests can browse properties and Mistri Sewa home repair categories without signing
              in. When you create an account, post a property listing, request a home repair
              technician, or register as a Mistri partner, we collect only the details needed to
              deliver the service:
            </p>
            <ul className="list-disc pl-5 space-y-2 text-sm sm:text-base text-slate-700 leading-relaxed">
              <li>
                <strong>Account &amp; Contact Information:</strong> Full name, email address,
                account User ID (via Email/Password or Google Sign-In powered by Supabase Auth),
                and contact phone number for property visits and technician arrival coordination.
              </li>
              <li>
                <strong>Foreground Location (When App Is In Use Only):</strong> Approximate or
                precise foreground location (<code>ACCESS_COARSE_LOCATION</code> /{" "}
                <code>ACCESS_FINE_LOCATION</code>) only when you grant permission, to show nearby
                properties and match nearby Mistri technicians. We <strong>never</strong> access
                background location (<code>ACCESS_BACKGROUND_LOCATION</code> is explicitly blocked).
              </li>
              <li>
                <strong>User-Selected Photos:</strong> Optional property listing photos or broken
                item photos you explicitly pick via the Android System Photo Picker (no broad media
                library permissions such as <code>READ_MEDIA_IMAGES</code> or{" "}
                <code>READ_MEDIA_VIDEO</code> are requested).
              </li>
              <li>
                <strong>Push Notification Token:</strong> Optional notification token (
                <code>POST_NOTIFICATIONS</code>) used strictly for booking status updates,
                technician arrival alerts, and listing updates.
              </li>
            </ul>
          </article>

          <article className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-3">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-emerald-50 p-2.5 text-emerald-700">
                <LockClosedIcon className="h-6 w-6" />
              </div>
              <h2 className="text-xl font-bold text-slate-900">
                2. Privacy Protections, Zero Ads &amp; Data Security
              </h2>
            </div>
            <ul className="list-disc pl-5 space-y-2 text-sm sm:text-base text-slate-700 leading-relaxed">
              <li>
                <strong>Property &amp; Homeowner Privacy:</strong> Landlord phone numbers (
                <code>gharbeti_number</code>) and exact addresses are restricted to vetted staff
                coordination. On Mistri Sewa, only an approximate neighborhood preview (~150m
                offset) is shown while broadcasting; your exact house pin and phone unlock only for
                the single Mistri you confirm.
              </li>
              <li>
                <strong>No Third-Party Ads or Advertising ID:</strong> Our apps contain{" "}
                <strong>zero third-party ads</strong>, explicitly block{" "}
                <code>com.google.android.gms.permission.AD_ID</code>, and never sell personal data
                to third parties.
              </li>
              <li>
                <strong>Encryption &amp; Trusted Infrastructure:</strong> All traffic is encrypted
                in transit via <strong>HTTPS / TLS</strong>. Infrastructure is operated via
                Supabase (auth, database, storage), Firebase Cloud Messaging (push alerts), and
                Vercel (hosting).
              </li>
            </ul>
          </article>

          <article className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-3">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-rose-50 p-2.5 text-rose-700">
                <TrashIcon className="h-6 w-6" />
              </div>
              <h2 className="text-xl font-bold text-slate-900">
                3. Data Retention, Account Deletion &amp; Children&apos;s Privacy
              </h2>
            </div>
            <p className="text-sm sm:text-base text-slate-700 leading-relaxed">
              You may access, update, or permanently delete your account and associated data at any
              time via our{" "}
              <Link
                href="/data-deletion-policy"
                className="font-bold text-blue-700 underline underline-offset-4 hover:text-blue-900"
              >
                Account &amp; Data Deletion Page (onlinehome.com.np/data-deletion-policy)
              </Link>
              . Verified deletion requests are completed within <strong>7 business days</strong>.
              Our services are intended for adults (18+) and we do not knowingly collect data from
              children under 13.
            </p>
          </article>

          <article className="rounded-2xl border border-blue-100 bg-blue-50/70 p-6 sm:p-8 space-y-3">
            <h2 className="text-xl font-bold text-blue-950">
              नेपाली सारांश (Nepali Privacy Summary)
            </h2>
            <p className="text-sm sm:text-base text-slate-800 leading-relaxed">
              <strong>OnlineHome Nepal (onlinehome.com.np)</strong> र{" "}
              <strong>Mistri Sewa (मिस्त्री सेवा)</strong> ले तपाईंको नाम, इमेल, फोन नम्बर, ऐच्छिक
              लोकेसन र तपाईंले छान्नुभएको फोटो केवल कोठा/घर खोजी, मिस्त्री बुकिङ र सेवा समन्वयका
              लागि मात्र प्रयोग गर्छ। हामी तेस्रो पक्षका विज्ञापन देखाउँदैनौं र तपाईंको निजी जानकारी
              कहिल्यै बिक्री वा अनधिकृत रूपमा साझा गर्दैनौं। तपाईंले जुनसुकै बेला{" "}
              <Link href="/data-deletion-policy" className="font-bold text-blue-700 underline">
                खाता र डाटा हटाउने पृष्ठ
              </Link>{" "}
              मार्फत आफ्नो खाता स्थायी रूपमा हटाउन सक्नुहुन्छ।
            </p>
          </article>

          <article className="rounded-2xl bg-slate-900 p-6 sm:p-8 text-white space-y-4">
            <h2 className="text-xl font-bold">Contact Us / सम्पर्क जानकारी</h2>
            <div className="grid gap-3 sm:grid-cols-3 text-sm">
              <a
                href="mailto:onlinehomektm@gmail.com"
                className="flex items-center gap-2.5 rounded-xl bg-white/10 px-4 py-3 hover:bg-white/20 transition-colors"
              >
                <EnvelopeIcon className="h-5 w-5 text-teal-300 shrink-0" />
                <span className="truncate font-semibold">onlinehomektm@gmail.com</span>
              </a>
              <a
                href="tel:+9779851331644"
                className="flex items-center gap-2.5 rounded-xl bg-white/10 px-4 py-3 hover:bg-white/20 transition-colors"
              >
                <PhoneIcon className="h-5 w-5 text-teal-300 shrink-0" />
                <span className="font-semibold">+977 9851331644</span>
              </a>
              <div className="flex items-center gap-2.5 rounded-xl bg-white/10 px-4 py-3">
                <MapPinIcon className="h-5 w-5 text-teal-300 shrink-0" />
                <span className="font-semibold">Kalanki, Kathmandu, Nepal</span>
              </div>
            </div>
          </article>
        </section>
      </div>
    </main>
  );
}
