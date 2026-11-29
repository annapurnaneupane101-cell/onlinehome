"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowUpRight,
  Briefcase,
  CheckCircle2,
  Download,
  Heart,
  Loader2,
  Mail,
  MapPin,
  Navigation,
  Phone,
  Play,
} from "lucide-react";
import {
  buildPlatformWhatsAppUrl,
  PLATFORM_SUPPORT_CONFIG,
} from "@onlinehome/schemas";
import { useLocale } from "@/contexts/LocaleContext";
import PortalHandoffLink from "@/components/PortalHandoffLink";
import logo from "../../public/logo.png";

function WhatsAppIcon({ className = "w-5 h-5" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
    </svg>
  );
}

function FacebookIcon({ className = "w-4 h-4" }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073Z" />
    </svg>
  );
}

function InstagramIcon({ className = "w-4 h-4" }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
    </svg>
  );
}

function YouTubeIcon({ className = "w-4 h-4" }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814ZM9.545 15.568V8.432L15.818 12l-6.273 3.568Z" />
    </svg>
  );
}

const Footer = () => {
  const { dict, localizePath } = useLocale();
  const currentYear = new Date().getFullYear();

  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [subscribeMsg, setSubscribeMsg] = useState(null);
  const [subscribeTone, setSubscribeTone] = useState("ok");
  const [isPwaStandalone, setIsPwaStandalone] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      Boolean(window.navigator?.standalone) ||
      window.localStorage.getItem("onlinehome_pwa_installed") === "1";
    setIsPwaStandalone(standalone);
    const onInstalled = () => setIsPwaStandalone(true);
    window.addEventListener("appinstalled", onInstalled);
    return () => window.removeEventListener("appinstalled", onInstalled);
  }, []);

  const whatsappHref = buildPlatformWhatsAppUrl(
    "Hello OnlineHome, I have a query",
  );

  const handleSubscribe = async (e) => {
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
      const json = await res.json().catch(() => null);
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

  const quickLinks = [
    { label: dict.footer.aboutUs, href: localizePath("/about") },
    { label: dict.footer.ourServices, href: localizePath("/our-services") },
    { label: dict.footer.faq, href: localizePath("/faq") },
    { label: dict.footer.privacyPolicy, href: localizePath("/privacy-policy") },
    { label: dict.footer.dataDeletion, href: localizePath("/data-deletion-policy") },
  ];

  const socialLinks = [
    {
      name: "WhatsApp",
      href: whatsappHref,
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
      name: dict.footer.freeCourseTitle,
      href: PLATFORM_SUPPORT_CONFIG.youtubeCourseUrl,
      icon: YouTubeIcon,
      brandClass:
        "border-[#FF0000]/60 bg-[#FF0000] text-white hover:border-[#FF0000] hover:bg-[#e60000] hover:shadow-[#FF0000]/30",
    },
  ];

  return (
    <footer className="relative mt-auto overflow-hidden border-t border-white/10 bg-[#080d18] text-slate-300">
      {/* Ambient background glows matching JobSewa dark footer */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
      >
        <div className="absolute -top-40 left-1/4 h-80 w-80 rounded-full bg-teal-500/10 blur-3xl" />
        <div className="absolute -bottom-40 right-1/4 h-80 w-80 rounded-full bg-blue-600/10 blur-3xl" />
      </div>

      <div className="relative z-10 container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Top Dual Signature Banners: Instant WhatsApp Support + Free Course in Youtube */}
        <div className="pt-8 sm:pt-12 grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
          {/* Dominant WhatsApp Quick Support Banner */}
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            data-whatsapp-source="onlinehome_footer_banner"
            className="lg:col-span-7 group pointer-events-auto relative flex flex-col items-center justify-center text-center gap-4 overflow-hidden rounded-2xl border border-[#25D366]/30 bg-gradient-to-r from-[#25D366]/15 via-emerald-950/35 to-black/40 p-5 sm:p-7 backdrop-blur-md shadow-xl transition-colors duration-200 hover:border-[#25D366]/55"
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

        {/* Main 12-Column Footer Grid */}
        <div className="grid gap-8 py-8 sm:gap-10 sm:py-12 lg:grid-cols-12 lg:gap-8 lg:py-14">
          {/* Col 1: Brand, Contact & Follow Us */}
          <div className="lg:col-span-4 space-y-5">
            <Link
              href={localizePath("/")}
              className="pointer-events-auto inline-flex items-center gap-3 group"
              aria-label="OnlineHome Nepal Home"
            >
              <div className="w-12 h-12 rounded-xl bg-white/10 p-2 border border-white/15 backdrop-blur-sm transition-transform group-hover:scale-105">
                <Image
                  src={logo || "/placeholder.svg"}
                  alt="OnlineHome Nepal"
                  width={36}
                  height={36}
                  className="w-full h-full object-contain"
                />
              </div>
              <div>
                <h3 className="text-xl font-extrabold text-white tracking-tight">
                  OnlineHome <span className="text-teal-400">Nepal</span>
                </h3>
                <p className="text-xs font-semibold text-teal-300">
                  {dict.footer.onlinehomeTaglineNepali}
                </p>
              </div>
            </Link>

            <p className="text-sm leading-relaxed text-slate-300 max-w-md">
              {dict.footer.onlinehomeDescription}
            </p>

            {/* Direct Contact Details */}
            <div className="space-y-2 text-sm">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <Phone className="h-4 w-4 text-teal-400 shrink-0" />
                <a
                  href={`tel:${PLATFORM_SUPPORT_CONFIG.primaryPhone}`}
                  className="text-slate-200 hover:text-teal-300 font-semibold transition-colors"
                >
                  {PLATFORM_SUPPORT_CONFIG.primaryPhoneDisplay}
                </a>
                <span className="text-slate-600">/</span>
                <a
                  href={`tel:${PLATFORM_SUPPORT_CONFIG.partnerPhone}`}
                  className="text-slate-300 hover:text-teal-300 transition-colors"
                >
                  {PLATFORM_SUPPORT_CONFIG.partnerPhoneDisplay}
                </a>
              </div>
              <div className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 text-teal-400 shrink-0" />
                <a
                  href={`mailto:${PLATFORM_SUPPORT_CONFIG.email}`}
                  className="text-slate-300 hover:text-white transition-colors break-all"
                >
                  {PLATFORM_SUPPORT_CONFIG.email}
                </a>
              </div>
            </div>

            {/* Follow Us (JobSewa brand icon row + Internships & Jobs pill) */}
            <div className="pt-1">
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-400">
                {dict.footer.followUs}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2.5">
                {socialLinks.map((social) => {
                  const Icon = social.icon;
                  return (
                    <a
                      key={social.name}
                      href={social.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`${social.name} (opens in a new tab)`}
                      title={social.name}
                      className={`pointer-events-auto inline-flex h-10 w-10 items-center justify-center rounded-xl border shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg ${social.brandClass}`}
                    >
                      <Icon className="h-[18px] w-[18px]" />
                    </a>
                  );
                })}
                <PortalHandoffLink
                  targetPath="/"
                  className="pointer-events-auto inline-flex h-10 items-center gap-2 rounded-xl border border-amber-400/40 bg-amber-500/15 px-3.5 text-xs font-bold text-amber-200 hover:bg-amber-500/25 hover:text-white transition-all"
                >
                  <Briefcase className="h-4 w-4 text-amber-300 shrink-0" />
                  <span>{dict.footer.internshipsAndJobs}</span>
                </PortalHandoffLink>
              </div>

              {!isPwaStandalone && (
                <button
                  type="button"
                  onClick={() => {
                    if (typeof window !== "undefined") {
                      window.dispatchEvent(
                        new CustomEvent("onlinehome:open-pwa-install"),
                      );
                    }
                  }}
                  className="mt-3.5 pointer-events-auto inline-flex items-center gap-2 rounded-xl border border-emerald-400/40 bg-emerald-600/20 hover:bg-[#229544] px-4 py-2.5 text-xs font-extrabold text-emerald-200 hover:text-white shadow-sm transition-all cursor-pointer"
                >
                  <Download className="h-4 w-4 shrink-0" />
                  <span>Install OnlineHome App</span>
                </button>
              )}
            </div>
          </div>

          {/* Col 2: Quick Links + Newsletter */}
          <div className="lg:col-span-3 space-y-6">
            <nav aria-label="Footer navigation">
              <h2 className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-400">
                {dict.footer.quickLinks}
              </h2>
              <ul className="mt-4 grid grid-cols-2 sm:grid-cols-1 gap-x-4 gap-y-2.5">
                {quickLinks.map((link) => (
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
                <li>
                  <PortalHandoffLink
                    targetPath="/"
                    className="pointer-events-auto group inline-flex items-center gap-1.5 text-sm text-amber-300 transition-colors duration-200 hover:text-amber-200 font-medium"
                  >
                    <span className="h-px w-0 bg-amber-400 transition-all duration-200 group-hover:w-3" />
                    {dict.footer.internshipsAndJobs}
                  </PortalHandoffLink>
                </li>
              </ul>
            </nav>

            {/* Newsletter Signup — Stay updated with latest jobs and properties */}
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

          {/* Col 3: Location & Direct Tap-to-Navigate Google Map (JobSewa Map) */}
          <div className="lg:col-span-5">
            <div className="flex flex-col gap-1.5">
              <h2 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-slate-400">
                <MapPin className="h-3.5 w-3.5 text-teal-400" aria-hidden="true" />
                {dict.footer.findUsOnlineHome}
              </h2>
              <a
                href={PLATFORM_SUPPORT_CONFIG.mapNavigateUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="pointer-events-auto relative z-20 text-xs sm:text-sm text-slate-300 hover:text-amber-300 underline decoration-white/25 underline-offset-4 inline-flex items-center gap-1 transition-colors cursor-pointer"
              >
                <span>{dict.footer.officeAddress}</span>
                <ArrowUpRight className="h-3.5 w-3.5 shrink-0 inline" />
              </a>
            </div>
            <a
              href={PLATFORM_SUPPORT_CONFIG.mapNavigateUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Open OnlineHome Kalanki office in Google Maps and start turn-by-turn navigation"
              className="pointer-events-auto relative z-20 group block mt-3 overflow-hidden rounded-2xl border border-white/15 bg-white/5 shadow-xl shadow-black/25 sm:mt-4 hover:border-emerald-400/70 transition-all cursor-pointer"
            >
              <iframe
                src={`https://maps.google.com/maps?q=${PLATFORM_SUPPORT_CONFIG.mapLatLng}&t=&z=17&ie=UTF8&iwloc=&output=embed`}
                title="OnlineHome Nepal office — In front of Napi Karyalaya, Kalanki, Kathmandu"
                loading="lazy"
                tabIndex={-1}
                referrerPolicy="strict-origin-when-cross-origin"
                style={{ border: 0 }}
                className="pointer-events-none h-48 w-full rounded-md grayscale-[20%] transition-all duration-300 group-hover:grayscale-0 sm:h-56"
              />
              {/* Full-area touch/click shield so embedded iframe controls never steal taps */}
              <span aria-hidden="true" className="absolute inset-0 z-10" />
              <span className="absolute bottom-2.5 left-2.5 z-20 inline-flex items-center gap-1.5 rounded-full bg-[#0d3056]/95 group-hover:bg-[#1b7a37] text-white border border-white/25 px-3.5 py-1.5 text-xs font-extrabold shadow-lg transition-colors">
                <Navigation className="h-3.5 w-3.5 fill-current shrink-0" />
                <span>{dict.footer.tapMapNavigate}</span>
                <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
              </span>
            </a>
          </div>
        </div>

        {/* Preserved Trust Notice — ALWAYS Nepali: शुरुमा फर्म चार्ज नलाग्ने विकल्प पनि उपलब्ध छ */}
        <div className="pb-6 text-center">
          <div className="inline-flex flex-col items-center gap-0.5 rounded-2xl border border-teal-500/35 bg-gradient-to-r from-teal-600/15 via-emerald-600/15 to-blue-600/15 px-6 py-3 backdrop-blur-sm">
            <p className="text-sm sm:text-base font-bold text-teal-300">
              शुरुमा फर्म चार्ज नलाग्ने विकल्प पनि उपलब्ध छ
            </p>
          </div>
        </div>

        {/* Bottom Copyright + Developer Pill — ALWAYS English (pb-24 clears sticky WhatsApp Chat Now) */}
        <div className="flex flex-col items-start gap-3 border-t border-white/10 py-5 pb-24 md:items-center md:justify-center md:gap-4 md:py-6 md:pb-24">
          <p className="text-left text-xs leading-relaxed text-slate-400 md:text-center">
            © {currentYear}{" "}
            <span className="text-teal-300 font-semibold">onlinehome.com.np</span> — All rights reserved.
          </p>

          <a
            href={PLATFORM_SUPPORT_CONFIG.developerGithubUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Created with love by Ashok Neupane on GitHub (opens in a new tab)"
            className="pointer-events-auto group inline-flex items-center justify-center gap-2 self-start rounded-full border border-yellow-400/20 bg-yellow-400/[0.07] px-4 py-2 text-xs text-slate-300 transition-all duration-200 hover:border-yellow-400/40 hover:bg-yellow-400/10 hover:shadow-lg hover:shadow-yellow-400/5 md:self-auto md:text-sm"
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
};

export default Footer;
