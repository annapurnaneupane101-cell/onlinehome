"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  ArrowLeft,
  Calendar,
  Clock,
  Eye,
  Heart,
  MapPin,
  MessageCircle,
  Phone,
  PlayCircle,
  Share2,
  ShieldCheck,
} from "lucide-react";
import {
  buildPlatformWhatsAppUrl,
  extractYouTubeVideos,
  PLATFORM_SUPPORT_CONFIG,
} from "@onlinehome/schemas";
import { formatCurrency } from "@/components/helpers/formatCurrency";
import { useAuth } from "@/contexts/AuthContext";
import { useLocale } from "@/contexts/LocaleContext";
import Slider from "../_components/Slider";
import Details from "../_components/Details";

function formatNumber(num) {
  const n = Number(num) || 0;
  if (n >= 1000000) return `${(n / 1000000).toFixed(1)}M`;
  if (n >= 1000) return `${(n / 1000).toFixed(1)}K`;
  return String(n);
}

function formatListedDate(createdAt) {
  if (!createdAt) return "";
  try {
    const created = new Date(createdAt);
    if (Number.isNaN(created.getTime())) return "";
    return created.toLocaleDateString("en-GB", {
      timeZone: "Asia/Kathmandu",
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return "";
  }
}

function getPostedAgoText(createdAt, isNe) {
  if (!createdAt) return "";
  const created = new Date(createdAt);
  if (Number.isNaN(created.getTime())) return "";
  const diffMs = Date.now() - created.getTime();
  if (diffMs < 0) return "";

  const totalHours = Math.floor(diffMs / (1000 * 60 * 60));
  const days = Math.floor(totalHours / 24);
  const hours = totalHours % 24;

  if (isNe) {
    if (days > 0) return `${days} दिन ${hours} घण्टा अघि पोस्ट गरिएको`;
    if (totalHours > 0) return `${totalHours} घण्टा अघि पोस्ट गरिएको`;
    return "भर्खरै पोस्ट गरिएको";
  }
  if (days > 0) {
    return `Posted ${days} day${days > 1 ? "s" : ""} ${hours} hour${hours !== 1 ? "s" : ""} ago`;
  }
  if (totalHours > 0) {
    return `Posted ${totalHours} hour${totalHours > 1 ? "s" : ""} ago`;
  }
  return "Posted just now";
}

function ViewListing({ initialListing = null, listingId = "" }) {
  const { user, authMe, openAuthModal } = useAuth();
  const { locale, localizePath } = useLocale();
  const isNe = locale === "ne";

  const [listingDetail, setListingDetail] = useState(initialListing);
  const [timeUntilVacant, setTimeUntilVacant] = useState({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
  });
  const [showVacancyCountdown, setShowVacancyCountdown] = useState(false);
  const [isSaved, setIsSaved] = useState(false);

  // Sync exact location unlock when signed-in viewer is admin, agent, owner, or Kalanki-approved
  useEffect(() => {
    if (!initialListing?.id) return;
    if (!user) {
      setListingDetail(initialListing);
      return;
    }

    let cancelled = false;
    fetch(`/api/v1/properties/${initialListing.id}?lang=${locale}`, {
      credentials: "include",
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (cancelled || !json?.ok || !json?.data) return;
        const apiItem = json.data;
        if (apiItem.isExactLocationUnlocked) {
          setListingDetail((prev) =>
            prev
              ? {
                  ...prev,
                  coordinates: apiItem.coordinates ?? prev.coordinates,
                  real_address_: apiItem.realAddress ?? prev.real_address_,
                  isExactLocationUnlocked: true,
                }
              : prev,
          );
        } else {
          setListingDetail(initialListing);
        }
      })
      .catch(() => null);

    return () => {
      cancelled = true;
    };
  }, [initialListing, user, authMe?.exactLocationApproved, locale]);

  // Restore saved state from localStorage
  useEffect(() => {
    if (!listingDetail?.id) return;
    try {
      const raw = window.localStorage.getItem("propertyFavorites");
      if (raw) {
        const list = JSON.parse(raw);
        if (
          Array.isArray(list) &&
          list.some((item) => String(item) === String(listingDetail.id))
        ) {
          setIsSaved(true);
        }
      }
    } catch {
      // Ignore storage errors
    }
  }, [listingDetail?.id]);

  // Vacancy countdown ticker
  useEffect(() => {
    if (!listingDetail?.khali_hune_date) return;

    const updateCountdown = () => {
      const now = Date.now();
      const vacancyMs = new Date(listingDetail.khali_hune_date).getTime();
      const diff = vacancyMs - now;

      if (Number.isFinite(diff) && diff > 0) {
        const days = Math.floor(diff / (1000 * 60 * 60 * 24));
        const hours = Math.floor(
          (diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60),
        );
        const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((diff % (1000 * 60)) / 1000);
        setTimeUntilVacant({ days, hours, minutes, seconds });
        setShowVacancyCountdown(true);
      } else {
        setShowVacancyCountdown(false);
      }
    };

    updateCountdown();
    const interval = setInterval(updateCountdown, 1000);
    return () => clearInterval(interval);
  }, [listingDetail?.khali_hune_date]);

  if (!listingDetail) {
    return (
      <div className="min-h-[70vh] bg-slate-50 flex items-center justify-center px-4 py-16">
        <div className="max-w-md w-full bg-white rounded-3xl border border-slate-200 shadow-sm p-8 text-center space-y-4">
          <div className="text-4xl">🏠</div>
          <h1 className="text-xl font-extrabold text-slate-900">
            {isNe ? "प्रोपर्टी विवरण भेटिएन" : "Property Listing Not Found"}
          </h1>
          <p className="text-sm text-slate-600">
            {isNe
              ? `लिस्टिङ #${listingId} उपलब्ध छैन वा हटाइएको हुन सक्छ।`
              : `Listing #${listingId} is unavailable or may have been removed.`}
          </p>
          <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
            <Link
              href={localizePath("/")}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white py-3 px-4 text-sm font-extrabold transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>{isNe ? "गृहपृष्ठमा जानुहोस्" : "Back to Home"}</span>
            </Link>
            <Link
              href={localizePath("/all-properties")}
              className="flex-1 inline-flex items-center justify-center rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 py-3 px-4 text-sm font-extrabold transition-colors"
            >
              {isNe ? "सबै प्रोपर्टी हेर्नुहोस्" : "Browse All"}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const titleText =
    (isNe && listingDetail.post_title_ne) ||
    listingDetail.post_title ||
    (isNe ? "प्रोपर्टी विवरण" : "Property Listing");

  const addressText =
    (isNe && listingDetail.address_ne) ||
    listingDetail.address ||
    listingDetail.full_address ||
    (isNe ? "नेपाल" : "Nepal");

  const isSell = /sell|sale/i.test(String(listingDetail.action || ""));
  const supportPhone =
    listingDetail.phone || PLATFORM_SUPPORT_CONFIG.primaryPhoneDisplay;
  const cleanPhoneHref = `tel:+977${String(supportPhone).replace(/\D/g, "").slice(-10)}`;

  const parsedVideos = extractYouTubeVideos(
    listingDetail.listingVideos || [],
    listingDetail.description || "",
    listingDetail.description_ne || "",
  );

  const whatsappInquiryHref = buildPlatformWhatsAppUrl(
    [
      "Hello OnlineHome,",
      `I am interested in Property #${listingDetail.id}: ${titleText}`,
      `Location: ${addressText}`,
      listingDetail.price ? `Price: Rs ${formatCurrency(listingDetail.price)}` : "",
      typeof window !== "undefined" ? `Link: ${window.location.href}` : "",
    ]
      .filter(Boolean)
      .join("\n"),
  );

  const handleSave = () => {
    const next = !isSaved;
    setIsSaved(next);
    try {
      const raw = window.localStorage.getItem("propertyFavorites");
      const current = raw ? JSON.parse(raw) : [];
      const arr = Array.isArray(current) ? current : [];
      const updated = next
        ? [...new Set([...arr, listingDetail.id])]
        : arr.filter((x) => String(x) !== String(listingDetail.id));
      window.localStorage.setItem("propertyFavorites", JSON.stringify(updated));
    } catch {
      // Ignore storage errors
    }
    toast.success(
      next
        ? isNe
          ? "सेभ गरिएका प्रोपर्टीमा थपियो"
          : "Added to saved listings"
        : isNe
          ? "सेभ सूचीबाट हटाइयो"
          : "Removed from saved listings",
    );
    if (next && !user) {
      openAuthModal({ hasDraft: true });
    }
  };

  const handleShare = () => {
    const url = typeof window !== "undefined" ? window.location.href : "";
    if (typeof navigator !== "undefined" && navigator.share) {
      navigator
        .share({
          title: titleText,
          text: `${titleText} — OnlineHome Nepal`,
          url,
        })
        .catch(() => null);
    } else if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard
        .writeText(url)
        .then(() =>
          toast.success(
            isNe ? "लिङ्क कपी भयो!" : "Link copied to clipboard",
          ),
        )
        .catch(() => null);
    }
  };

  const postedDateStr = formatListedDate(listingDetail.created_at);
  const postedAgoStr = getPostedAgoText(listingDetail.created_at, isNe);

  return (
    <div className="min-h-screen bg-slate-50 pb-16">
      {/* Top Breadcrumb + Property Header */}
      <div className="bg-white border-b border-slate-200/80 shadow-2xs">
        <div className="container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-5 sm:py-6">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <Link
              href={localizePath("/")}
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-emerald-700 hover:text-emerald-900 transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>{isNe ? "सबै प्रोपर्टीमा फर्कनुहोस्" : "Back to Properties"}</span>
            </Link>

            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`rounded-full px-3 py-1 text-xs font-extrabold text-white ${
                  isSell ? "bg-blue-700" : "bg-emerald-700"
                }`}
              >
                {isNe
                  ? isSell
                    ? "बिक्रीमा"
                    : "भाडामा"
                  : isSell
                    ? "For Sale"
                    : "For Rent"}
              </span>
              {listingDetail.isFeatured && (
                <span className="rounded-full bg-amber-500 px-3 py-1 text-xs font-extrabold text-white">
                  ★ {isNe ? "विशेष" : "Featured"}
                </span>
              )}
              {parsedVideos.length > 0 && (
                <a
                  href="#property-video-tour"
                  className="inline-flex items-center gap-1 rounded-full bg-red-600 hover:bg-red-700 px-3 py-1 text-xs font-extrabold text-white transition-colors"
                >
                  <PlayCircle className="h-3.5 w-3.5" />
                  <span>{isNe ? "भिडियो हेर्नुहोस्" : "Watch Video Tour"}</span>
                </a>
              )}
            </div>
          </div>

          <h1 className="text-xl sm:text-2xl md:text-3xl font-black text-slate-900 tracking-tight leading-snug">
            {titleText}
          </h1>

          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-600 font-medium">
            <span className="inline-flex items-center gap-1 text-slate-800 font-semibold">
              <MapPin className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{addressText}</span>
            </span>
            <span className="text-slate-300">•</span>
            <span>{listingDetail.propertyType || "Property"}</span>
            <span className="text-slate-300">•</span>
            <span className="text-slate-500">ID #{listingDetail.id}</span>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-6">
        {/* Vacancy Countdown Banner */}
        {listingDetail.khali_hune_date && showVacancyCountdown && (
          <div className="mb-6 bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 rounded-2xl shadow-2xs p-4">
            <div className="flex items-start sm:items-center gap-3">
              <div className="bg-amber-200/80 p-2.5 rounded-xl text-amber-900 shrink-0">
                <Clock className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-sm sm:text-base font-extrabold text-amber-900">
                  {isNe ? "चाँडै खाली हुँदैछ" : "Property Available Soon"}
                </h2>
                <p className="text-xs sm:text-sm text-amber-950 mt-0.5">
                  {isNe ? "खाली हुन बाँकी समय: " : "Available in "}
                  <span className="font-extrabold">
                    {timeUntilVacant.days}d {timeUntilVacant.hours}h{" "}
                    {timeUntilVacant.minutes}m {timeUntilVacant.seconds}s
                  </span>
                  {isNe
                    ? " — अग्रिम बुकिङ र अवलोकनका लागि तुरुन्त सम्पर्क गर्नुहोस्।"
                    : " — Call or WhatsApp now for booking and inspection."}
                </p>
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: Gallery + Details + Video Tour + Map */}
          <div className="lg:col-span-8 space-y-6">
            <div className="bg-white rounded-2xl shadow-xs border border-slate-200/90 p-3 sm:p-4">
              <Slider
                imageList={listingDetail.listingImages}
                title={titleText}
              />
            </div>

            <Details listingDetail={listingDetail} />
          </div>

          {/* Right Sticky Sidebar: Price, Call/WhatsApp, Save/Share, Stats */}
          <aside className="lg:col-span-4 space-y-5">
            <div className="lg:sticky lg:top-24 space-y-5">
              {/* Price & Primary Contact Card */}
              <div className="bg-white rounded-2xl shadow-sm border border-slate-200/90 overflow-hidden">
                <div className="bg-gradient-to-br from-emerald-900 via-emerald-800 to-teal-900 text-white p-5">
                  <p className="text-xs font-bold uppercase tracking-wider text-emerald-200">
                    {isNe
                      ? isSell
                        ? "बिक्री मूल्य"
                        : "मासिक भाडा"
                      : isSell
                        ? "Asking Price"
                        : "Monthly Rent"}
                  </p>
                  <div className="mt-1 text-2xl sm:text-3xl font-black tracking-tight">
                    {listingDetail.price
                      ? `Rs ${formatCurrency(listingDetail.price)}`
                      : isNe
                        ? "मूल्य सोध्नुहोस्"
                        : "Price on Request"}
                  </div>
                  {listingDetail.price ? (
                    <p className="text-xs font-semibold text-emerald-200 mt-1">
                      {isNe
                        ? isSell
                          ? "आपसी सहमतिमा मिलाउन सकिने"
                          : "प्रति महिना · आपसी सहमतिमा"
                        : isSell
                          ? "Negotiable"
                          : "Per month · Negotiable"}
                    </p>
                  ) : null}
                </div>

                <div className="p-4 sm:p-5 space-y-3">
                  <a
                    href={whatsappInquiryHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#25D366] hover:bg-[#1ebe5d] text-white py-3.5 px-4 text-sm sm:text-base font-extrabold shadow-sm transition-colors"
                  >
                    <MessageCircle className="h-5 w-5 shrink-0" />
                    <span>
                      {isNe ? "ह्वाट्सएपमा तुरुन्त सोध्नुहोस्" : "Inquire on WhatsApp"}
                    </span>
                  </a>

                  <a
                    href={cleanPhoneHref}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white py-3.5 px-4 text-sm sm:text-base font-extrabold shadow-sm transition-colors"
                  >
                    <Phone className="h-5 w-5 shrink-0" />
                    <span>
                      {isNe ? "कल गर्नुहोस्:" : "Call:"} {supportPhone}
                    </span>
                  </a>

                  <div className="grid grid-cols-2 gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={handleSave}
                      className={`inline-flex items-center justify-center gap-2 rounded-xl border py-2.5 px-3 text-sm font-bold transition-colors cursor-pointer ${
                        isSaved
                          ? "border-rose-200 bg-rose-50 text-rose-600"
                          : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      <Heart
                        className={`h-4 w-4 ${
                          isSaved ? "fill-rose-500 text-rose-500" : ""
                        }`}
                      />
                      <span>
                        {isSaved
                          ? isNe
                            ? "सेभ भयो"
                            : "Saved"
                          : isNe
                            ? "सेभ"
                            : "Save"}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={handleShare}
                      className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 py-2.5 px-3 text-sm font-bold transition-colors cursor-pointer"
                    >
                      <Share2 className="h-4 w-4" />
                      <span>{isNe ? "सेयर" : "Share"}</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Listing Stats Card */}
              <div className="bg-white rounded-2xl shadow-xs border border-slate-200/90 p-4 sm:p-5 space-y-3">
                <div className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
                  <Eye className="h-4 w-4 text-emerald-700" />
                  <span>{isNe ? "लिस्टिङ विवरण" : "Listing Activity"}</span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-3 text-center">
                    <div className="text-xl font-black text-emerald-800">
                      {formatNumber(listingDetail.views)}
                    </div>
                    <div className="text-xs font-semibold text-slate-500 mt-0.5">
                      {isNe ? "कुल हेरिएको" : "Total Views"}
                    </div>
                  </div>
                  <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-3 text-center">
                    <div className="inline-flex items-center gap-1 text-xs font-extrabold text-slate-800">
                      <Calendar className="h-3.5 w-3.5 text-emerald-700 shrink-0" />
                      <span>{postedDateStr || "—"}</span>
                    </div>
                    {postedAgoStr ? (
                      <div className="text-[11px] font-semibold text-slate-500 mt-1 leading-tight">
                        {postedAgoStr}
                      </div>
                    ) : null}
                  </div>
                </div>
              </div>

              {/* Safety & Privacy Notice */}
              <div className="rounded-2xl bg-emerald-50/80 border border-emerald-200 p-4 text-xs sm:text-sm text-emerald-950 space-y-1.5">
                <div className="flex items-center gap-2 font-extrabold text-emerald-900">
                  <ShieldCheck className="h-4 w-4 text-emerald-700 shrink-0" />
                  <span>
                    {isNe ? "सुरक्षित र प्रमाणित सेवा" : "Safe & Verified Coordination"}
                  </span>
                </div>
                <p className="leading-relaxed text-emerald-900/90">
                  {isNe
                    ? "कुनै पनि निर्णय गर्नुअघि प्रोपर्टी र स्वामित्व कागजात अवश्य जाँच गर्नुहोस्। हाम्रो कलंकी टोलीले सुरक्षित समन्वयमा सहयोग गर्नेछ।"
                    : "Always inspect the property and verify ownership documents directly. Our Kalanki team coordinates verified visits safely."}
                </p>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}

export default ViewListing;
