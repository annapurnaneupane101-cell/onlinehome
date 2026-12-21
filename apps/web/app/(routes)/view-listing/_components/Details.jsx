"use client";

import React from "react";
import OpenStreetMapSection from "@/app/_components/OpenStreetMapSection.js";
import {
  Bath,
  BedDouble,
  CarFront,
  CheckCircle2,
  Copy,
  ExternalLink,
  Home,
  LandPlot,
  Lock,
  LogIn,
  MapPin,
  MessageCircle,
  Phone,
  Share2,
  ShieldCheck,
} from "lucide-react";
import {
  buildPlatformWhatsAppUrl,
  PROPERTY_FACILITY_CATALOG,
} from "@onlinehome/schemas";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { useLocale } from "@/contexts/LocaleContext";
import AgentDetail from "./AgentDetail";
import VideoSection from "./VideoSection";

function Details({ listingDetail }) {
  const { user, openAuthModal } = useAuth();
  const { locale, dict } = useLocale();
  const isNe = locale === "ne";

  if (!listingDetail) {
    return null;
  }

  const isExactUnlocked = Boolean(listingDetail.isExactLocationUnlocked);
  let parsedCoords = listingDetail.coordinates;
  if (typeof parsedCoords === "string") {
    try {
      parsedCoords = JSON.parse(parsedCoords);
    } catch {
      parsedCoords = null;
    }
  }
  const navLat = Number(parsedCoords?.lat ?? parsedCoords?.latitude);
  const navLng = Number(parsedCoords?.lng ?? parsedCoords?.longitude);
  const hasValidCoords = Number.isFinite(navLat) && Number.isFinite(navLng);

  const kalankiLocationWhatsAppHref = buildPlatformWhatsAppUrl(
    [
      "Namaste OnlineHome Kalanki Office,",
      `I would like exact location access for Property #${listingDetail.id}: ${
        listingDetail.post_title || listingDetail.propertyType || "Property"
      }.`,
      user?.email ? `My account email: ${user.email}` : "",
    ]
      .filter(Boolean)
      .join("\n"),
  );

  const titleText =
    (isNe && listingDetail.post_title_ne) ||
    listingDetail.post_title ||
    listingDetail.propertyType ||
    "Property";
  const descText =
    (isNe && listingDetail.description_ne) || listingDetail.description || "";

  const shareUrl =
    typeof window !== "undefined"
      ? window.location.href
      : `https://onlinehome.com.np/view-listing/${listingDetail.id}`;

  const handleShare = (platform) => {
    const text = `${titleText} — OnlineHome Nepal`;
    if (platform === "copy") {
      navigator.clipboard
        ?.writeText(shareUrl)
        .then(() =>
          toast.success(isNe ? "लिङ्क कपी भयो!" : "Link copied to clipboard!"),
        )
        .catch(() => null);
      return;
    }

    const targets = {
      whatsapp: `https://wa.me/?text=${encodeURIComponent(`${text}\n${shareUrl}`)}`,
      facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`,
      x: `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(shareUrl)}`,
    };
    const url = targets[platform];
    if (url) {
      window.open(url, "_blank", "noopener,noreferrer");
    }
  };

  const features = [
    {
      icon: Home,
      label: isNe ? "प्रोपर्टी प्रकार" : "Property Type",
      value: listingDetail.propertyType || "—",
    },
    {
      icon: LandPlot,
      label: isNe ? "क्षेत्रफल" : "Area",
      value: listingDetail.area || "—",
    },
    {
      icon: BedDouble,
      label: isNe ? "कोठाहरू" : "Rooms",
      value: listingDetail.rooms
        ? `${listingDetail.rooms} ${isNe ? "कोठा" : "Rooms"}`
        : "—",
    },
    {
      icon: Bath,
      label: isNe ? "बाथरुम" : "Bathrooms",
      value: listingDetail.bathrooms || "—",
    },
    {
      icon: CarFront,
      label: isNe ? "पार्किङ" : "Parking",
      value: listingDetail.parking || "—",
    },
  ];

  const facilityBadges = Array.isArray(listingDetail.facilities)
    ? listingDetail.facilities.map((slug) => {
        const match = PROPERTY_FACILITY_CATALOG.find((f) => f.slug === slug);
        return match ? (isNe ? match.labelNe : match.labelEn) : slug;
      })
    : [];

  return (
    <div className="space-y-6">
      {/* Key Specifications Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {features.map((feature) => {
          const Icon = feature.icon;
          return (
            <div
              key={feature.label}
              className="bg-slate-50/80 rounded-2xl p-3.5 border border-slate-200/80 flex flex-col items-center text-center"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100/80 text-emerald-700 mb-2">
                <Icon className="h-5 w-5" />
              </div>
              <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
                {feature.label}
              </p>
              <p className="mt-0.5 text-sm font-extrabold text-slate-900">
                {feature.value}
              </p>
            </div>
          );
        })}
      </div>

      {/* Facilities Chips */}
      {facilityBadges.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200/90 p-4 sm:p-5 space-y-3">
          <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
            {isNe ? "उपलब्ध सुविधाहरू" : "Facilities & Amenities"}
          </h2>
          <div className="flex flex-wrap gap-2">
            {facilityBadges.map((label) => (
              <span
                key={label}
                className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs sm:text-sm font-bold text-emerald-800"
              >
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                <span>{label}</span>
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Property Description / Highlights */}
      {descText && (
        <div className="bg-white rounded-2xl border border-slate-200/90 p-4 sm:p-6 space-y-3">
          <h2 className="text-base sm:text-lg font-extrabold text-slate-900 flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
            <span>{isNe ? "प्रोपर्टीको विस्तृत विवरण" : "Property Highlights"}</span>
          </h2>
          <p className="text-slate-700 leading-relaxed whitespace-pre-line text-sm sm:text-base">
            {descText}
          </p>
        </div>
      )}

      {/* Embedded YouTube Video Tour (auto-detects listingVideos + description YouTube URLs, including Shorts) */}
      <VideoSection
        videos={listingDetail.listingVideos || []}
        description={listingDetail.description || ""}
        descriptionNe={listingDetail.description_ne || ""}
        title={titleText}
      />

      {/* Privacy-Protected / Exact Unlocked Location Map */}
      <div className="bg-white rounded-2xl shadow-xs border border-slate-200/90 overflow-hidden">
        <div className="p-4 sm:p-5 pb-2 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <h2 className="text-base sm:text-lg font-extrabold text-slate-900 flex items-center gap-2">
            <MapPin className="h-5 w-5 text-emerald-600 shrink-0" />
            <span>
              {isExactUnlocked
                ? isNe
                  ? "प्रमाणित सही स्थान (नक्सा)"
                  : "Verified Exact Location on Map"
                : isNe
                  ? "अनुमानित स्थान (नक्सा)"
                  : "Approximate Location on Map"}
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
                {listingDetail.real_address_ ? (
                  <p className="font-semibold text-slate-800 mt-0.5">
                    {listingDetail.real_address_}
                  </p>
                ) : null}
              </div>
              {hasValidCoords && (
                <a
                  href={`https://www.google.com/maps?q=${encodeURIComponent(`${navLat},${navLng}`)}`}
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
                  href={kalankiLocationWhatsAppHref}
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

          <div className="rounded-xl overflow-hidden border border-slate-200">
            <div className="h-[280px] sm:h-[340px] relative">
              <OpenStreetMapSection
                coordinates={listingDetail.coordinates}
                listing={[listingDetail]}
                approximateMode={!isExactUnlocked}
                exactUnlocked={isExactUnlocked}
                className="w-full h-full absolute inset-0"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Share Bar */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm font-extrabold text-slate-800">
          <Share2 className="h-4 w-4 text-emerald-700" />
          <span>{isNe ? "साथीहरूसँग सेयर गर्नुहोस्" : "Share this property"}</span>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => handleShare("whatsapp")}
            className="rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] text-white px-3.5 py-2 text-xs font-extrabold transition-colors cursor-pointer"
          >
            WhatsApp
          </button>
          <button
            type="button"
            onClick={() => handleShare("facebook")}
            className="rounded-xl bg-[#1877F2] hover:bg-[#0f6ae0] text-white px-3.5 py-2 text-xs font-extrabold transition-colors cursor-pointer"
          >
            Facebook
          </button>
          <button
            type="button"
            onClick={() => handleShare("copy")}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 px-3.5 py-2 text-xs font-extrabold transition-colors cursor-pointer"
          >
            <Copy className="h-3.5 w-3.5" />
            <span>{isNe ? "लिङ्क कपी" : "Copy Link"}</span>
          </button>
        </div>
      </div>

      {/* Verified OnlineHome Desk / Agent Contact */}
      <div className="bg-white rounded-2xl shadow-xs border border-slate-200/90 p-4 sm:p-5 space-y-3">
        <h2 className="text-base sm:text-lg font-extrabold text-slate-900 flex items-center gap-2">
          <Phone className="h-5 w-5 text-emerald-600 shrink-0" />
          <span>
            {isNe ? "अनलाइनहोम सम्पर्क डेस्क" : "OnlineHome Verified Support Desk"}
          </span>
        </h2>
        <AgentDetail listingDetail={listingDetail} />
      </div>
    </div>
  );
}

export default Details;
