"use client";

import React, { useEffect, useState } from "react";
import { MapPin, LocateFixed, X, Loader2, ShieldCheck, Check, Navigation } from "lucide-react";
import { NEPAL_QUICK_AREAS } from "@onlinehome/schemas";
import { useLocale } from "@/contexts/LocaleContext";
import { useVisitorLocation } from "@/contexts/LocationContext";
import { FreeOsmLocationPicker } from "@/components/FreeOsmLocationPicker";

export function LocationPromptModal() {
  const { locale, dict } = useLocale();
  const {
    location,
    detecting,
    error,
    modalOpen,
    bannerVisible,
    cityMoveCandidate,
    openModal,
    closeModal,
    dismissBanner,
    acceptCityMove,
    dismissCityMove,
    detectExactLocation,
    setManualLocation,
  } = useVisitorLocation();

  const [customArea, setCustomArea] = useState("");
  const [showMapPicker, setShowMapPicker] = useState(false);
  const [pendingPin, setPendingPin] = useState<{
    lat: number;
    lng: number;
    address?: string;
    areaName?: string;
  } | null>(null);

  useEffect(() => {
    if (!modalOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeModal();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [modalOpen, closeModal]);

  const handleCustomSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = customArea.trim();
    if (!trimmed) return;
    await setManualLocation({
      areaName: trimmed,
      fullAddress: trimmed,
      city: "Kathmandu",
      latitude: 27.7172,
      longitude: 85.324,
    });
    setCustomArea("");
  };

  return (
    <>
      {/* Polite, non-blocking first-visit bottom location bar */}
      {bannerVisible && !modalOpen && (
        <div
          role="region"
          aria-label={dict.location.promptTitle}
          className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[1150] w-[calc(100%-1.5rem)] max-w-xl rounded-2xl border border-emerald-200 bg-white/95 backdrop-blur-md shadow-2xl p-4"
        >
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
              <LocateFixed className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-2">
                <p className="text-sm font-extrabold text-slate-900">
                  {dict.location.promptTitle}
                </p>
                <button
                  type="button"
                  onClick={dismissBanner}
                  aria-label="Close"
                  className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                {dict.location.promptSubtitle}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={detecting}
                  onClick={() => void detectExactLocation()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 px-3.5 py-2 text-xs font-extrabold text-white shadow-sm cursor-pointer"
                >
                  {detecting ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <LocateFixed className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {detecting ? dict.location.detecting : dict.location.useExact}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={openModal}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 px-3 py-2 text-xs font-bold text-slate-800 cursor-pointer"
                >
                  <MapPin className="w-3.5 h-3.5 text-emerald-700" />
                  <span>{dict.location.chooseManually}</span>
                </button>
                <button
                  type="button"
                  onClick={dismissBanner}
                  className="px-2.5 py-2 text-xs font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
                >
                  {dict.location.skipForNow}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Polite 15 km / City-Change Detection Bar for Returning Visitors (Never repeats intro!) */}
      {cityMoveCandidate && !bannerVisible && !modalOpen && (
        <div
          role="region"
          aria-label={dict.location.cityMovedTitle}
          className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[1150] w-[calc(100%-1.5rem)] max-w-xl rounded-2xl border border-emerald-300 bg-white/95 backdrop-blur-md shadow-2xl p-4"
        >
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
              <Navigation className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-2">
                <p className="text-sm font-extrabold text-slate-900">
                  {dict.location.cityMovedTitle}
                </p>
                <button
                  type="button"
                  onClick={dismissCityMove}
                  aria-label="Close"
                  className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                {dict.location.cityMovedSubtitle.replace(
                  "{city}",
                  cityMoveCandidate.snapshot.city || cityMoveCandidate.snapshot.areaName,
                )}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={acceptCityMove}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 px-3.5 py-2 text-xs font-extrabold text-white shadow-sm cursor-pointer"
                >
                  <LocateFixed className="w-3.5 h-3.5" />
                  <span>{dict.location.updateToNewCity}</span>
                </button>
                <button
                  type="button"
                  onClick={dismissCityMove}
                  className="rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 px-3 py-2 text-xs font-bold text-slate-700 cursor-pointer"
                >
                  {dict.location.keepSavedArea}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Full Area Picker + Exact GPS Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="location-modal-title"
          className="fixed inset-0 z-[1200] flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4"
          onClick={closeModal}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg max-h-[88vh] overflow-y-auto rounded-3xl bg-white shadow-2xl border border-slate-200 p-5 sm:p-6 space-y-5"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
                  <MapPin className="w-5 h-5" />
                </div>
                <div>
                  <h2
                    id="location-modal-title"
                    className="text-lg font-extrabold text-slate-900 leading-tight"
                  >
                    {dict.location.promptTitle}
                  </h2>
                  <p className="text-xs text-slate-600 mt-0.5">
                    {dict.location.promptSubtitle}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeModal}
                aria-label="Close"
                className="p-2 rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {location && (
              <div className="flex items-center gap-2.5 rounded-2xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5">
                <Check className="w-4 h-4 text-emerald-700 shrink-0" />
                <div className="min-w-0">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-emerald-700">
                    {dict.location.currentLocation}
                  </p>
                  <p className="text-sm font-extrabold text-slate-900 truncate">
                    {location.fullAddress || location.areaName}
                  </p>
                </div>
              </div>
            )}

            {error && (
              <div className="rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-xs font-semibold text-amber-900">
                {error}
              </div>
            )}

            {/* Primary 1-tap Exact GPS Action */}
            <button
              type="button"
              disabled={detecting}
              onClick={() => void detectExactLocation()}
              className="w-full inline-flex items-center justify-center gap-2.5 rounded-2xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 px-4 py-3.5 text-sm font-extrabold text-white shadow-md transition-colors cursor-pointer"
            >
              {detecting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <LocateFixed className="w-4 h-4" />
              )}
              <span>
                {detecting ? dict.location.detecting : dict.location.useExact}
              </span>
            </button>

            {/* Popular Nepal Areas */}
            <div className="space-y-2.5">
              <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                {dict.location.popularAreas}
              </p>
              <div className="flex flex-wrap gap-2">
                {NEPAL_QUICK_AREAS.map((area) => {
                  const label = locale === "ne" ? area.labelNe : area.labelEn;
                  const active = location?.areaName === label || location?.areaName === area.labelEn;
                  return (
                    <button
                      key={area.labelEn}
                      type="button"
                      onClick={() =>
                        void setManualLocation({
                          areaName: label,
                          fullAddress: label,
                          city: area.city,
                          latitude: area.latitude,
                          longitude: area.longitude,
                        })
                      }
                      className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                        active
                          ? "border-emerald-600 bg-emerald-50 text-emerald-800"
                          : "border-slate-200 bg-slate-50 text-slate-700 hover:border-emerald-400 hover:bg-emerald-50/50"
                      }`}
                    >
                      <MapPin className="w-3.5 h-3.5 shrink-0 text-emerald-600" />
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Custom Area / Tole Entry */}
            <form onSubmit={handleCustomSubmit} className="space-y-2">
              <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-500">
                {dict.location.chooseManually}
              </label>
              <div className="flex gap-2">
                <input
                  value={customArea}
                  onChange={(e) => setCustomArea(e.target.value)}
                  placeholder={
                    locale === "ne"
                      ? "जस्तै: बल्खु, काठमाडौं वा झम्सिखेल, ललितपुर"
                      : "e.g., Balkhu, Kathmandu or Jhamsikhel, Lalitpur"
                  }
                  className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
                <button
                  type="submit"
                  className="rounded-xl bg-slate-900 hover:bg-slate-800 px-4 py-2.5 text-xs font-extrabold text-white cursor-pointer"
                >
                  {dict.common.save}
                </button>
              </div>
            </form>

            {/* Optional Free OpenStreetMap Interactive Pin Picker */}
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => setShowMapPicker((v) => !v)}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/60 hover:bg-emerald-50 px-3.5 py-2.5 text-xs font-extrabold text-emerald-900 transition-colors cursor-pointer"
              >
                <MapPin className="w-4 h-4 text-emerald-700" />
                <span>
                  {showMapPicker
                    ? locale === "ne"
                      ? "नक्सा बन्द गर्नुहोस्"
                      : "Hide Interactive Map"
                    : locale === "ne"
                      ? "निःशुल्क नक्सामा सही स्थान पिन गर्नुहोस्"
                      : "Pin Exact Spot on Free Map"}
                </span>
              </button>

              {showMapPicker && (
                <div className="space-y-2.5">
                  <FreeOsmLocationPicker
                    value={
                      pendingPin
                        ? { lat: pendingPin.lat, lng: pendingPin.lng }
                        : location
                          ? { lat: location.latitude, lng: location.longitude }
                          : null
                    }
                    onChange={(picked) => setPendingPin(picked)}
                    heightClass="h-[220px]"
                  />
                  {pendingPin && (
                    <button
                      type="button"
                      onClick={() => {
                        const fallbackLabel = `${pendingPin.lat.toFixed(4)}, ${pendingPin.lng.toFixed(4)}`;
                        void setManualLocation({
                          areaName:
                            pendingPin.areaName ||
                            pendingPin.address ||
                            fallbackLabel,
                          fullAddress: pendingPin.address || fallbackLabel,
                          latitude: pendingPin.lat,
                          longitude: pendingPin.lng,
                        });
                        setPendingPin(null);
                        setShowMapPicker(false);
                      }}
                      className="w-full rounded-xl bg-emerald-700 hover:bg-emerald-800 px-4 py-2.5 text-xs font-extrabold text-white shadow-sm cursor-pointer"
                    >
                      {locale === "ne"
                        ? "यो पिन गरिएको लोकेसन सेभ गर्नुहोस्"
                        : "Save This Pinned Location"}
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Privacy Assurance */}
            <div className="flex items-start gap-2 rounded-xl bg-slate-50 border border-slate-200/80 px-3 py-2.5">
              <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
              <p className="text-[11px] text-slate-600 leading-relaxed">
                {dict.location.privacyNote}
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
