"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Briefcase,
  Building2,
  CheckCircle2,
  Loader2,
  MapPin,
  Phone,
  Mail,
  User,
  Wallet,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { submitEmployerOnboardingJobAction } from "@/actions/agency";
import { switchUserRoleAction } from "@/actions/auth";
import { useJobPath } from "@/components/jobsewa/portal-link";
import { FreeOsmLocationPicker } from "@/components/FreeOsmLocationPicker";

interface EmployerOnboardingFormProps {
  defaultName?: string;
  defaultEmail?: string;
  defaultPhone?: string;
  unlockFeeNpr?: number;
}

const SAVED_EMPLOYER_PROFILE_KEY = "jobsewa_saved_employer_info";

export function EmployerOnboardingForm({
  defaultName = "",
  defaultEmail = "",
  defaultPhone = "",
}: EmployerOnboardingFormProps) {
  const router = useRouter();
  const jp = useJobPath();
  const [isPending, startTransition] = useTransition();

  const [companyName, setCompanyName] = useState(defaultName);
  const [contactName, setContactName] = useState(defaultName);
  const [email, setEmail] = useState(defaultEmail);
  const [phoneNumber, setPhoneNumber] = useState(defaultPhone);
  const [title, setTitle] = useState("");
  const [openings, setOpenings] = useState("1");
  const [minSalary, setMinSalary] = useState("");
  const [maxSalary, setMaxSalary] = useState("");
  const [location, setLocation] = useState("Kathmandu, Nepal");
  const [businessCoords, setBusinessCoords] = useState<{
    lat: number;
    lng: number;
  } | null>(null);
  const [jobType, setJobType] = useState("full-time");
  const [description, setDescription] = useState("");

  // Pre-fill from previous session or localStorage if user logged in or posted before
  useEffect(() => {
    if (defaultName && !contactName) setContactName(defaultName);
    if (defaultName && !companyName) setCompanyName(defaultName);
    if (defaultEmail && !email) setEmail(defaultEmail);
    if (defaultPhone && !phoneNumber) setPhoneNumber(defaultPhone);

    if (typeof window !== "undefined") {
      try {
        const raw = window.localStorage.getItem(SAVED_EMPLOYER_PROFILE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as {
            companyName?: string;
            contactName?: string;
            email?: string;
            phoneNumber?: string;
          };
          if (!defaultName && parsed.companyName) setCompanyName(parsed.companyName);
          if (!defaultName && parsed.contactName) setContactName(parsed.contactName);
          if (!defaultEmail && parsed.email) setEmail(parsed.email);
          if (!defaultPhone && parsed.phoneNumber) setPhoneNumber(parsed.phoneNumber);
        }
      } catch {
        // Ignore storage error
      }
    }
  }, [defaultName, defaultEmail, defaultPhone]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!phoneNumber.trim() || !title.trim()) {
      toast.error("Please fill in your Mobile / WhatsApp Number and Job Title.");
      return;
    }

    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(
          SAVED_EMPLOYER_PROFILE_KEY,
          JSON.stringify({
            companyName: companyName.trim(),
            contactName: contactName.trim(),
            email: email.trim(),
            phoneNumber: phoneNumber.trim(),
          })
        );
      } catch {
        // Ignore storage error
      }
    }

    startTransition(async () => {
      const res = await submitEmployerOnboardingJobAction({
        companyName,
        contactName: contactName || companyName,
        email,
        phoneNumber,
        title,
        openings,
        minSalary,
        maxSalary,
        location,
        exactAddress: location,
        exactLat: businessCoords?.lat ?? null,
        exactLng: businessCoords?.lng ?? null,
        jobType,
        description,
      });

      if (res.status === "SUCCESS") {
        toast.success(
          "Thank you for posting! Appropriately trained staff will come to serve your business and make profit for it."
        );
        router.push(
          jp(
            `/jobs?justPosted=${res.jobId || 1}&title=${encodeURIComponent(
              title.trim()
            )}`
          )
        );
        router.refresh();
      } else {
        toast.error(res.message || "Failed to submit job vacancy.");
      }
    });
  };

  const handleSwitchToEmployee = () => {
    startTransition(async () => {
      await switchUserRoleAction("applicant");
      router.push(jp("/jobs"));
      router.refresh();
    });
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
      {/* Left Short & Sweet Value Proposition (Only 2 Steps — No Rs. 1,000 Mention Here) */}
      <div className="lg:col-span-5 space-y-4">
        <div className="rounded-3xl bg-gradient-to-br from-[#0d3056] via-[#134074] to-[#1e3a8a] p-6 sm:p-7 text-white shadow-xl">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-400/20 border border-emerald-300/30 px-3 py-1 text-xs font-bold text-emerald-200">
            <Sparkles className="h-3.5 w-3.5" />
            100% Free Job Posting
          </span>

          <h1 className="mt-3.5 text-2xl sm:text-3xl font-extrabold leading-tight">
            Get the Most Appropriate Staff for Your Business — Post Free!
          </h1>

          <p className="mt-2.5 text-sm text-blue-100 leading-relaxed">
            Post your job vacancy <strong>100% free</strong>. Our Kalanki,
            Kathmandu team screens and connects verified staff with your business.
          </p>

          <div className="mt-5 space-y-3.5 border-t border-white/15 pt-4 text-sm">
            <div className="flex items-start gap-3">
              <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-300">
                <CheckCircle2 className="h-4 w-4" />
              </div>
              <div>
                <p className="font-bold text-white">
                  Step 1: Post Job Vacancy for FREE
                </p>
                <p className="text-xs text-blue-100/90 mt-0.5">
                  Just enter your phone number &amp; job title—your vacancy goes
                  live immediately.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-300">
                <CheckCircle2 className="h-4 w-4" />
              </div>
              <div>
                <p className="font-bold text-white">
                  Step 2: Free Agency Training &amp; Selection
                </p>
                <p className="text-xs text-blue-100/90 mt-0.5">
                  We call applicants to our Kalanki office, train them for your
                  role, and send selected employees to you.
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-bold text-slate-900">
              Looking for a job instead?
            </p>
            <p className="text-xs text-slate-600">
              Switch to Employee mode in 1 click to find jobs.
            </p>
          </div>
          <button
            type="button"
            onClick={handleSwitchToEmployee}
            disabled={isPending}
            className="shrink-0 rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs font-bold text-blue-700 hover:bg-blue-100 transition-colors cursor-pointer"
          >
            Switch to Employee
          </button>
        </div>
      </div>

      {/* Right Standard Form: Only Phone & Job Title Mandatory */}
      <form
        onSubmit={handleSubmit}
        className="lg:col-span-7 rounded-3xl border border-slate-200 bg-white p-5 sm:p-7 shadow-xl space-y-4"
      >
        <div className="border-b border-slate-100 pb-3">
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">
            Post Your Job Vacancy (100% Free)
          </h2>
          <p className="mt-0.5 text-xs sm:text-sm text-slate-600">
            Only <strong>Mobile Number</strong> and <strong>Job Title</strong>{" "}
            are required. Other fields are optional.
          </p>
        </div>

        {/* Top Row: Mandatory Fields First so Employers Never Get Bored */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-900">
              <Phone className="h-3.5 w-3.5 text-emerald-600" />
              Mobile / WhatsApp Number <span className="text-rose-600">*</span>
            </label>
            <input
              type="tel"
              required
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              placeholder="e.g. 9851XXXXXX"
              className="w-full rounded-xl border-2 border-emerald-200 bg-emerald-50/20 px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-900">
              <Briefcase className="h-3.5 w-3.5 text-[#d32f2f]" />
              Job Title / Position Needed <span className="text-rose-600">*</span>
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Accountant, Receptionist, Sales"
              className="w-full rounded-xl border-2 border-rose-200 bg-rose-50/20 px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:border-[#d32f2f] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        {/* Optional Standard Fields */}
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 pt-1">
          <div>
            <label className="mb-1 flex items-center gap-1.5 text-xs font-bold text-slate-600">
              <Building2 className="h-3.5 w-3.5 text-blue-600" />
              Company / Business Name (Optional)
            </label>
            <input
              type="text"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="e.g. Himalayan Mart Pvt. Ltd."
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 flex items-center gap-1.5 text-xs font-bold text-slate-600">
              <User className="h-3.5 w-3.5 text-blue-600" />
              Your Full Name (Optional)
            </label>
            <input
              type="text"
              value={contactName}
              onChange={(e) => setContactName(e.target.value)}
              placeholder="e.g. Ramesh Sharma"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 flex items-center gap-1.5 text-xs font-bold text-slate-600">
              <Mail className="h-3.5 w-3.5 text-blue-600" />
              Email Address (Optional)
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="e.g. hr@company.com.np"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 flex items-center gap-1.5 text-xs font-bold text-slate-600">
              <MapPin className="h-3.5 w-3.5 text-blue-600" />
              Job Location / Place (Optional)
            </label>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Kathmandu, Nepal"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 flex items-center gap-1.5 text-xs font-bold text-slate-600">
              <Wallet className="h-3.5 w-3.5 text-emerald-600" />
              Monthly Salary NPR (Optional)
            </label>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                value={minSalary}
                onChange={(e) => setMinSalary(e.target.value)}
                placeholder="Min e.g. 20000"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
              <input
                type="number"
                value={maxSalary}
                onChange={(e) => setMaxSalary(e.target.value)}
                placeholder="Max e.g. 35000"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-600">
              Job Type &amp; Openings (Optional)
            </label>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={jobType}
                onChange={(e) => setJobType(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              >
                <option value="full-time">Full-Time</option>
                <option value="part-time">Part-Time</option>
                <option value="contract">Contract</option>
                <option value="internship">Internship</option>
              </select>
              <input
                type="number"
                min={1}
                value={openings}
                onChange={(e) => setOpenings(e.target.value)}
                placeholder="Openings (1)"
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>
          </div>

          <div className="sm:col-span-2">
            <FreeOsmLocationPicker
              value={businessCoords}
              onChange={(picked) => {
                setBusinessCoords({ lat: picked.lat, lng: picked.lng });
                if (
                  picked.address &&
                  (!location.trim() || location.trim() === "Kathmandu, Nepal")
                ) {
                  setLocation(picked.address);
                }
              }}
              title="Pin Exact Business / Workplace Location (100% Free Map)"
              subtitle="Stored privately for Kalanki Office verification; publicly offset (~150m) to protect privacy."
              heightClass="h-[220px] sm:h-[250px]"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-bold text-slate-600">
              Job Description / Timing Details (Optional)
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Optional: Mention timing, duties, or requirements..."
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={isPending}
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#d32f2f] px-6 py-3.5 text-base font-extrabold text-white shadow-lg transition-all hover:bg-[#b71c1c] disabled:opacity-60 cursor-pointer"
        >
          {isPending ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin" />
              <span>Publishing Vacancy...</span>
            </>
          ) : (
            <>
              <Briefcase className="h-5 w-5" />
              <span>Publish Job Vacancy for FREE</span>
            </>
          )}
        </button>
      </form>
    </div>
  );
}
