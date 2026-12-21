"use client";

import React from "react";
import { MapPin, LocateFixed, Loader2 } from "lucide-react";
import { useLocale } from "@/contexts/LocaleContext";
import { useVisitorLocation } from "@/contexts/LocationContext";

export function LocationChip({
  variant = "light",
  compact = false,
}: {
  variant?: "light" | "dark";
  compact?: boolean;
}) {
  const { dict } = useLocale();
  const { location, detecting, openModal } = useVisitorLocation();
  const isDark = variant === "dark";

  const shortLabel = location
    ? location.areaName.split(",")[0]?.trim() || location.areaName
    : dict.location.setLocation;

  return (
    <button
      type="button"
      onClick={openModal}
      title={location?.fullAddress || dict.location.setLocation}
      aria-label={dict.location.currentLocation}
      className={`inline-flex items-center gap-1.5 rounded-xl border font-bold transition-colors cursor-pointer min-w-0 ${
        compact ? "h-9.5 px-2.5 text-xs max-w-[130px]" : "h-10 px-3 text-xs sm:text-sm max-w-[165px]"
      } ${
        isDark
          ? "border-white/25 bg-white/10 text-white hover:bg-white/20"
          : location
            ? "border-emerald-200 bg-emerald-50/90 text-emerald-900 hover:bg-emerald-100"
            : "border-slate-200 bg-slate-50 text-slate-700 hover:border-emerald-300 hover:bg-emerald-50/60"
      }`}
    >
      {detecting ? (
        <Loader2
          className={`w-3.5 h-3.5 shrink-0 animate-spin ${isDark ? "text-amber-300" : "text-emerald-700"}`}
        />
      ) : location?.source === "gps" ? (
        <LocateFixed
          className={`w-3.5 h-3.5 shrink-0 ${isDark ? "text-amber-300" : "text-emerald-700"}`}
        />
      ) : (
        <MapPin
          className={`w-3.5 h-3.5 shrink-0 ${isDark ? "text-amber-300" : "text-emerald-700"}`}
        />
      )}
      <span className="truncate">{detecting ? dict.location.detecting : shortLabel}</span>
    </button>
  );
}

export default LocationChip;
