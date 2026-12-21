import type { Metadata } from "next";
import { JobLink as Link } from "@/components/jobsewa/portal-link";
import { Briefcase, CheckCircle2, MapPin, Phone, Mail, ShieldCheck } from "lucide-react";

export const metadata: Metadata = {
  title: "About Us | Job Sewa: Nepal Jobs & Hiring",
  description:
    "Learn about Job Sewa (jobsewa.org & org.jobsewa.app) — Nepal's supportive job search and hiring platform based in Kalanki, Kathmandu.",
  alternates: {
    canonical: "https://www.jobsewa.org/about",
  },
};

export default function JobSewaAboutPage() {
  return (
    <main className="min-h-screen bg-slate-50 py-10 sm:py-14 px-4">
      <div className="mx-auto max-w-4xl space-y-8">
        <header className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-10 shadow-sm">
          <div className="inline-flex items-center gap-2 rounded-full bg-blue-50 px-3.5 py-1.5 text-xs font-bold text-[#0d3056] mb-4">
            <Briefcase className="h-4 w-4 text-blue-600" />
            <span>Job Sewa Nepal · jobsewa.org</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900">
            About Job Sewa / हाम्रो बारेमा
          </h1>
          <p className="mt-4 text-sm sm:text-base leading-relaxed text-slate-700">
            <strong>Job Sewa</strong> (<code>jobsewa.org</code> &amp; Android app{" "}
            <code>org.jobsewa.app</code>) is Nepal&apos;s supportive job search and recruitment
            platform connecting job seekers with verified employers across Kathmandu, Lalitpur,
            Bhaktapur, Pokhara, Chitwan, Butwal, Biratnagar, and nationwide remote roles.
          </p>
          <p className="mt-3 text-sm sm:text-base leading-relaxed text-slate-700">
            <strong>हाम्रो उद्देश्य:</strong> नेपालभरका काम खोज्ने युवा तथा अनुभवी उम्मेदवारहरूलाई
            भरपर्दो र प्रमाणित रोजगारी अवसरहरूसँग निःशुल्क र सहज रूपमा जोड्नु हो।
          </p>
        </header>

        <section className="grid gap-5 sm:grid-cols-2">
          {[
            {
              title: "100% Free for Job Seekers",
              desc: "Browse verified full-time, part-time, fresher, and remote vacancies across Nepal with clear NPR salaries and zero third-party ads.",
            },
            {
              title: "Free Unlimited Employer Posting",
              desc: "Local businesses, offices, hotels, and HR teams can publish job openings in under 60 seconds and manage candidates directly.",
            },
            {
              title: "Privacy-First Candidate Protection",
              desc: "Candidate phone numbers and emails are never published openly on listings — protecting job seekers from spam calls.",
            },
            {
              title: "Real Kalanki Office Support",
              desc: "Need personal guidance or interview preparation? Visit or call our Kathmandu support desk in front of Napi Karyalaya, Kalanki.",
            },
          ].map((item) => (
            <div
              key={item.title}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-2"
            >
              <div className="flex items-center gap-2 font-bold text-slate-900">
                <CheckCircle2 className="h-5 w-5 text-teal-600 shrink-0" />
                <h2>{item.title}</h2>
              </div>
              <p className="text-sm text-slate-600 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </section>

        <section className="rounded-2xl border border-slate-200 bg-[#0d3056] p-6 sm:p-8 text-white space-y-4">
          <h2 className="text-xl font-bold">Kalanki Office &amp; Direct Support</h2>
          <div className="grid gap-3 sm:grid-cols-3 text-sm">
            <div className="flex items-center gap-2.5 rounded-xl bg-white/10 px-4 py-3">
              <MapPin className="h-4 w-4 text-teal-300 shrink-0" />
              <span>In front of Napi Karyalaya, Kalanki, Kathmandu</span>
            </div>
            <a
              href="tel:+9779851331644"
              className="flex items-center gap-2.5 rounded-xl bg-white/10 px-4 py-3 hover:bg-white/20 transition-colors"
            >
              <Phone className="h-4 w-4 text-teal-300 shrink-0" />
              <span className="font-semibold">+977 9851331644</span>
            </a>
            <a
              href="mailto:jobsewa1@gmail.com"
              className="flex items-center gap-2.5 rounded-xl bg-white/10 px-4 py-3 hover:bg-white/20 transition-colors"
            >
              <Mail className="h-4 w-4 text-teal-300 shrink-0" />
              <span className="font-semibold truncate">jobsewa1@gmail.com</span>
            </a>
          </div>
          <div className="pt-2 flex flex-wrap gap-4 text-xs text-blue-200">
            <Link href="/jobs/privacy-policy" className="inline-flex items-center gap-1 underline">
              <ShieldCheck className="h-3.5 w-3.5" />
              Privacy Policy
            </Link>
            <Link href="/jobs/data-deletion-policy" className="underline">
              Account &amp; Data Deletion
            </Link>
            <Link href="/jobs/faq" className="underline">
              Frequently Asked Questions
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}
