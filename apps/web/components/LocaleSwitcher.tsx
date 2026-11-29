"use client";

import React from "react";
import { Globe } from "lucide-react";
import { useLocale } from "@/contexts/LocaleContext";

export function LocaleSwitcher({
  compact = false,
  variant = "light",
  showIcon = true,
}: {
  compact?: boolean;
  variant?: "light" | "dark";
  showIcon?: boolean;
}) {
  const { locale, switchLocale } = useLocale();
  const isDark = variant === "dark";

  return (
    <div
      role="group"
      aria-label="Language switcher"
      className={`inline-flex items-center gap-0.5 rounded-full border p-0.5 font-bold transition-all shadow-xs ${
        isDark
          ? "border-white/25 bg-white/10 text-white"
          : "border-emerald-200 bg-emerald-50/90 text-slate-700 ring-1 ring-emerald-600/10"
      }`}
    >
      {showIcon && (
        <Globe
          className={`ml-2 mr-0.5 h-3.5 w-3.5 shrink-0 ${
            isDark ? "text-amber-300" : "text-emerald-700"
          }`}
          aria-hidden="true"
        />
      )}
      <button
        type="button"
        onClick={() => switchLocale("ne")}
        aria-pressed={locale === "ne"}
        className={`rounded-full px-2.5 sm:px-3 py-1 text-xs sm:text-[13px] leading-none transition-all cursor-pointer ${
          locale === "ne"
            ? isDark
              ? "bg-amber-400 text-[#0d3056] shadow-sm"
              : "bg-emerald-700 text-white shadow-sm"
            : isDark
              ? "text-white/85 hover:text-white"
              : "text-slate-600 hover:text-emerald-900"
        }`}
      >
        नेपाली
      </button>
      <button
        type="button"
        onClick={() => switchLocale("en")}
        aria-pressed={locale === "en"}
        className={`rounded-full px-2 sm:px-2.5 py-1 text-xs sm:text-[13px] leading-none transition-all cursor-pointer ${
          locale === "en"
            ? isDark
              ? "bg-amber-400 text-[#0d3056] shadow-sm"
              : "bg-emerald-700 text-white shadow-sm"
            : isDark
              ? "text-white/85 hover:text-white"
              : "text-slate-600 hover:text-emerald-900"
        }`}
      >
        {compact ? "EN" : "English"}
      </button>
    </div>
  );
}

export default LocaleSwitcher;
