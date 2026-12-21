import type { Metadata } from "next";
import { JobLink as Link } from "@/components/jobsewa/portal-link";
import { HelpCircle, Phone, Mail } from "lucide-react";

export const metadata: Metadata = {
  title: "FAQ | Job Sewa: Nepal Jobs & Hiring",
  description:
    "Frequently asked questions about finding jobs, applying free, posting vacancies, privacy, and account deletion on Job Sewa Nepal.",
  alternates: {
    canonical: "https://www.jobsewa.org/faq",
  },
};

const FAQS = [
  {
    q: "Is Job Sewa free for job seekers?",
    qNe: "के Job Sewa मा जागिर खोज्न र आवेदन दिन निःशुल्क छ?",
    a: "Yes! Browsing jobs, creating your profile, applying in 1 tap, and sending a quick job enquiry are completely free with zero ads.",
  },
  {
    q: "Do I have to log in just to see jobs?",
    qNe: "जागिर हेर्नको लागि लगइन गर्नै पर्छ?",
    a: "No. Guests can browse and filter all active vacancies across Nepal immediately without signing in. Sign in with Google or Email only when you want to apply, bookmark jobs, or post a vacancy.",
  },
  {
    q: "Is my phone number or email visible to everyone?",
    qNe: "के मेरो फोन नम्बर र इमेल सबैले देख्छन्?",
    a: "Never. Your phone number and email address are kept private and are never shown publicly on open listings.",
  },
  {
    q: "How can employers post a job vacancy?",
    qNe: "रोजगारदाताले कसरी निःशुल्क भ्याकेन्सी पोस्ट गर्ने?",
    a: "Tap Post Job in the app or visit jobsewa.org/hire, sign in, enter your job title, salary range, city, and requirements, and publish free in under 60 seconds.",
  },
  {
    q: "How do I delete my Job Sewa account and data?",
    qNe: "मेरो खाता र व्यक्तिगत डाटा कसरी हटाउने?",
    a: "Visit our Account & Data Deletion page (jobsewa.org/data-deletion-policy) or email jobsewa1@gmail.com. Verified requests are permanently processed within 7 business days.",
  },
];

export default function JobSewaFaqPage() {
  return (
    <main className="min-h-screen bg-slate-50 py-10 sm:py-14 px-4">
      <div className="mx-auto max-w-4xl space-y-8">
        <header className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-10 shadow-sm">
          <div className="inline-flex items-center gap-2 rounded-full bg-blue-50 px-3.5 py-1.5 text-xs font-bold text-[#0d3056] mb-4">
            <HelpCircle className="h-4 w-4 text-blue-600" />
            <span>Help &amp; FAQ · Job Sewa Nepal</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900">
            Frequently Asked Questions / बारम्बार सोधिने प्रश्नहरू
          </h1>
          <p className="mt-3 text-sm sm:text-base text-slate-600">
            Quick answers for job seekers and employers across Nepal using Job Sewa.
          </p>
        </header>

        <section className="space-y-4">
          {FAQS.map((item) => (
            <article
              key={item.q}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-2"
            >
              <h2 className="text-lg font-bold text-slate-900">{item.q}</h2>
              <p className="text-sm font-semibold text-[#0d3056]">{item.qNe}</p>
              <p className="text-sm sm:text-base text-slate-700 leading-relaxed pt-1">{item.a}</p>
            </article>
          ))}
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Still have a question?</h2>
            <p className="text-sm text-slate-600">
              Reach our Kalanki support team directly by phone, WhatsApp, or email.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <a
              href="tel:+9779851331644"
              className="inline-flex items-center gap-2 rounded-xl bg-[#0d3056] px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-900 transition-colors"
            >
              <Phone className="h-4 w-4" />
              +977 9851331644
            </a>
            <a
              href="mailto:jobsewa1@gmail.com"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm font-bold text-slate-800 hover:bg-slate-100 transition-colors"
            >
              <Mail className="h-4 w-4" />
              jobsewa1@gmail.com
            </a>
          </div>
        </section>

        <div className="flex flex-wrap gap-4 text-xs font-semibold text-slate-600 px-1">
          <Link href="/jobs/privacy-policy" className="underline hover:text-slate-900">
            Privacy Policy
          </Link>
          <Link href="/jobs/data-deletion-policy" className="underline hover:text-slate-900">
            Account &amp; Data Deletion
          </Link>
          <Link href="/jobs/about" className="underline hover:text-slate-900">
            About Job Sewa
          </Link>
        </div>
      </div>
    </main>
  );
}
