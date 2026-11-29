"use client";

import React from "react";
import OpenStreetMapSection from "@/app/_components/OpenStreetMapSection.js";
import {
  Bath,
  BedDouble,
  CarFront,
  CheckCircle2,
  Copy,
  Home,
  LandPlot,
  MapPin,
  Phone,
  Share2,
} from "lucide-react";
import {
  buildPlatformWhatsAppUrl,
  PROPERTY_FACILITY_CATALOG,
} from "@onlinehome/schemas";
import { toast } from "sonner";
import { useLocale } from "@/contexts/LocaleContext";
import AgentDetail from "./AgentDetail";
import VideoSection from "./VideoSection";

function Details({ listingDetail }) {
  const { locale } = useLocale();
  const isNe = locale === "ne";

  if (!listingDetail) {
    return null;
  }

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

      {/* Approximate Location Map (~450m Privacy Circle) */}
      <div className="bg-white rounded-2xl shadow-xs border border-slate-200/90 overflow-hidden">
        <div className="p-4 sm:p-5 pb-2 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <h2 className="text-base sm:text-lg font-extrabold text-slate-900 flex items-center gap-2">
            <MapPin className="h-5 w-5 text-emerald-600 shrink-0" />
            <span>
              {isNe ? "अनुमानित स्थान (नक्सा)" : "Approximate Location on Map"}
            </span>
          </h2>
          <span className="inline-flex items-center rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-extrabold text-emerald-800 self-start sm:self-auto">
            ~450m {isNe ? "गोपनीयता क्षेत्र" : "Privacy Area"}
          </span>
        </div>
        <div className="px-4 sm:px-5 pb-5">
          <p className="text-xs sm:text-sm font-semibold text-emerald-900 bg-emerald-50/80 border border-emerald-200 rounded-xl px-3.5 py-2.5 mb-3">
            {isNe
              ? "घरधनीको गोपनीयताका लागि अनुमानित स्थान देखाइएको छ। वास्तविक ठेगाना अनलाइनहोम प्रमाणीकरणपछि मात्र उपलब्ध गराइन्छ।"
              : "Approximate location is shown on purpose to protect owner privacy. Exact house location is shared only after OnlineHome verification."}
          </p>
          <div className="rounded-xl overflow-hidden border border-slate-200">
            <div className="h-[280px] sm:h-[340px] relative">
              <OpenStreetMapSection
                coordinates={listingDetail.coordinates}
                listing={[listingDetail]}
                approximateMode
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
