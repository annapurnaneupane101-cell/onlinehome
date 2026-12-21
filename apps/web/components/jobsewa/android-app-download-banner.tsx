"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import {
  ArrowUpRight,
  CheckCircle2,
  ExternalLink,
  Smartphone,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { withBasePath } from "@/lib/jobsewa/utils";
import { useLocale } from "@/contexts/LocaleContext";

export const JOBSEWA_ANDROID_PACKAGE = "org.jobsewa.app";

/**
 * Launch mode switch (controlled via NEXT_PUBLIC_JOBSEWA_PLAY_LAUNCH_MODE):
 * - Default ("hidden"): Hides the Google Play download banners & modal completely so visitors
 *   NEVER hit "Content unavailable" or "URL not found" while the Google Group & Play Console
 *   testing release are still being set up.
 * - "closed_testing": Enables the 2-step Early Access modal (Step 1: Join Google Group ->
 *   Step 2: Become a Tester & Install on Google Play) once BOTH links are verified live!
 * - "production": Links directly to https://play.google.com/store/apps/details?id=org.jobsewa.app
 *   in 1 tap once Google Play public production is live.
 */
export type JobSewaPlayLaunchMode = "hidden" | "closed_testing" | "production";

export const JOBSEWA_PLAY_LAUNCH_MODE: JobSewaPlayLaunchMode =
  process.env.NEXT_PUBLIC_JOBSEWA_PLAY_LAUNCH_MODE === "production"
    ? "production"
    : process.env.NEXT_PUBLIC_JOBSEWA_PLAY_LAUNCH_MODE === "hidden"
      ? "hidden"
      : "closed_testing";

export const JOBSEWA_PLAY_STORE_URL =
  process.env.NEXT_PUBLIC_JOBSEWA_PLAY_STORE_URL ||
  `https://play.google.com/store/apps/details?id=${JOBSEWA_ANDROID_PACKAGE}`;

export const JOBSEWA_TESTER_OPT_IN_URL =
  process.env.NEXT_PUBLIC_JOBSEWA_TESTER_URL ||
  `https://play.google.com/apps/testing/${JOBSEWA_ANDROID_PACKAGE}`;

export const JOBSEWA_TESTER_GROUP_URL =
  process.env.NEXT_PUBLIC_JOBSEWA_TESTER_GROUP_URL ||
  "https://groups.google.com/g/testers-community";

export const JOBSEWA_OPEN_APP_INTENT_URL = `intent://www.jobsewa.org/jobs#Intent;scheme=https;package=${JOBSEWA_ANDROID_PACKAGE};S.browser_fallback_url=${encodeURIComponent(JOBSEWA_PLAY_STORE_URL)};end`;

const FLOATING_DISMISS_KEY = "jobsewa_play_banner_dismissed_at";
const SNOOZE_MS = 6 * 60 * 60 * 1000;

interface RelatedAppEntry {
  id?: string;
  platform?: string;
  url?: string;
}

/**
 * Detects whether the visitor is currently inside the JobSewa Android app WebView
 * (`isInsideApp`) or browsing in Android Chrome with JobSewa already installed
 * (`isInstalled`, via `getInstalledRelatedApps()` backed by `manifest.webmanifest` + `assetlinks.json`).
 */
export function useJobSewaAndroidInstallState() {
  const [checked, setChecked] = useState(false);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isInsideApp, setIsInsideApp] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    let cancelled = false;

    const detect = async () => {
      try {
        const params = new URLSearchParams(window.location.search);
        const ua = window.navigator.userAgent || "";
        const ref = document.referrer || "";

        if (
          params.get("app") === "mobile" ||
          ref.includes(`android-app://${JOBSEWA_ANDROID_PACKAGE}`) ||
          ua.includes("JobSewaApp")
        ) {
          if (!cancelled) {
            setIsInsideApp(true);
            setIsInstalled(true);
            setChecked(true);
          }
          return;
        }

        const isStandalone =
          window.matchMedia("(display-mode: standalone)").matches ||
          Boolean(
            (window.navigator as unknown as { standalone?: boolean }).standalone,
          );
        if (isStandalone) {
          if (!cancelled) {
            setIsInsideApp(true);
            setIsInstalled(true);
            setChecked(true);
          }
          return;
        }

        const navWithRelated = window.navigator as unknown as {
          getInstalledRelatedApps?: () => Promise<RelatedAppEntry[]>;
        };
        if (typeof navWithRelated.getInstalledRelatedApps === "function") {
          const related = await navWithRelated
            .getInstalledRelatedApps()
            .catch(() => [] as RelatedAppEntry[]);
          const hasNativeApp = related.some(
            (app) =>
              app.id === JOBSEWA_ANDROID_PACKAGE ||
              (app.platform === "play" &&
                (app.url || "").includes(JOBSEWA_ANDROID_PACKAGE)),
          );
          if (hasNativeApp && !cancelled) {
            setIsInstalled(true);
            setChecked(true);
            return;
          }
        }
      } catch {
        // Non-fatal on browsers without getInstalledRelatedApps
      }

      if (!cancelled) {
        setIsInstalled(false);
        setChecked(true);
      }
    };

    void detect();
    return () => {
      cancelled = true;
    };
  }, []);

  return { checked, isInstalled, isInsideApp };
}

/** Crisp official-style multicolor Google Play triangle icon */
export function GooglePlayTriangleIcon({ className = "h-6 w-6" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path
        fill="#4285F4"
        d="M3.61 1.814L13.793 12 3.61 22.186a1.73 1.73 0 0 1-.61-1.32V3.134c0-.52.23-.99.61-1.32z"
      />
      <path
        fill="#34A853"
        d="M17.21 8.583L13.793 12 3.61 1.814c.44-.37 1.08-.46 1.66-.13l11.94 6.899z"
      />
      <path
        fill="#FBBC05"
        d="M20.38 10.415c1.09.63 1.09 2.54 0 3.17l-3.17 1.832L13.793 12l3.417-3.417 3.17 1.832z"
      />
      <path
        fill="#EA4335"
        d="M13.793 12l3.417 3.417-11.94 6.899c-.58.33-1.22.24-1.66-.13L13.793 12z"
      />
    </svg>
  );
}

/**
 * Clean 2-step Early Access Modal (Step 1: Join Google Group -> Step 2: Install on Google Play).
 * Prevents visitors from hitting Google Play's "URL not found" error while Closed Testing is active!
 */
function JobSewaEarlyAccessModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { locale } = useLocale();
  const [joinedGroup, setJoinedGroup] = useState(false);

  if (!open) return null;

  const isNe = locale === "ne";

  return (
    <div
      className="fixed inset-0 z-[1500] flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm animate-in fade-in duration-150"
      role="dialog"
      aria-modal="true"
      aria-label="Download Job Sewa Android Mobile App on Google Play"
    >
      <div className="relative w-full max-w-md overflow-hidden rounded-3xl border border-amber-400/35 bg-gradient-to-b from-[#0d3056] via-[#0f2c4f] to-[#08192e] p-5 sm:p-6 text-white shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close download modal"
          className="absolute right-3.5 top-3.5 rounded-full p-1.5 text-white/70 hover:bg-white/15 hover:text-white cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3.5 pr-7">
          <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-2xl border-2 border-amber-400/75 bg-[#0d3056] shadow-lg">
            <Image
              src={withBasePath("/icons/jobsewa-play-icon.png")}
              alt="Job Sewa Android App Icon"
              fill
              sizes="56px"
              className="object-cover"
            />
          </div>
          <div>
            <div className="inline-flex items-center gap-1 rounded-full bg-amber-400/20 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-amber-300">
              <Sparkles className="h-3 w-3" />
              <span>{isNe ? "Google Play • Early Access" : "Google Play • Early Access"}</span>
            </div>
            <h3 className="mt-1 text-lg font-black leading-tight text-white">
              {isNe
                ? "Job Sewa एन्ड्रोइड एप इन्स्टल गर्नुहोस्"
                : "Install Job Sewa on Android"}
            </h3>
          </div>
        </div>

        <p className="mt-3 text-xs sm:text-sm text-blue-100/90 leading-relaxed">
          {isNe
            ? "गुगल प्लेको प्रारम्भिक परीक्षण (Early Access) को समयमा एप डाउनलोड गर्न केवल यी २ सजिलो चरण पूरा गर्नुहोस्:"
            : "Follow these 2 quick steps (30 seconds) to unlock & download Job Sewa directly from the official Google Play Store:"}
        </p>

        {/* Step 1: Join Google Group */}
        <div className="mt-4 rounded-2xl border border-sky-400/35 bg-white/[0.06] p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-amber-300">
              <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-amber-400 text-[#0d3056] font-black text-[11px]">
                1
              </span>
              {isNe ? "चरण १: गुगल ग्रुप जोइन गर्नुहोस्" : "Step 1: Join Job Sewa Testers Group"}
            </span>
            {joinedGroup ? (
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-300">
                <CheckCircle2 className="h-3.5 w-3.5" />
                {isNe ? "खोलियो" : "Opened"}
              </span>
            ) : null}
          </div>
          <p className="text-xs text-slate-200 leading-snug">
            {isNe
              ? 'तलको बटन थिच्नुहोस् र आफ्नो Gmail बाट "Join group" मा क्लिक गर्नुहोस्।'
              : 'Tap below and click "Join group" using the same Gmail signed into your Android Play Store.'}
          </p>
          <a
            href={JOBSEWA_TESTER_GROUP_URL}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setJoinedGroup(true)}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-sky-500 hover:bg-sky-400 px-4 py-2.5 text-xs sm:text-sm font-black text-slate-950 shadow-md transition-all active:scale-[0.98]"
          >
            <Users className="h-4 w-4 shrink-0" />
            <span>
              {isNe ? "Job Sewa गुगल ग्रुप जोइन गर्नुहोस्" : "Join Job Sewa Google Group"}
            </span>
            <ExternalLink className="h-3.5 w-3.5 shrink-0" />
          </a>
        </div>

        {/* Step 2: Become a tester & download on Google Play */}
        <div className="mt-3 rounded-2xl border border-emerald-400/35 bg-white/[0.06] p-4 space-y-2.5">
          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-emerald-300">
            <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-emerald-400 text-slate-950 font-black text-[11px]">
              2
            </span>
            {isNe ? "चरण २: Google Play बाट डाउनलोड गर्नुहोस्" : "Step 2: Download on Google Play"}
          </span>
          <p className="text-xs text-slate-200 leading-snug">
            {isNe
              ? 'ग्रुप जोइन गरेपछि तल क्लिक गरी "Become a tester" र त्यसपछि "Download it on Google Play" थिच्नुहोस्।'
              : 'After joining the group, tap below → click "Become a tester" → "Download it on Google Play".'}
          </p>
          <a
            href={JOBSEWA_TESTER_OPT_IN_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex w-full items-center justify-center gap-2.5 rounded-xl border-2 border-white/25 bg-black hover:bg-slate-950 hover:border-amber-400/80 px-4 py-3 text-xs sm:text-sm font-black text-white shadow-lg transition-all active:scale-[0.98]"
          >
            <GooglePlayTriangleIcon className="h-5 w-5 shrink-0" />
            <span>
              {isNe ? "Google Play मा Job Sewa खोल्नुहोस्" : "Open Job Sewa on Google Play"}
            </span>
            <ArrowUpRight className="h-4 w-4 text-amber-300 shrink-0" />
          </a>
        </div>

        <p className="mt-3.5 text-center text-[11px] text-slate-300/90 leading-snug">
          {isNe
            ? "Android (Google Play) को लागि मात्र उपलब्ध • कृपया एप १४ दिनसम्म अनइन्स्टल नगरी राखिदिनुहोला।"
            : "Android (Google Play) only • Please keep Job Sewa installed for 14 days to help unlock public release!"}
        </p>
      </div>
    </div>
  );
}

/**
 * High-conversion Android Mobile App showcase card placed right near the JobSewa footer.
 * Shows "Download on Google Play" when not installed, upgrades to an "Open JobSewa App"
 * card when the visitor already has JobSewa installed on Android, and hides inside the app WebView.
 * Android / Google Play ONLY (no Apple App Store badge).
 */
export function JobSewaFooterAppBanner() {
  const { locale } = useLocale();
  const { checked, isInstalled, isInsideApp } = useJobSewaAndroidInstallState();
  const [modalOpen, setModalOpen] = useState(false);

  if (JOBSEWA_PLAY_LAUNCH_MODE === "hidden" || !checked || isInsideApp) {
    return null;
  }

  const isNe = locale === "ne";
  const isProduction = JOBSEWA_PLAY_LAUNCH_MODE === "production";

  return (
    <>
      <section
        aria-label={
          isInstalled
            ? "Open Job Sewa Android Mobile App"
            : "Download Job Sewa Android Mobile App on Google Play"
        }
        className="mb-7 relative overflow-hidden rounded-3xl border border-amber-400/35 bg-gradient-to-br from-[#0d3056] via-[#123d6e] to-[#081a30] p-5 sm:p-7 shadow-2xl shadow-black/40"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-amber-400/15 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-20 left-1/3 h-48 w-48 rounded-full bg-sky-400/15 blur-3xl"
        />

        <div className="relative z-10 flex flex-col lg:flex-row items-center justify-between gap-6">
          {/* Left: Crisp Job Sewa App Icon + Bilingual Value Prop */}
          <div className="flex flex-col sm:flex-row items-center text-center sm:text-left gap-4 sm:gap-5">
            <div className="relative h-20 w-20 sm:h-24 sm:w-24 shrink-0 overflow-hidden rounded-3xl border-2 border-amber-400/75 bg-[#0d3056] shadow-xl shadow-black/40 ring-4 ring-amber-400/15">
              <Image
                src={withBasePath("/icons/jobsewa-play-icon.png")}
                alt="Job Sewa Android Mobile App Icon"
                fill
                sizes="96px"
                className="object-cover"
              />
            </div>

            <div className="space-y-1.5 max-w-xl">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/50 bg-amber-400/15 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-amber-300">
                {isInstalled ? (
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-300" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5" />
                )}
                <span>
                  {isInstalled
                    ? isNe
                      ? "Job Sewa एप तपाईंको फोनमा इन्स्टल छ"
                      : "Job Sewa App Installed on Your Phone"
                    : isNe
                      ? "आधिकारिक एन्ड्रोइड मोबाइल एप • Google Play"
                      : "Official Android Mobile App • Google Play"}
                </span>
              </div>

              <h3 className="text-xl sm:text-2xl font-black tracking-tight text-white">
                {isInstalled
                  ? isNe
                    ? "Job Sewa एन्ड्रोइड एपमा खोल्नुहोस्"
                    : "Open Job Sewa in the Android App"
                  : isNe
                    ? "Job Sewa एन्ड्रोइड एप डाउनलोड गर्नुहोस्"
                    : "Download the Job Sewa Android Mobile App"}
              </h3>

              <p className="text-xs sm:text-sm text-blue-100/90 leading-relaxed">
                {isInstalled
                  ? isNe
                    ? "तुरुन्त १ ट्यापमा जागिर खोज्न, आवेदन दिन र नयाँ अलर्ट पाउन सिधै Job Sewa एप खोल्नुहोस्।"
                    : "Continue right inside the Job Sewa Android app for faster 1-tap applications, saved CVs, and instant job alerts."
                  : isNe
                    ? "१ ट्यापमा जागिरको लागि आवेदन दिनुहोस्, नयाँ जागिरको तुरुन्त नोटिफिकेसन पाउनुहोस्, र नि:शुल्क भ्याकेन्सी पोस्ट गर्नुहोस् — विज्ञापनरहित!"
                    : "Apply to verified jobs across Nepal in 1 tap, get instant interview push alerts, and post free vacancies directly from your Android phone — 100% free & ad-free."}
              </p>

              <div className="pt-1 flex flex-wrap items-center justify-center sm:justify-start gap-x-4 gap-y-1 text-[11px] sm:text-xs font-bold text-teal-300">
                <span className="inline-flex items-center gap-1">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {isNe ? "नि:शुल्क आवेदन र पोस्टिङ" : "100% Free Apply & Posting"}
                </span>
                <span className="inline-flex items-center gap-1">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {isNe ? "१-ट्याप Google र इमेल लगइन" : "1-Tap Google & Email Login"}
                </span>
                <span className="inline-flex items-center gap-1">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {isNe ? "अंग्रेजी र नेपाली (EN / NE)" : "Bilingual EN / NE"}
                </span>
              </div>
            </div>
          </div>

          {/* Right: Open Installed App CTA OR Official-style Google Play Badge CTA */}
          <div className="flex flex-col items-center lg:items-end gap-2.5 w-full sm:w-auto shrink-0">
            {isInstalled ? (
              <>
                <a
                  href={JOBSEWA_OPEN_APP_INTENT_URL}
                  className="group pointer-events-auto inline-flex w-full sm:w-auto min-w-[260px] items-center justify-center gap-3 rounded-2xl border-2 border-amber-300/70 bg-amber-400 hover:bg-amber-300 px-5 py-3.5 text-[#0d3056] shadow-xl shadow-black/40 transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98]"
                >
                  <Smartphone className="h-7 w-7 shrink-0 text-[#0d3056]" />
                  <div className="text-left leading-tight">
                    <div className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-[#0d3056]/80">
                      {isNe ? "इन्स्टल भइसकेको छ" : "INSTALLED"}
                    </div>
                    <div className="text-lg font-black tracking-tight text-[#0d3056]">
                      {isNe ? "Job Sewa एप खोल्नुहोस्" : "Open Job Sewa App"}
                    </div>
                  </div>
                  <ArrowUpRight className="h-5 w-5 text-[#0d3056] ml-1 shrink-0" />
                </a>

                <a
                  href={JOBSEWA_PLAY_STORE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full border border-sky-400/35 bg-sky-500/15 hover:bg-sky-500/25 px-3.5 py-1.5 text-xs font-bold text-sky-200 hover:text-white transition-colors"
                >
                  <GooglePlayTriangleIcon className="h-3.5 w-3.5 shrink-0" />
                  <span>
                    {isNe
                      ? "Google Play मा हेर्नुहोस् / अपडेट गर्नुहोस्"
                      : "View / Update on Google Play"}
                  </span>
                  <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
                </a>
              </>
            ) : isProduction ? (
              <a
                href={JOBSEWA_PLAY_STORE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="group pointer-events-auto inline-flex w-full sm:w-auto min-w-[260px] items-center justify-center gap-3.5 rounded-2xl border-2 border-white/25 bg-black hover:bg-slate-950 hover:border-amber-400/80 px-5 py-3.5 text-white shadow-xl shadow-black/40 transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98]"
              >
                <GooglePlayTriangleIcon className="h-8 w-8 shrink-0 transition-transform duration-200 group-hover:scale-105" />
                <div className="text-left leading-tight">
                  <div className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-300">
                    GET IT ON
                  </div>
                  <div className="text-lg font-black tracking-tight text-white">
                    Google Play
                  </div>
                  <div className="text-[11px] font-semibold text-amber-300">
                    {isNe ? "Android Mobile App डाउनलोड" : "Download Android Mobile App"}
                  </div>
                </div>
                <ArrowUpRight className="h-5 w-5 text-amber-300 ml-1 shrink-0" />
              </a>
            ) : (
              <button
                type="button"
                onClick={() => setModalOpen(true)}
                className="group pointer-events-auto inline-flex w-full sm:w-auto min-w-[260px] items-center justify-center gap-3.5 rounded-2xl border-2 border-white/25 bg-black hover:bg-slate-950 hover:border-amber-400/80 px-5 py-3.5 text-white shadow-xl shadow-black/40 transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98] cursor-pointer"
              >
                <GooglePlayTriangleIcon className="h-8 w-8 shrink-0 transition-transform duration-200 group-hover:scale-105" />
                <div className="text-left leading-tight">
                  <div className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-300">
                    GET IT ON
                  </div>
                  <div className="text-lg font-black tracking-tight text-white">
                    Google Play
                  </div>
                  <div className="text-[11px] font-semibold text-amber-300">
                    {isNe ? "Android Mobile App डाउनलोड" : "Download Android Mobile App"}
                  </div>
                </div>
                <ArrowUpRight className="h-5 w-5 text-amber-300 ml-1 shrink-0" />
              </button>
            )}

            {!isInstalled ? (
              <a
                href={JOBSEWA_TESTER_GROUP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full border border-sky-400/35 bg-sky-500/15 hover:bg-sky-500/25 px-3.5 py-1.5 text-xs font-bold text-sky-200 hover:text-white transition-colors"
              >
                <Smartphone className="h-3.5 w-3.5 shrink-0" />
                <span>
                  {isNe
                    ? "Early Access: Google Group जोइन गर्नुहोस्"
                    : "Early Access: Join Testers Google Group"}
                </span>
                <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
              </a>
            ) : null}

            <p className="text-[11px] text-slate-400">
              {isNe
                ? "हाल Android (Google Play) को लागि मात्र उपलब्ध"
                : "Available for Android on Google Play"}
            </p>
          </div>
        </div>
      </section>

      <JobSewaEarlyAccessModal open={modalOpen} onClose={() => setModalOpen(false)} />
    </>
  );
}

/**
 * Floating bottom-of-screen Google Play download banner for visitors who haven't
 * installed the JobSewa Android app yet. Auto-hides when installed!
 */
export function JobSewaPlayStoreFloatingBanner() {
  const { locale } = useLocale();
  const { checked, isInstalled, isInsideApp } = useJobSewaAndroidInstallState();
  const [visible, setVisible] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    if (
      JOBSEWA_PLAY_LAUNCH_MODE === "hidden" ||
      !checked ||
      isInstalled ||
      isInsideApp ||
      typeof window === "undefined"
    ) {
      return;
    }

    const lastDismissed = Number(
      window.localStorage.getItem(FLOATING_DISMISS_KEY) || "0",
    );
    if (lastDismissed > 0 && Date.now() - lastDismissed < SNOOZE_MS) {
      return;
    }

    const timer = setTimeout(() => setVisible(true), 1800);
    return () => clearTimeout(timer);
  }, [checked, isInsideApp, isInstalled]);

  if (JOBSEWA_PLAY_LAUNCH_MODE === "hidden" || !checked || isInstalled || isInsideApp) {
    return null;
  }

  const isNe = locale === "ne";
  const isProduction = JOBSEWA_PLAY_LAUNCH_MODE === "production";

  const handleDismiss = () => {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(FLOATING_DISMISS_KEY, String(Date.now()));
    }
    setVisible(false);
  };

  return (
    <>
      {visible ? (
        <div className="fixed bottom-4 left-3 right-[86px] sm:right-auto sm:bottom-5 sm:left-5 z-[1050] sm:max-w-sm animate-in slide-in-from-bottom-4 duration-300">
          <div className="relative overflow-hidden rounded-2xl border border-amber-400/40 bg-gradient-to-r from-[#0d3056] via-[#134074] to-[#0a2240] p-3.5 text-white shadow-2xl">
            <button
              type="button"
              onClick={handleDismiss}
              aria-label="Dismiss Google Play download banner"
              className="absolute right-2 top-2 rounded-full p-1 text-white/70 hover:bg-white/15 hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-3 pr-5">
              <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-2xl border-2 border-amber-400/70 bg-[#0d3056] shadow-md">
                <Image
                  src={withBasePath("/icons/jobsewa-play-icon.png")}
                  alt="Job Sewa Android App"
                  fill
                  sizes="48px"
                  className="object-cover"
                />
              </div>
              <div className="min-w-0 flex-1">
                <div className="inline-flex items-center gap-1 rounded-full bg-amber-400/20 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-amber-300">
                  <Sparkles className="h-2.5 w-2.5" />
                  <span>Google Play • Android</span>
                </div>
                <h3 className="mt-0.5 text-sm font-extrabold leading-tight text-white truncate">
                  {isNe ? "Job Sewa एन्ड्रोइड एप" : "Job Sewa Android App"}
                </h3>
                <p className="text-[11px] text-blue-100 leading-snug">
                  {isNe
                    ? "१ ट्यापमा आवेदन दिनुहोस् र तुरुन्त अलर्ट पाउनुहोस्"
                    : "1-tap apply, live job alerts & free posting"}
                </p>
              </div>
            </div>

            <div className="mt-3 flex flex-col gap-1.5">
              {isProduction ? (
                <a
                  href={JOBSEWA_PLAY_STORE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-black hover:bg-slate-950 border border-white/25 hover:border-amber-400/70 px-3.5 py-2.5 text-xs sm:text-sm font-extrabold text-white shadow-md transition-all active:scale-[0.98]"
                >
                  <GooglePlayTriangleIcon className="h-4 w-4 shrink-0" />
                  <span>
                    {isNe ? "Android Mobile App डाउनलोड गर्नुहोस्" : "Download Android Mobile App"}
                  </span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-amber-300 shrink-0" />
                </a>
              ) : (
                <button
                  type="button"
                  onClick={() => setModalOpen(true)}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-black hover:bg-slate-950 border border-white/25 hover:border-amber-400/70 px-3.5 py-2.5 text-xs sm:text-sm font-extrabold text-white shadow-md transition-all active:scale-[0.98] cursor-pointer"
                >
                  <GooglePlayTriangleIcon className="h-4 w-4 shrink-0" />
                  <span>
                    {isNe ? "Android Mobile App डाउनलोड गर्नुहोस्" : "Download Android Mobile App"}
                  </span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-amber-300 shrink-0" />
                </button>
              )}

              <div className="flex items-center justify-between px-0.5">
                <a
                  href={JOBSEWA_TESTER_GROUP_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[11px] font-bold text-sky-300 hover:text-white underline underline-offset-2"
                >
                  {isNe ? "Early Access ग्रुप जोइन ↗" : "Join Early Access Group ↗"}
                </a>
                <button
                  type="button"
                  onClick={handleDismiss}
                  className="text-[11px] font-semibold text-white/70 hover:text-white cursor-pointer"
                >
                  {isNe ? "पछि" : "Later"}
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      <JobSewaEarlyAccessModal open={modalOpen} onClose={() => setModalOpen(false)} />
    </>
  );
}
