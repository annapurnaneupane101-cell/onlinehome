"use client";

import { useState } from "react";
import { Briefcase, CheckCircle2, MapPin, Phone, Send, Sparkles, User } from "lucide-react";
import { toast } from "sonner";
import { useLocale } from "@/contexts/LocaleContext";
import { JobLink as Link } from "@/components/jobsewa/portal-link";
import { WhatsAppIcon } from "@/components/jobsewa/icons/whatsapp";
import { JOBSEWA_OFFICE } from "@/lib/jobsewa/support-config";

export function FreeJobNeedCard() {
  const { locale, dict } = useLocale();
  const isNe = locale === "ne";

  const [name, setName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [jobNeed, setJobNeed] = useState("");
  const [area, setArea] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanPhone = phoneNumber.trim();
    const cleanNeed = jobNeed.trim();

    if (cleanName.length < 2) {
      toast.error(isNe ? "कृपया आफ्नो पूरा नाम लेख्नुहोस्।" : "Please enter your full name.");
      return;
    }
    if (cleanPhone.replace(/\D/g, "").length < 7) {
      toast.error(
        isNe
          ? "कृपया मान्य फोन / ह्वाट्सएप नम्बर लेख्नुहोस्।"
          : "Please enter a valid phone / WhatsApp number.",
      );
      return;
    }
    if (cleanNeed.length < 2) {
      toast.error(
        isNe
          ? "कृपया तपाईंलाई चाहिने काम लेख्नुहोस्।"
          : "Please tell us what job you are looking for.",
      );
      return;
    }

    setSubmitting(true);
    try {
      const message = [
        `Job Need: ${cleanNeed}`,
        area.trim() ? `Preferred Area: ${area.trim()}` : "",
      ]
        .filter(Boolean)
        .join(" | ");

      const res = await fetch("/api/v1/support/whatsapp-lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: cleanName,
          phoneNumber: cleanPhone,
          source: "job_need_free_form",
          jobTitle: cleanNeed.slice(0, 180),
          message,
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.ok) {
        toast.error(json?.error?.message || dict.errors.INTERNAL_ERROR);
        return;
      }
      setSubmitted(true);
      toast.success(dict.jobs.thankYouTitle);
    } catch {
      toast.error(dict.errors.INTERNAL_ERROR);
    } finally {
      setSubmitting(false);
    }
  };

  const whatsappUrl = `https://wa.me/${JOBSEWA_OFFICE.primaryWaDigits}?text=${encodeURIComponent(
    `Namaste Job Sewa, I submitted my job need (${jobNeed || "Job inquiry"}). My phone is ${phoneNumber}.`,
  )}`;

  return (
    <div className="rounded-2xl border-2 border-emerald-200/90 bg-gradient-to-br from-emerald-50 via-white to-sky-50 p-5 sm:p-6 shadow-xs">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 mb-4">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-sm">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
              {dict.jobs.jobNeedTitle}
            </h2>
            {dict.jobs.jobNeedSubtitle ? (
              <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                {dict.jobs.jobNeedSubtitle}
              </p>
            ) : null}
          </div>
        </div>
        <Link
          href="/jobs/login"
          className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white hover:bg-slate-50 px-4 py-2 text-xs sm:text-sm font-bold text-slate-800 shrink-0 transition-colors"
        >
          {dict.nav.login}
        </Link>
      </div>

      {submitted ? (
        <div className="rounded-xl border border-emerald-300 bg-emerald-50/90 p-4 sm:p-5 space-y-3">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="h-6 w-6 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <h3 className="font-extrabold text-emerald-950 text-base">
                {dict.jobs.thankYouTitle}
              </h3>
              <p className="text-sm text-emerald-900 mt-0.5">{dict.jobs.thankYouCallback}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <a
              href={`tel:${JOBSEWA_OFFICE.primaryPhone}`}
              className="inline-flex items-center gap-2 rounded-xl border border-emerald-300 bg-white hover:bg-emerald-50 px-4 py-2 text-xs sm:text-sm font-bold text-emerald-900 transition-colors"
            >
              <Phone className="h-4 w-4 text-emerald-700" />
              <span>{dict.jobs.callOffice}</span>
            </a>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] px-4 py-2 text-xs sm:text-sm font-bold text-white transition-colors"
            >
              <WhatsAppIcon className="h-4 w-4 fill-current" />
              <span>{dict.jobs.whatsappOffice}</span>
            </a>
            <button
              type="button"
              onClick={() => {
                setSubmitted(false);
                setJobNeed("");
                setArea("");
              }}
              className="ml-auto text-xs font-bold text-emerald-800 hover:underline cursor-pointer"
            >
              {dict.jobs.submitAnother}
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <User className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={`${dict.auth.fullName} *`}
              className="w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
            />
          </div>
          <div className="relative">
            <Phone className="w-4 h-4 text-emerald-600 absolute left-3 top-3" />
            <input
              type="tel"
              required
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              placeholder={isNe ? "फोन / ह्वाट्सएप नम्बर *" : "Phone / WhatsApp *"}
              className="w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
            />
          </div>
          <div className="relative">
            <Briefcase className="w-4 h-4 text-blue-600 absolute left-3 top-3" />
            <input
              type="text"
              required
              value={jobNeed}
              onChange={(e) => setJobNeed(e.target.value)}
              placeholder={dict.jobs.jobNeedPlaceholder}
              className="w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
            />
          </div>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                value={area}
                onChange={(e) => setArea(e.target.value)}
                placeholder={dict.jobs.areaPlaceholder}
                className="w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold px-4 py-2.5 text-sm shadow-xs transition-colors cursor-pointer disabled:opacity-60 shrink-0"
            >
              <Send className="w-4 h-4" />
              <span>{submitting ? dict.common.loading : dict.jobs.submitFreeForm}</span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
