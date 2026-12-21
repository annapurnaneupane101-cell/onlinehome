"use client";

import React, { useState } from "react";
import Image from "next/image";
import NextLink from "next/link";
import {
  JobLink as Link,
  useIsJobSewaDomain,
} from "@/components/jobsewa/portal-link";
import {
  ArrowUpRight,
  CheckCircle2,
  Heart,
  Loader2,
  MapPin,
  Navigation,
  Play,
} from "lucide-react";
import {
  buildPlatformWhatsAppUrl,
  PLATFORM_SUPPORT_CONFIG,
} from "@onlinehome/schemas";
import { cn, withBasePath } from "@/lib/jobsewa/utils";
import { WhatsAppIcon } from "@/components/jobsewa/icons/whatsapp";
import { JOBSEWA_OFFICE } from "@/lib/jobsewa/support-config";
import { useLocale } from "@/contexts/LocaleContext";
import { JobSewaFooterAppBanner } from "@/components/jobsewa/android-app-download-banner";

type BrandIconProps = {
  className?: string;
};

const WHATSAPP_HREF = buildPlatformWhatsAppUrl(
  "Hello Job Sewa, I have a query",
  JOBSEWA_OFFICE.primaryWaDigits,
);

function FacebookIcon({ className }: BrandIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073Z" />
    </svg>
  );
}

function InstagramIcon({ className }: BrandIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
    </svg>
  );
}

function YouTubeIcon({ className }: BrandIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814ZM9.545 15.568V8.432L15.818 12l-6.273 3.568Z" />
    </svg>
  );
}

const SOCIAL_LINKS = [
  {
    name: "WhatsApp",
    href: WHATSAPP_HREF,
    icon: WhatsAppIcon,
    brandClass:
      "border-[#25D366]/60 bg-[#25D366] text-white hover:border-[#25D366] hover:bg-[#20ba59] hover:shadow-[#25D366]/30",
  },
  {
    name: "Facebook",
    href: PLATFORM_SUPPORT_CONFIG.facebookUrl,
    icon: FacebookIcon,
    brandClass:
      "border-[#1877F2]/60 bg-[#1877F2] text-white hover:border-[#1877F2] hover:bg-[#0f6ae0] hover:shadow-[#1877F2]/30",
  },
  {
    name: "Instagram",
    href: PLATFORM_SUPPORT_CONFIG.instagramUrl,
    icon: InstagramIcon,
    brandClass:
      "border-pink-500/60 bg-gradient-to-br from-purple-600 via-pink-600 to-amber-500 text-white hover:opacity-95 hover:shadow-pink-500/30",
  },
  {
    name: "Free Course in Youtube",
    href: PLATFORM_SUPPORT_CONFIG.youtubeCourseUrl,
    icon: YouTubeIcon,
    brandClass:
      "border-[#FF0000]/60 bg-[#FF0000] text-white hover:border-[#FF0000] hover:bg-[#e60000] hover:shadow-[#FF0000]/30",
  },
] as const;

export default function Footer() {
  const { dict, locale } = useLocale();
  const isStandaloneDomain = useIsJobSewaDomain();
  const year = new Date().getFullYear();

  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [subscribeMsg, setSubscribeMsg] = useState<string | null>(null);
  const [subscribeTone, setSubscribeTone] = useState<"ok" | "err">("ok");

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = email.trim().toLowerCase();
    if (!clean || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
      setSubscribeTone("err");
      setSubscribeMsg(dict.footer.newsletterError);
      return;
    }

    setSubmitting(true);
    setSubscribeMsg(null);
    try {
      const res = await fetch("/api/v1/newsletter/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: clean }),
      });
      const json = (await res.json().catch(() => null)) as {
        ok?: boolean;
        data?: { alreadySubscribed?: boolean };
        error?: { message?: string };
      } | null;

      if (res.ok && json?.ok) {
        setSubscribeTone("ok");
        setSubscribeMsg(
          json.data?.alreadySubscribed
            ? dict.footer.newsletterAlready
            : dict.footer.newsletterSuccess,
        );
        if (!json.data?.alreadySubscribed) {
          setEmail("");
        }
      } else {
        setSubscribeTone("err");
        setSubscribeMsg(json?.error?.message || dict.footer.newsletterError);
      }
    } catch {
      setSubscribeTone("err");
      setSubscribeMsg("Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const mainSitePrefix = isStandaloneDomain
    ? PLATFORM_SUPPORT_CONFIG.webBaseUrl
    : "";

  const exploreLinks = [
    { label: "Browse Jobs", href: "/jobs/browse" },
    { label: "Post Job", href: "/jobs/hire" },
    { label: "Sign Up", href: "/jobs/register" },
    { label: "Sign In", href: "/jobs/login" },
  ];

  const legalLinks: Array<{ label: string; href: string; external?: boolean }> = [
    { label: dict.footer.aboutUs, href: "/jobs/about" },
    { label: dict.footer.ourServices, href: `${mainSitePrefix}/our-services`, external: isStandaloneDomain },
    { label: dict.footer.faq, href: "/jobs/faq" },
    { label: dict.footer.privacyPolicy, href: "/jobs/privacy-policy" },
    { label: dict.footer.dataDeletion, href: "/jobs/data-deletion-policy" },
  ];

  return (
    <footer className="relative mt-auto overflow-hidden border-t border-white/10 bg-[#080d18] text-slate-300">
      {/* Ambient background glows */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
      >
        <div className="absolute -top-40 left-1/4 h-80 w-80 rounded-full bg-teal-500/10 blur-3xl" />
        <div className="absolute -bottom-40 right-1/4 h-80 w-80 rounded-full bg-blue-600/10 blur-3xl" />
      </div>

      <div className="relative z-10 container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Top Dual Signature Banners: WhatsApp Instant Support + Free Course in Youtube */}
        <div className="pt-8 sm:pt-12 grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
          {/* Dominant WhatsApp Quick Support Banner */}
          <a
            href={WHATSAPP_HREF}
            target="_blank"
            rel="noopener noreferrer"
            data-whatsapp-source="footer_banner"
            className="lg:col-span-7 group pointer-events-auto relative flex flex-col items-center justify-center text-center gap-4 overflow-hidden rounded-2xl border border-[#25D366]/30 bg-gradient-to-r from-[#25D366]/15 via-emerald-950/30 to-black/40 p-5 sm:p-7 backdrop-blur-md shadow-xl transition-colors duration-200 hover:border-[#25D366]/55"
          >
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5">
              <div className="flex h-12 w-12 sm:h-14 sm:w-14 shrink-0 items-center justify-center rounded-2xl bg-[#25D366] text-white shadow-lg shadow-[#25D366]/35 ring-4 ring-[#25D366]/20">
                <WhatsAppIcon className="h-6 w-6 sm:h-7 sm:w-7" />
              </div>
              <div className="text-center sm:text-left">
                <div className="inline-flex items-center gap-2 rounded-full bg-[#25D366]/20 px-2.5 py-0.5 text-xs font-bold text-[#25D366] mb-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#25D366] animate-pulse" />
                  {dict.footer.instantSupportBadge}
                </div>
                <h3 className="text-base sm:text-xl font-bold text-white tracking-tight">
                  {dict.footer.instantSupportHeadline}
                </h3>
              </div>
            </div>

            <div className="mx-auto flex w-full sm:w-auto shrink-0 items-center justify-center gap-2.5 rounded-xl bg-[#046c2a] group-hover:bg-[#20ba59] group-active:scale-[0.98] px-7 py-3 text-sm sm:text-base font-bold text-white text-center shadow-lg shadow-[#25D366]/30 group-hover:shadow-[#25D366]/45 transition-all duration-200">
              <WhatsAppIcon className="h-5 w-5 fill-current shrink-0" />
              <span className="text-center leading-none">
                {dict.footer.instantSupportCta}
              </span>
            </div>
          </a>

          {/* Signature Feature: Free Course in Youtube */}
          <a
            href={PLATFORM_SUPPORT_CONFIG.youtubeCourseUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="lg:col-span-5 group pointer-events-auto relative flex flex-col items-center justify-center text-center gap-3.5 overflow-hidden rounded-2xl border border-red-500/35 bg-gradient-to-br from-red-600/20 via-rose-950/35 to-black/50 p-5 sm:p-7 backdrop-blur-md shadow-xl transition-all duration-200 hover:border-red-500/65"
          >
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#FF0000] text-white shadow-lg shadow-red-600/35 ring-4 ring-red-500/20 group-hover:scale-105 transition-transform">
                <YouTubeIcon className="h-6 w-6" />
              </div>
              <div className="text-center sm:text-left">
                <div className="inline-flex items-center gap-1.5 rounded-full bg-red-500/20 px-2.5 py-0.5 text-xs font-bold text-red-300 mb-1">
                  <Play className="h-3 w-3 fill-current" />
                  {dict.footer.freeCourseBadge}
                </div>
                <h3 className="text-base sm:text-lg font-extrabold text-white tracking-tight">
                  {dict.footer.freeCourseTitle}
                </h3>
              </div>
            </div>

            <p className="text-xs sm:text-sm text-slate-300 max-w-sm leading-relaxed">
              {dict.footer.freeCourseSubtitle}
            </p>

            <div className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-[#dc2626] group-hover:bg-[#ef4444] px-6 py-2.5 text-xs sm:text-sm font-bold text-white shadow-lg shadow-red-600/30 transition-all">
              <Play className="h-4 w-4 fill-current shrink-0" />
              <span>{dict.footer.freeCourseCta}</span>
              <ArrowUpRight className="h-4 w-4 shrink-0" />
            </div>
          </a>
        </div>

        <div className="grid gap-8 py-8 sm:gap-10 sm:py-12 lg:grid-cols-12 lg:gap-8 lg:py-14">
          {/* Brand + social */}
          <div className="lg:col-span-4">
            <Link
              href="/jobs"
              className="pointer-events-auto inline-flex flex-col items-start gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-yellow-400/70 focus-visible:ring-offset-4 focus-visible:ring-offset-[#080d18] group"
              aria-label="Job Sewa Home"
            >
              <div className="relative h-16 sm:h-20 w-auto aspect-[111/87] shrink-0 transition-transform duration-200 group-hover:scale-[1.02]">
                <Image
                  src={withBasePath("/jobsewa-logo@3x.png")}
                  alt="Job Sewa Logo"
                  fill
                  sizes="(max-width: 640px) 140px, 180px"
                  className="object-contain"
                />
              </div>
              <p className="mt-1 text-xs text-slate-300 sm:text-sm font-medium">
                {dict.footer.jobsewaTaglineNepali}
              </p>
            </Link>

            <p className="mt-4 max-w-md text-sm leading-relaxed text-slate-300">
              {dict.footer.jobsewaDescription}
            </p>
            <p className="mt-2.5 text-xs text-slate-300">
              Email:{" "}
              <a
                href={`mailto:${JOBSEWA_OFFICE.email}`}
                className="font-semibold text-teal-300 hover:text-teal-200 underline underline-offset-4"
              >
                {JOBSEWA_OFFICE.email}
              </a>
            </p>

            <div className="mt-5">
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-400">
                {dict.footer.followUs}
              </p>
              <div className="mt-3 flex flex-wrap gap-2.5">
                {SOCIAL_LINKS.map((social) => {
                  const Icon = social.icon;

                  return (
                    <a
                      key={social.name}
                      href={social.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`${social.name} (opens in a new tab)`}
                      title={social.name}
                      className={cn(
                        "pointer-events-auto inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-300 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:text-white hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#080d18]",
                        social.brandClass,
                      )}
                    >
                      <Icon className="h-[18px] w-[18px]" />
                    </a>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Explore + Legal Links + Newsletter */}
          <div className="lg:col-span-3 space-y-6">
            <div className="grid grid-cols-2 gap-6">
              <nav aria-label="Job Sewa navigation">
                <h2 className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-400">
                  {dict.footer.explore}
                </h2>
                <ul className="mt-3 space-y-2.5">
                  {exploreLinks.map((link) => (
                    <li key={link.href}>
                      <Link
                        href={link.href}
                        className="pointer-events-auto group inline-flex items-center gap-1.5 text-sm text-slate-300 transition-colors duration-200 hover:text-white"
                      >
                        <span className="h-px w-0 bg-teal-400 transition-all duration-200 group-hover:w-3" />
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>

              <nav aria-label="Legal & Info links">
                <h2 className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-400">
                  {dict.footer.quickLinks}
                </h2>
                <ul className="mt-3 space-y-2.5">
                  {legalLinks.map((link) => (
                    <li key={link.href}>
                      {link.external ? (
                        <a
                          href={link.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="pointer-events-auto group inline-flex items-center gap-1.5 text-sm text-slate-300 transition-colors duration-200 hover:text-white"
                        >
                          <span className="h-px w-0 bg-teal-400 transition-all duration-200 group-hover:w-3" />
                          {link.label}
                        </a>
                      ) : link.href.startsWith("/jobs/") ? (
                        <Link
                          href={link.href}
                          className="pointer-events-auto group inline-flex items-center gap-1.5 text-sm text-slate-300 transition-colors duration-200 hover:text-white"
                        >
                          <span className="h-px w-0 bg-teal-400 transition-all duration-200 group-hover:w-3" />
                          {link.label}
                        </Link>
                      ) : (
                        <NextLink
                          href={link.href}
                          className="pointer-events-auto group inline-flex items-center gap-1.5 text-sm text-slate-300 transition-colors duration-200 hover:text-white"
                        >
                          <span className="h-px w-0 bg-teal-400 transition-all duration-200 group-hover:w-3" />
                          {link.label}
                        </NextLink>
                      )}
                    </li>
                  ))}
                </ul>
              </nav>
            </div>

            {/* Stay updated with latest jobs and properties */}
            <div className="rounded-2xl border border-teal-500/25 bg-white/[0.04] p-4 backdrop-blur-sm">
              <p className="text-xs font-bold text-teal-200 mb-2.5">
                {dict.footer.newsletterTitle}
              </p>
              <form onSubmit={handleSubscribe} className="flex gap-2">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={dict.footer.newsletterPlaceholder}
                  aria-label={dict.footer.newsletterTitle}
                  className="min-w-0 flex-1 rounded-xl border border-white/15 bg-white/10 px-3 py-2 text-xs text-white placeholder:text-slate-400 focus:border-teal-400 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="shrink-0 rounded-xl bg-teal-600 hover:bg-teal-500 disabled:opacity-60 px-3.5 py-2 text-xs font-bold text-white transition-colors cursor-pointer inline-flex items-center gap-1"
                >
                  {submitting ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : null}
                  <span>
                    {submitting
                      ? dict.footer.newsletterSubscribing
                      : dict.footer.newsletterSubscribe}
                  </span>
                </button>
              </form>
              {subscribeMsg && (
                <p
                  className={`mt-2 text-xs font-medium flex items-center gap-1 ${
                    subscribeTone === "ok" ? "text-emerald-300" : "text-rose-300"
                  }`}
                >
                  {subscribeTone === "ok" && (
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                  )}
                  <span>{subscribeMsg}</span>
                </p>
              )}
            </div>
          </div>

          {/* Location / map */}
          <div className="lg:col-span-5">
            <div className="flex flex-col gap-1.5">
              <h2 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-slate-400">
                <MapPin
                  className="h-3.5 w-3.5 text-teal-400"
                  aria-hidden="true"
                />
                {dict.footer.findUsJobSewa}
              </h2>
              <a
                href={JOBSEWA_OFFICE.mapNavigateUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="pointer-events-auto relative z-20 text-xs sm:text-sm text-slate-300 hover:text-amber-300 underline decoration-white/25 underline-offset-4 inline-flex items-center gap-1 transition-colors cursor-pointer"
              >
                <span>{dict.footer.officeAddress}</span>
                <ArrowUpRight className="h-3.5 w-3.5 shrink-0 inline" />
              </a>
            </div>
            <a
              href={JOBSEWA_OFFICE.mapNavigateUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Open Job Sewa Kalanki office in Google Maps and start turn-by-turn navigation"
              className="pointer-events-auto relative z-20 group block mt-3 overflow-hidden rounded-2xl border border-white/15 bg-white/5 shadow-xl shadow-black/25 sm:mt-4 hover:border-emerald-400/70 transition-all cursor-pointer"
            >
              <iframe
                src={`https://maps.google.com/maps?q=${JOBSEWA_OFFICE.mapLatLng}&t=&z=17&ie=UTF8&iwloc=&output=embed`}
                title="Job Sewa location — In front of Napi Karyalaya, Kalanki, Kathmandu"
                loading="lazy"
                tabIndex={-1}
                referrerPolicy="strict-origin-when-cross-origin"
                style={{ border: 0 }}
                className="pointer-events-none h-48 w-full rounded-md grayscale-[20%] transition-all duration-300 group-hover:grayscale-0 sm:h-56"
              />
              {/* Full-area touch/click shield so embedded iframe controls (e.g. Google Sign In) never capture taps */}
              <span aria-hidden="true" className="absolute inset-0 z-10" />
              <span className="absolute bottom-2.5 left-2.5 z-20 inline-flex items-center gap-1.5 rounded-full bg-[#0d3056]/95 group-hover:bg-[#1b7a37] text-white border border-white/25 px-3.5 py-1.5 text-xs font-extrabold shadow-lg transition-colors">
                <Navigation className="h-3.5 w-3.5 fill-current shrink-0" />
                <span>{dict.footer.tapMapNavigate}</span>
                <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
              </span>
            </a>
          </div>
        </div>

        {/* Smart Google Play Android App Download Card (auto-hidden when unready or already installed) */}
        <JobSewaFooterAppBanner />

        {/* Preserved Trust Notice — ALWAYS Nepali: शुरुमा फर्म चार्ज नलाग्ने विकल्प पनि उपलब्ध छ */}
        <div className="pb-6 text-center">
          <div className="inline-flex flex-col items-center gap-0.5 rounded-2xl border border-teal-500/35 bg-gradient-to-r from-teal-600/15 via-emerald-600/15 to-blue-600/15 px-6 py-3 backdrop-blur-sm">
            <p className="text-sm sm:text-base font-bold text-teal-300">
              शुरुमा फर्म चार्ज नलाग्ने विकल्प पनि उपलब्ध छ
            </p>
          </div>
        </div>

        {/* Bottom bar — Copyright & Developer Credit ALWAYS in English */}
        <div className="flex flex-col items-start gap-3 border-t border-white/10 py-4 pb-24 md:items-center md:justify-center md:gap-4 md:py-6 md:pb-24">
          <p className="text-left text-xs leading-relaxed text-slate-400 md:text-center">
            © {year} Job Sewa — Nepal&apos;s Career &amp; Job Portal. All rights reserved.
          </p>

          <a
            href={PLATFORM_SUPPORT_CONFIG.developerGithubUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Created with love by Ashok Neupane on GitHub (opens in a new tab)"
            className="pointer-events-auto group inline-flex items-center justify-center gap-2 self-start rounded-full border border-yellow-400/20 bg-yellow-400/[0.07] px-4 py-2 text-xs text-slate-300 transition-all duration-200 hover:border-yellow-400/40 hover:bg-yellow-400/10 hover:shadow-lg hover:shadow-yellow-400/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-yellow-400/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#080d18] md:self-auto md:text-sm"
          >
            <span>Created with</span>
            <Heart
              className="h-3.5 w-3.5 fill-rose-500 text-rose-500 transition-transform duration-200 group-hover:scale-110"
              aria-hidden="true"
            />
            <span>by</span>
            <span className="font-semibold text-yellow-300 transition-colors duration-200 group-hover:text-yellow-200">
              Ashok Neupane
            </span>
            <ArrowUpRight
              className="h-3.5 w-3.5 text-yellow-300/70 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </a>
        </div>
      </div>
    </footer>
  );
}
