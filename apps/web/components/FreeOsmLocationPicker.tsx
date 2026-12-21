"use client";

import React, { useCallback, useState } from "react";
import dynamic from "next/dynamic";
import { LocateFixed, Loader2, MapPin, Search, ShieldCheck, CheckCircle2 } from "lucide-react";
import { useLocale } from "@/contexts/LocaleContext";
import type { ReverseGeocodeDto } from "@onlinehome/schemas";

const FreeOsmLocationPickerLeaflet = dynamic(
  () => import("./FreeOsmLocationPickerLeaflet"),
  {
    ssr: false,
    loading: () => (
      <div className="h-[260px] sm:h-[300px] w-full animate-pulse rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center text-xs font-semibold text-slate-400">
        Loading free OpenStreetMap...
      </div>
    ),
  },
);

export interface PickedExactLocation {
  lat: number;
  lng: number;
  address?: string;
  areaName?: string;
}

interface FreeOsmLocationPickerProps {
  value: { lat: number; lng: number } | null;
  onChange: (picked: PickedExactLocation) => void;
  title?: string;
  subtitle?: string;
  required?: boolean;
  heightClass?: string;
}

interface NominatimResult {
  place_id: number;
  display_name: string;
  lat: string;
  lon: string;
}

export function FreeOsmLocationPicker({
  value,
  onChange,
  title,
  subtitle,
  required = false,
  heightClass = "h-[260px] sm:h-[300px]",
}: FreeOsmLocationPickerProps) {
  const { locale, dict } = useLocale();
  const isNe = locale === "ne";

  const [detectingGps, setDetectingGps] = useState(false);
  const [searching, setSearching] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<NominatimResult[]>([]);
  const [resolvedLabel, setResolvedLabel] = useState<string>("");
  const [geoError, setGeoError] = useState<string | null>(null);

  const reverseGeocode = useCallback(
    async (lat: number, lng: number): Promise<{ address?: string; areaName?: string }> => {
      try {
        const res = await fetch(
          `/api/v1/locations/reverse?lat=${encodeURIComponent(String(lat))}&lng=${encodeURIComponent(String(lng))}&lang=${locale}`,
          { credentials: "include" },
        );
        if (res.ok) {
          const json = (await res.json()) as { ok?: boolean; data?: ReverseGeocodeDto };
          if (json.ok && json.data) {
            return {
              address: json.data.fullAddress || json.data.areaName,
              areaName: json.data.areaName,
            };
          }
        }
      } catch {
        // Non-fatal fallback
      }
      return {};
    },
    [locale],
  );

  const handleMapSelect = useCallback(
    async ({ lat, lng }: { lat: number; lng: number }) => {
      setGeoError(null);
      onChange({ lat, lng });
      const rev = await reverseGeocode(lat, lng);
      if (rev.address) {
        setResolvedLabel(rev.address);
        onChange({ lat, lng, address: rev.address, areaName: rev.areaName });
      }
    },
    [onChange, reverseGeocode],
  );

  const handleUseMyGps = async () => {
    if (typeof window === "undefined" || !("geolocation" in navigator)) {
      setGeoError(dict.location.unavailable);
      return;
    }
    setDetectingGps(true);
    setGeoError(null);
    try {
      const coords = await new Promise<GeolocationCoordinates>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(
          (pos) => resolve(pos.coords),
          (err) => reject(err),
          { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 },
        );
      });
      const lat = Number(coords.latitude.toFixed(6));
      const lng = Number(coords.longitude.toFixed(6));
      const rev = await reverseGeocode(lat, lng);
      if (rev.address) setResolvedLabel(rev.address);
      onChange({
        lat,
        lng,
        address: rev.address,
        areaName: rev.areaName,
      });
    } catch {
      setGeoError(dict.location.permissionDenied);
    } finally {
      setDetectingGps(false);
    }
  };

  const handleFreeSearch = async () => {
    const q = searchQuery.trim();
    if (q.length < 2) return;
    setSearching(true);
    setGeoError(null);
    try {
      const url = `https://nominatim.openstreetmap.org/search?format=json&countrycodes=np&limit=5&q=${encodeURIComponent(q)}`;
      const res = await fetch(url, {
        headers: { Accept: "application/json" },
      });
      if (res.ok) {
        const data = (await res.json()) as NominatimResult[];
        setSearchResults(Array.isArray(data) ? data : []);
        if (!Array.isArray(data) || data.length === 0) {
          setGeoError(
            isNe
              ? "यो स्थान भेटिएन। कृपया नक्सामा सीधा ट्याप गरी पिन राख्नुहोस्।"
              : "Place not found. Please tap directly on the map to drop your exact pin.",
          );
        }
      }
    } catch {
      setGeoError(
        isNe
          ? "खोज्न सकिएन। नक्सामा सीधा ट्याप गरी पिन राख्नुहोस्।"
          : "Search unavailable. Tap directly on the map to place your pin.",
      );
    } finally {
      setSearching(false);
    }
  };

  return (
    <div className="space-y-3 rounded-2xl border border-emerald-200/90 bg-emerald-50/30 p-3.5 sm:p-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <p className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
            <MapPin className="h-4 w-4 text-emerald-700 shrink-0" />
            <span>
              {title ||
                (isNe
                  ? "ठ्याक्कै लोकेसन पिन गर्नुहोस् (निःशुल्क नक्सा)"
                  : "Pin Exact Location on Map (100% Free)")}
              {required ? <span className="text-rose-600 ml-1">*</span> : null}
            </span>
          </p>
          <p className="text-xs text-slate-600 mt-0.5">
            {subtitle || dict.location.pickPinHint}
          </p>
        </div>

        <button
          type="button"
          disabled={detectingGps}
          onClick={() => void handleUseMyGps()}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 px-3.5 py-2 text-xs font-extrabold text-white shadow-xs transition-colors cursor-pointer shrink-0"
        >
          {detectingGps ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <LocateFixed className="h-3.5 w-3.5" />
          )}
          <span>
            {detectingGps ? dict.location.detecting : dict.location.useCurrentGpsPin}
          </span>
        </button>
      </div>

      {/* Free OpenStreetMap Nominatim Search Bar */}
      <div className="space-y-1.5">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  void handleFreeSearch();
                }
              }}
              placeholder={
                isNe
                  ? "टोल, चोक वा सहर खोज्नुहोस् (जस्तै: कलंकी, पाटन, पोखरा)..."
                  : "Search tole, chowk, or city in Nepal (e.g. Kalanki, Patan, Pokhara)..."
              }
              className="w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 py-2 text-xs sm:text-sm font-medium text-slate-900 focus:border-emerald-600 focus:outline-none"
            />
          </div>
          <button
            type="button"
            disabled={searching || searchQuery.trim().length < 2}
            onClick={() => void handleFreeSearch()}
            className="rounded-xl border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-50 px-3.5 py-2 text-xs font-extrabold text-slate-800 cursor-pointer"
          >
            {searching ? "..." : isNe ? "खोज्नुहोस्" : "Find"}
          </button>
        </div>

        {searchResults.length > 0 && (
          <div className="rounded-xl border border-slate-200 bg-white shadow-md divide-y divide-slate-100 max-h-44 overflow-y-auto">
            {searchResults.map((item) => (
              <button
                key={item.place_id}
                type="button"
                onClick={() => {
                  const lat = Number(Number(item.lat).toFixed(6));
                  const lng = Number(Number(item.lon).toFixed(6));
                  const shortAddr = item.display_name.split(",").slice(0, 3).join(", ").trim();
                  setResolvedLabel(shortAddr);
                  setSearchResults([]);
                  setSearchQuery("");
                  onChange({
                    lat,
                    lng,
                    address: shortAddr,
                    areaName: item.display_name.split(",")[0]?.trim() || shortAddr,
                  });
                }}
                className="w-full text-left px-3 py-2 text-xs text-slate-700 hover:bg-emerald-50 flex items-start gap-2 cursor-pointer"
              >
                <MapPin className="h-3.5 w-3.5 text-emerald-700 shrink-0 mt-0.5" />
                <span className="line-clamp-2">{item.display_name}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Interactive Free OpenStreetMap + Leaflet Canvas */}
      <FreeOsmLocationPickerLeaflet
        lat={value?.lat ?? null}
        lng={value?.lng ?? null}
        onSelect={(coords) => void handleMapSelect(coords)}
        heightClass={heightClass}
      />

      {geoError && (
        <p className="text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
          {geoError}
        </p>
      )}

      {value && Number.isFinite(value.lat) && Number.isFinite(value.lng) ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white border border-emerald-200 px-3 py-2 text-xs">
          <span className="inline-flex items-center gap-1.5 font-extrabold text-emerald-800">
            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
            <span>
              {isNe ? "ठ्याक्कै पिन सेभ गर्न तयार:" : "Exact pin ready:"}{" "}
              {value.lat.toFixed(5)}, {value.lng.toFixed(5)}
            </span>
          </span>
          {resolvedLabel ? (
            <span className="text-slate-600 font-medium truncate max-w-[260px]">
              {resolvedLabel}
            </span>
          ) : null}
        </div>
      ) : (
        <p className="text-xs font-semibold text-slate-600">
          {isNe
            ? "माथिको नक्सामा ट्याप गर्नुहोस् वा 'मेरो हालको GPS पिन गर्नुहोस्' बटन थिच्नुहोस्।"
            : "Tap anywhere on the map above or click 'Pin My Current GPS' to mark your exact location."}
        </p>
      )}

      {/* Privacy Guarantee Notice (ZERO fee mention!) */}
      <div className="flex items-start gap-2 rounded-xl bg-white/90 border border-emerald-200/80 px-3 py-2 text-[11px] sm:text-xs text-emerald-950">
        <ShieldCheck className="h-4 w-4 text-emerald-700 shrink-0 mt-0.5" />
        <span className="leading-relaxed">
          {isNe
            ? "तपाईंको सही लोकेसन हाम्रो सुरक्षित डाटाबेसमा गोप्य राखिन्छ। सार्वजनिक वेबसाइट/एपमा गोपनीयता सुरक्षाका लागि करिब १५० मिटर फरक पारिएर मात्र देखाइन्छ।"
            : "Your exact pin is stored privately in our secure database. On the public website & app, it is intentionally offset (~150m) to protect privacy."}
        </span>
      </div>
    </div>
  );
}
