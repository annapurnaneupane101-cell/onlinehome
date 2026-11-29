"use client";

import { useEffect, useState } from "react";
import { ArrowDownTrayIcon } from "@heroicons/react/24/outline";
import { useLocale } from "@/contexts/LocaleContext";

type Props = {
  className?: string;
  children?: React.ReactNode;
};

/**
 * Reusable trigger button that opens OnlineHome's JobSewa-style PWA Install Prompt
 * on demand. Auto-hides once the user is already running the installed standalone PWA.
 */
export default function PWAInstallButton({ className, children }: Props) {
  const { dict } = useLocale();
  const [isStandalone, setIsStandalone] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      Boolean(
        (window.navigator as unknown as { standalone?: boolean }).standalone,
      ) ||
      window.localStorage.getItem("onlinehome_pwa_installed") === "1";
    setIsStandalone(standalone);

    const onInstalled = () => setIsStandalone(true);
    window.addEventListener("appinstalled", onInstalled);
    return () => window.removeEventListener("appinstalled", onInstalled);
  }, []);

  if (isStandalone) return null;

  const triggerInstallPrompt = () => {
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("onlinehome:open-pwa-install"));
    }
  };

  return (
    <button
      type="button"
      onClick={triggerInstallPrompt}
      className={
        className ||
        "inline-flex items-center gap-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 px-3.5 py-2 text-xs font-bold text-white shadow-sm transition-colors cursor-pointer"
      }
    >
      <ArrowDownTrayIcon className="w-4 h-4 shrink-0" />
      <span>{children ?? dict.pwa.menuInstallCta}</span>
    </button>
  );
}
