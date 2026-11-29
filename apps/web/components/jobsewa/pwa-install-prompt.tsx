"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import {
  Download,
  ExternalLink,
  Share,
  Smartphone,
  Sparkles,
  X,
} from "lucide-react";
import { withBasePath } from "@/lib/jobsewa/utils";
import { useLocale } from "@/contexts/LocaleContext";

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{
    outcome: "accepted" | "dismissed";
    platform: string;
  }>;
  prompt(): Promise<void>;
}

const DISMISS_KEY = "jobsewa_pwa_dismissed_at";
// Re-prompt after 4 hours if dismissed so visitors opening from Facebook/web get prompted for some time until installed
const SNOOZE_DURATION_MS = 4 * 60 * 60 * 1000;
const INSTALLED_KEY = "jobsewa_pwa_installed";

export function PwaInstallPrompt() {
  const { dict } = useLocale();
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isVisible, setIsVisible] = useState(false);
  const [showManualGuide, setShowManualGuide] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);
  const [isIos, setIsIos] = useState(false);
  const [isAndroid, setIsAndroid] = useState(false);
  const [isInAppBrowser, setIsInAppBrowser] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    // 1. Register Service Worker globally so Chrome/Android/Desktop enable PWA installation
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker
        .register(withBasePath("/sw.js"), { scope: "/" })
        .catch(() => undefined);
    }

    // 2. Check if already running as installed standalone PWA
    const standaloneMatch =
      window.matchMedia("(display-mode: standalone)").matches ||
      Boolean(
        (window.navigator as unknown as { standalone?: boolean }).standalone,
      ) ||
      window.localStorage.getItem(INSTALLED_KEY) === "1";

    if (standaloneMatch) {
      setIsStandalone(true);
      return;
    }

    const ua = window.navigator.userAgent || "";
    const iosDevice = /iPad|iPhone|iPod/i.test(ua);
    const androidDevice = /Android/i.test(ua);
    const inApp =
      /FBAN|FBAV|FB_IAB|FBIOS|Instagram|Messenger|Line|TikTok|BytedanceWebview|MicroMessenger/i.test(
        ua,
      );
    const fromFacebookParam =
      window.location.search.includes("fbclid=") ||
      window.location.search.includes("installPwa=1") ||
      document.referrer.toLowerCase().includes("facebook.com");

    setIsIos(iosDevice);
    setIsAndroid(androidDevice);
    setIsInAppBrowser(inApp);

    const lastDismissed = Number(
      window.localStorage.getItem(DISMISS_KEY) || "0",
    );
    const isSnoozed =
      lastDismissed > 0 && Date.now() - lastDismissed < SNOOZE_DURATION_MS;

    // Pick up early beforeinstallprompt captured in <head> before hydration
    const earlyWin = window as unknown as {
      __ohDeferredInstallPrompt?: BeforeInstallPromptEvent | null;
    };
    if (earlyWin.__ohDeferredInstallPrompt) {
      setDeferredPrompt(earlyWin.__ohDeferredInstallPrompt);
    }

    // Show immediately if opened with ?installPwa=1 or from Facebook, otherwise after 2.5s
    const delayMs = fromFacebookParam || inApp ? 900 : 2500;
    let timer: ReturnType<typeof setTimeout> | null = null;

    if (!isSnoozed || fromFacebookParam) {
      timer = setTimeout(() => {
        setIsVisible(true);
      }, delayMs);
    }

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      const promptEvent = e as BeforeInstallPromptEvent;
      earlyWin.__ohDeferredInstallPrompt = promptEvent;
      setDeferredPrompt(promptEvent);
      if (!isSnoozed || fromFacebookParam) {
        setIsVisible(true);
      }
    };

    const handleEarlyPromptReady = () => {
      if (earlyWin.__ohDeferredInstallPrompt) {
        setDeferredPrompt(earlyWin.__ohDeferredInstallPrompt);
        if (!isSnoozed || fromFacebookParam) {
          setIsVisible(true);
        }
      }
    };

    const handleAppInstalled = () => {
      window.localStorage.setItem(INSTALLED_KEY, "1");
      earlyWin.__ohDeferredInstallPrompt = null;
      setDeferredPrompt(null);
      setIsStandalone(true);
      setIsVisible(false);
      setShowManualGuide(false);
    };

    const handleManualOpenEvent = () => {
      if (earlyWin.__ohDeferredInstallPrompt) {
        setDeferredPrompt(earlyWin.__ohDeferredInstallPrompt);
      }
      setIsVisible(true);
      setShowManualGuide(false);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener(
      "onlinehome:beforeinstallprompt-ready",
      handleEarlyPromptReady,
    );
    window.addEventListener("appinstalled", handleAppInstalled);
    window.addEventListener("jobsewa:open-pwa-install", handleManualOpenEvent);

    return () => {
      if (timer) clearTimeout(timer);
      window.removeEventListener(
        "beforeinstallprompt",
        handleBeforeInstallPrompt,
      );
      window.removeEventListener(
        "onlinehome:beforeinstallprompt-ready",
        handleEarlyPromptReady,
      );
      window.removeEventListener("appinstalled", handleAppInstalled);
      window.removeEventListener(
        "jobsewa:open-pwa-install",
        handleManualOpenEvent,
      );
    };
  }, []);

  if (isStandalone || !isVisible) return null;

  const handleDismiss = () => {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(DISMISS_KEY, String(Date.now()));
    }
    setIsVisible(false);
    setShowManualGuide(false);
  };

  const handleInstallClick = async () => {
    const earlyWin = window as unknown as {
      __ohDeferredInstallPrompt?: BeforeInstallPromptEvent | null;
    };
    const activePrompt = deferredPrompt || earlyWin.__ohDeferredInstallPrompt;

    // Case 1: Native Chrome/Edge/Android beforeinstallprompt is available
    if (activePrompt) {
      try {
        await activePrompt.prompt();
        const choice = await activePrompt.userChoice;
        if (choice.outcome === "accepted") {
          window.localStorage.setItem(INSTALLED_KEY, "1");
          setIsStandalone(true);
          setIsVisible(false);
        }
        earlyWin.__ohDeferredInstallPrompt = null;
        setDeferredPrompt(null);
        return;
      } catch {
        // Fallback below
      }
    }

    // Case 2: Opened inside Facebook / Messenger / Instagram In-App Browser on Android
    // Break out into Google Chrome where 1-tap PWA install is supported
    if (isInAppBrowser && isAndroid && typeof window !== "undefined") {
      const cleanHost = window.location.host;
      const cleanPath = window.location.pathname;
      const scheme = window.location.protocol.replace(":", "") || "https";
      const intentUrl = `intent://${cleanHost}${cleanPath}?installPwa=1#Intent;scheme=${scheme};package=com.android.chrome;end`;
      window.location.href = intentUrl;
      setShowManualGuide(true);
      return;
    }

    // Case 3: iOS Safari or Desktop/Mobile browser where manual instructions help
    setShowManualGuide(true);
  };

  return (
    <>
      {/* Sleek Bottom-Left App Install Banner (Clear of Bottom-Right WhatsApp Chat Now & Top Sticky Navbar) */}
      <div className="fixed bottom-4 left-3 right-[86px] sm:right-auto sm:bottom-5 sm:left-5 z-[1050] sm:max-w-sm animate-in slide-in-from-bottom-4 duration-300">
        <div className="relative overflow-hidden rounded-2xl border border-white/20 bg-gradient-to-r from-[#0d3056] via-[#134074] to-[#1e3a8a] p-3.5 sm:p-4 text-white shadow-2xl">
          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Dismiss install app prompt"
            className="absolute right-2.5 top-2.5 rounded-full p-1 text-white/70 hover:bg-white/15 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="flex items-center gap-3 pr-5">
            {/* Official App Icon using the Navbar Logo on #0d3056 Navy */}
            <div className="relative h-13 w-13 sm:h-14 sm:w-14 shrink-0 overflow-hidden rounded-2xl border-2 border-white/30 bg-[#0d3056] shadow-md flex items-center justify-center p-1.5">
              <Image
                src={withBasePath("/jobsewa-logo@3x.png")}
                alt="Job Sewa App Icon"
                width={52}
                height={42}
                className="object-contain"
              />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/20 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-amber-300">
                  <Sparkles className="h-2.5 w-2.5" />
                  {dict.pwa.officialApp}
                </span>
              </div>
              <h3 className="mt-0.5 text-sm sm:text-base font-extrabold leading-tight text-white truncate">
                {dict.pwa.installJobSewaTitle}
              </h3>
              <p className="mt-0.5 text-[11px] sm:text-xs text-blue-100 leading-snug">
                {isInAppBrowser
                  ? dict.pwa.installJobSewaDescInApp
                  : dict.pwa.installJobSewaDesc}
              </p>
            </div>
          </div>

          <div className="mt-3 flex items-center gap-2">
            <button
              type="button"
              onClick={handleInstallClick}
              className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#229544] hover:bg-[#1b7a37] px-3.5 py-2.5 text-xs sm:text-sm font-extrabold text-white shadow-md transition-all active:scale-[0.98] cursor-pointer"
            >
              <Download className="h-4 w-4 shrink-0" />
              <span>
                {isInAppBrowser && isAndroid
                  ? dict.pwa.openAndInstall
                  : dict.pwa.installJobSewaTitle}
              </span>
            </button>

            <button
              type="button"
              onClick={handleDismiss}
              className="rounded-xl border border-white/20 bg-white/10 hover:bg-white/20 px-3 py-2.5 text-xs font-bold text-white/90 transition-colors cursor-pointer"
            >
              {dict.pwa.later}
            </button>
          </div>
        </div>
      </div>

      {/* Step-by-Step Guide Modal when in Facebook Browser, iOS Safari, or Manual Install */}
      {showManualGuide && (
        <div className="fixed inset-0 z-[1400] flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="relative w-full max-w-md overflow-hidden rounded-3xl border border-slate-200 bg-white p-6 text-slate-900 shadow-2xl space-y-4">
            <button
              type="button"
              onClick={() => setShowManualGuide(false)}
              aria-label="Close installation guide"
              className="absolute right-4 top-4 rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-3.5">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#0d3056] p-2 shadow-md">
                <Image
                  src={withBasePath("/jobsewa-logo@3x.png")}
                  alt="Job Sewa"
                  width={48}
                  height={38}
                  className="object-contain"
                />
              </div>
              <div>
                <h3 className="text-lg font-extrabold text-slate-900">
                  {dict.pwa.installJobSewaTitle}
                </h3>
                <p className="text-xs text-slate-500">{dict.pwa.guideSub}</p>
              </div>
            </div>

            {isInAppBrowser ? (
              <div className="rounded-2xl bg-blue-50 border border-blue-200 p-4 space-y-2.5 text-xs sm:text-sm text-slate-800">
                <p className="font-extrabold text-blue-950 flex items-center gap-1.5">
                  <ExternalLink className="h-4 w-4 text-blue-700 shrink-0" />
                  <span>{dict.pwa.inAppHeading}</span>
                </p>
                <ol className="list-decimal list-inside space-y-1.5 font-medium">
                  <li>{dict.pwa.inAppStep1}</li>
                  <li>{dict.pwa.inAppStep2}</li>
                  <li>{dict.pwa.inAppStep3JobSewa}</li>
                </ol>
              </div>
            ) : isIos ? (
              <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-2.5 text-xs sm:text-sm text-slate-800">
                <p className="font-extrabold text-slate-900 flex items-center gap-1.5">
                  <Share className="h-4 w-4 text-blue-600 shrink-0" />
                  <span>{dict.pwa.iosHeading}</span>
                </p>
                <ol className="list-decimal list-inside space-y-1.5 font-medium">
                  <li>{dict.pwa.iosStep1}</li>
                  <li>{dict.pwa.iosStep2}</li>
                  <li>{dict.pwa.iosStep3}</li>
                </ol>
              </div>
            ) : (
              <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-2.5 text-xs sm:text-sm text-slate-800">
                <p className="font-extrabold text-slate-900 flex items-center gap-1.5">
                  <Smartphone className="h-4 w-4 text-emerald-600 shrink-0" />
                  <span>{dict.pwa.genericHeading}</span>
                </p>
                <ol className="list-decimal list-inside space-y-1.5 font-medium">
                  <li>{dict.pwa.genericStep1}</li>
                  <li>{dict.pwa.genericStep2}</li>
                </ol>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowManualGuide(false)}
              className="w-full rounded-xl bg-[#0d3056] hover:bg-[#143e6f] py-3 text-sm font-extrabold text-white cursor-pointer"
            >
              {dict.pwa.gotIt}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
