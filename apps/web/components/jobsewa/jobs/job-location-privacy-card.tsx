"use client";

import React, { useEffect, useState } from "react";
import {
  ExternalLink,
  Lock,
  LogIn,
  MapPin,
  MessageCircle,
  ShieldCheck,
} from "lucide-react";
import { buildPlatformWhatsAppUrl } from "@onlinehome/schemas";
import { useAuth } from "@/contexts/AuthContext";
import { useLocale } from "@/contexts/LocaleContext";
import OpenStreetMapSection from "@/app/_components/OpenStreetMapSection.js";

interface JobLocationPrivacyCardProps {
  jobId: number;
  jobTitle: string;
  companyName: string;
  locationLabel: string;
  initialCoordinates?: { lat: number; lng: number } | null;
}

export function JobLocationPrivacyCard({
  jobId,
  jobTitle,
  companyName,
  locationLabel,
  initialCoordinates = null,
}: JobLocationPrivacyCardProps) {
  const { user, authMe, openAuthModal } = useAuth();
  const { locale, dict } = useLocale();
  const isNe = locale === "ne";

  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(
    initialCoordinates,
  );
  const [exactAddress, setExactAddress] = useState<string | null>(null);
  const [isExactUnlocked, setIsExactUnlocked] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/v1/jobs/${jobId}?lang=${locale}`, { credentials: "include" })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (cancelled || !json?.ok || !json?.data) return;
        const item = json.data as {
          coordinates?: { lat: number; lng: number } | null;
          exactAddress?: string | null;
          isExactLocationUnlocked?: boolean;
        };
        if (item.coordinates && Number.isFinite(item.coordinates.lat)) {
          setCoords(item.coordinates);
        }
        setExactAddress(item.exactAddress ?? null);
        setIsExactUnlocked(Boolean(item.isExactLocationUnlocked));
      })
      .catch(() => null);

    return () => {
      cancelled = true;
    };
  }, [jobId, user, authMe?.exactLocationApproved, locale]);

  const kalankiWhatsAppHref = buildPlatformWhatsAppUrl(
    [
      "Namaste Job Sewa / Kalanki Office,",
      `I would like exact workplace location access for Job #${jobId}: ${jobTitle} (${companyName}).`,
      user?.email ? `My account email: ${user.email}` : "",
    ]
      .filter(Boolean)
      .join("\n"),
  );

  const hasValidCoords = Boolean(
    coords && Number.isFinite(coords.lat) && Number.isFinite(coords.lng),
  );

  return (
    <section className="rounded-2xl border border-slate-200/90 bg-white shadow-xs overflow-hidden">
      <div className="p-4 sm:p-5 pb-2 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <h2 className="text-base sm:text-lg font-extrabold text-slate-900 flex items-center gap-2">
          <MapPin className="h-5 w-5 text-emerald-600 shrink-0" />
          <span>
            {isExactUnlocked
              ? isNe
                ? "व्यवसाय / कार्यस्थलको सही लोकेसन"
                : "Verified Exact Workplace Location"
              : isNe
                ? "कार्यस्थलको अनुमानित स्थान"
                : "Approximate Workplace Location"}
          </span>
        </h2>

        {isExactUnlocked ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 border border-emerald-300 px-3 py-1 text-xs font-extrabold text-emerald-900 self-start sm:self-auto">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" />
            <span>{dict.location.exactUnlockedBadge}</span>
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 border border-amber-200 px-3 py-1 text-xs font-extrabold text-amber-900 self-start sm:self-auto">
            <Lock className="h-3.5 w-3.5 text-amber-700" />
            <span>{dict.location.approxPrivacyBadge}</span>
          </span>
        )}
      </div>

      <div className="px-4 sm:px-5 pb-5 space-y-3">
        {isExactUnlocked ? (
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
            <div className="text-xs sm:text-sm text-emerald-950">
              <p className="font-extrabold text-emerald-900">
                {dict.location.exactUnlockedBadge}
              </p>
              <p className="font-semibold text-slate-800 mt-0.5">
                {exactAddress || locationLabel}
              </p>
            </div>
            {hasValidCoords && coords && (
              <a
                href={`https://www.google.com/maps?q=${encodeURIComponent(`${coords.lat},${coords.lng}`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white px-3.5 py-2 text-xs font-extrabold shadow-xs transition-colors shrink-0"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span>{isNe ? "Google Maps मा खोल्नुहोस्" : "Open Exact Pin in Maps"}</span>
              </a>
            )}
          </div>
        ) : (
          <div className="rounded-xl bg-emerald-50/90 border border-emerald-200 px-3.5 py-3 space-y-2.5">
            <p className="text-xs sm:text-sm font-semibold text-emerald-950 leading-relaxed">
              {dict.location.privacyOffsetBanner}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              {!user && (
                <button
                  type="button"
                  onClick={() => openAuthModal({ mode: "signin" })}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white px-3.5 py-2 text-xs font-extrabold transition-colors cursor-pointer"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  <span>{isNe ? "लगइन गर्नुहोस्" : "Sign In"}</span>
                </button>
              )}
              <a
                href={kalankiWhatsAppHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] text-white px-3.5 py-2 text-xs font-extrabold transition-colors"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                <span>{isNe ? "कलंकी अफिस सम्पर्क" : "Contact Kalanki Office"}</span>
              </a>
            </div>
          </div>
        )}

        {hasValidCoords && coords && (
          <div className="rounded-xl overflow-hidden border border-slate-200">
            <div className="h-[260px] sm:h-[310px] relative">
              <OpenStreetMapSection
                coordinates={coords}
                listing={[
                  {
                    id: jobId,
                    title: companyName || jobTitle,
                    address: locationLabel,
                    exactAddress: exactAddress || locationLabel,
                    coordinates: coords,
                  },
                ]}
                approximateMode={!isExactUnlocked}
                exactUnlocked={isExactUnlocked}
              />
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
