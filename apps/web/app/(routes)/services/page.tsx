"use client";

import React, { useEffect, useState, useCallback, useRef } from "react";
import { toast } from "sonner";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Droplets,
  Hammer,
  Layers,
  Loader2,
  LocateFixed,
  Paintbrush,
  Phone,
  Radio,
  ShieldCheck,
  Sparkles,
  Star,
  Sun,
  Wind,
  Wrench,
  Zap,
} from "lucide-react";
import type {
  BookingUrgency,
  LocationDto,
  NearbyMistriDto,
  PreferredSlot,
  ServiceBookingDto,
  ServiceCategoryDto,
  ServiceProviderDto,
} from "@onlinehome/schemas";
import { buildPlatformWhatsAppUrl } from "@onlinehome/schemas";
import { useAuth } from "@/contexts/AuthContext";
import { useVisitorLocation } from "@/contexts/LocationContext";
import { useLocale } from "@/contexts/LocaleContext";
import { FreeOsmLocationPicker } from "@/components/FreeOsmLocationPicker";

const ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  "alert-circle": AlertCircle,
  droplets: Droplets,
  zap: Zap,
  wind: Wind,
  paintbrush: Paintbrush,
  hammer: Hammer,
  layers: Layers,
  sparkles: Sparkles,
  sun: Sun,
  wrench: Wrench,
};

const SLOTS: PreferredSlot[] = [
  "MORNING_8_11",
  "MIDDAY_11_14",
  "AFTERNOON_14_17",
  "EVENING_17_20",
];

const STATUS_BADGE: Record<string, string> = {
  REQUESTED: "bg-amber-100 text-amber-800 border-amber-200",
  SEARCHING: "bg-orange-100 text-orange-800 border-orange-200",
  OFFERS_RECEIVED: "bg-emerald-100 text-emerald-800 border-emerald-200",
  CONFIRMED: "bg-blue-100 text-blue-800 border-blue-200",
  ASSIGNED: "bg-indigo-100 text-indigo-800 border-indigo-200",
  EN_ROUTE: "bg-sky-100 text-sky-800 border-sky-200",
  ARRIVED: "bg-teal-100 text-teal-800 border-teal-200",
  IN_PROGRESS: "bg-purple-100 text-purple-800 border-purple-200",
  COMPLETED: "bg-emerald-100 text-emerald-800 border-emerald-200",
  CANCELLED: "bg-rose-100 text-rose-800 border-rose-200",
};

const SERVICE_DRAFT_KEY = "oh_draft_service_booking";

function buildMistriWaUrl(phone: string, text: string): string {
  const digits = phone.replace(/\D/g, "");
  const normalized = digits.startsWith("977") ? digits : `977${digits}`;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(text)}`;
}

export default function HomeMaintenancePage() {
  const { user, profile, authMe, requireAuth } = useAuth();
  const {
    location: visitorLocation,
    detecting: detectingLocation,
    detectExactLocation,
  } = useVisitorLocation();
  const { locale, dict, applyAutoLocale } = useLocale();
  const isNe = locale === "ne";
  const resumedDraftRef = useRef(false);
  const geoAutoCheckedRef = useRef(false);

  // For client-side SPA navigation into /mistri-sewa when the visitor has not
  // manually chosen a language cookie yet: default to Nepali inside Nepal, English abroad.
  useEffect(() => {
    if (geoAutoCheckedRef.current) return;
    geoAutoCheckedRef.current = true;
    if (typeof document !== "undefined" && /(?:^|;\s*)NEXT_LOCALE=/.test(document.cookie)) {
      return;
    }
    let active = true;
    void fetch("/api/v1/geo/country", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((json: { ok?: boolean; data?: { recommendedLocale?: "ne" | "en" | null } } | null) => {
        if (!active) return;
        const rec = json?.data?.recommendedLocale;
        if (rec === "ne" || rec === "en") {
          applyAutoLocale(rec);
        }
      })
      .catch(() => null);
    return () => {
      active = false;
    };
  }, [applyAutoLocale]);

  const [activeTab, setActiveTab] = useState<"customer" | "mistri">("customer");

  const [categories, setCategories] = useState<ServiceCategoryDto[]>([]);
  const [locations, setLocations] = useState<LocationDto[]>([]);
  const [nearbyMistris, setNearbyMistris] = useState<NearbyMistriDto[]>([]);
  const [myBookings, setMyBookings] = useState<ServiceBookingDto[]>([]);
  const [myMistriProfile, setMyMistriProfile] = useState<ServiceProviderDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [acceptingOfferId, setAcceptingOfferId] = useState<string | null>(null);

  // Customer request form state
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(null);
  const [urgency, setUrgency] = useState<BookingUrgency>("NOW");
  const [locationId, setLocationId] = useState<string>("");
  const [addressEn, setAddressEn] = useState("");
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [landmark, setLandmark] = useState("");
  const [contactName, setContactName] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [issueTitleEn, setIssueTitleEn] = useState("");
  const [issueDescriptionEn, setIssueDescriptionEn] = useState("");
  const [preferredDate, setPreferredDate] = useState(() =>
    new Date().toISOString().slice(0, 10),
  );
  const [preferredSlot, setPreferredSlot] = useState<PreferredSlot>("MORNING_8_11");

  // Join as Mistri form state (2-min no-ID signup)
  const [mistriName, setMistriName] = useState("");
  const [mistriPhone, setMistriPhone] = useState("");
  const [mistriCity, setMistriCity] = useState("Kathmandu");
  const [mistriArea, setMistriArea] = useState("");
  const [mistriExp, setMistriExp] = useState("2");
  const [mistriCategoryIds, setMistriCategoryIds] = useState<number[]>([]);
  const [mistriLat, setMistriLat] = useState<number | null>(null);
  const [mistriLng, setMistriLng] = useState<number | null>(null);
  const [registeringMistri, setRegisteringMistri] = useState(false);

  // Review modal state
  const [reviewBookingId, setReviewBookingId] = useState<string | null>(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");

  useEffect(() => {
    if (profile?.full_name) {
      if (!contactName) setContactName(profile.full_name);
      if (!mistriName) setMistriName(profile.full_name);
    }
  }, [profile?.full_name, contactName, mistriName]);

  useEffect(() => {
    if (authMe?.phone) {
      if (!contactPhone) setContactPhone(authMe.phone);
      if (!mistriPhone) setMistriPhone(authMe.phone);
    }
  }, [authMe?.phone, contactPhone, mistriPhone]);

  useEffect(() => {
    if (!visitorLocation) return;
    if (!addressEn && (visitorLocation.fullAddress || visitorLocation.areaName)) {
      setAddressEn(visitorLocation.fullAddress || visitorLocation.areaName);
    }
    if (!mistriArea && visitorLocation.areaName) {
      setMistriArea(visitorLocation.areaName);
    }
    if (!locationId && visitorLocation.locationId) {
      setLocationId(String(visitorLocation.locationId));
    }
    if (latitude == null) setLatitude(visitorLocation.latitude);
    if (longitude == null) setLongitude(visitorLocation.longitude);
    if (mistriLat == null) setMistriLat(visitorLocation.latitude);
    if (mistriLng == null) setMistriLng(visitorLocation.longitude);
  }, [visitorLocation, addressEn, mistriArea, locationId, latitude, longitude, mistriLat, mistriLng]);

  const loadBookingsOnly = useCallback(async () => {
    if (!user) return;
    try {
      const bRes = await fetch(`/api/v1/maintenance/bookings/mine?lang=${locale}`, {
        credentials: "include",
      });
      const bJson = await bRes.json();
      if (bJson.ok && Array.isArray(bJson.data)) {
        setMyBookings(bJson.data as ServiceBookingDto[]);
      }
    } catch {
      // silent poll failure
    }
  }, [locale, user]);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const nearbyUrl =
        latitude != null && longitude != null
          ? `/api/v1/maintenance/nearby-mistris?lat=${latitude}&lng=${longitude}&radiusKm=25&lang=${locale}`
          : `/api/v1/maintenance/nearby-mistris?radiusKm=25&lang=${locale}`;

      const [catRes, locRes, nearbyRes] = await Promise.all([
        fetch(`/api/v1/maintenance/categories?lang=${locale}`),
        fetch(`/api/v1/locations?lang=${locale}`),
        fetch(nearbyUrl),
      ]);
      const [catJson, locJson, nearbyJson] = await Promise.all([
        catRes.json(),
        locRes.json(),
        nearbyRes.json(),
      ]);

      if (catJson.ok && Array.isArray(catJson.data)) {
        const list = catJson.data as ServiceCategoryDto[];
        setCategories(list);
        setSelectedCategoryId((prev) => prev ?? list[0]?.id ?? null);
      }
      if (locJson.ok && Array.isArray(locJson.data)) {
        setLocations(locJson.data as LocationDto[]);
      }
      if (nearbyJson.ok && Array.isArray(nearbyJson.data)) {
        setNearbyMistris(nearbyJson.data as NearbyMistriDto[]);
      }

      if (user) {
        const [bRes, mRes] = await Promise.all([
          fetch(`/api/v1/maintenance/bookings/mine?lang=${locale}`, { credentials: "include" }),
          fetch(`/api/v1/mistri/profile?lang=${locale}`, { credentials: "include" }),
        ]);
        const [bJson, mJson] = await Promise.all([bRes.json(), mRes.json()]);
        if (bJson.ok && Array.isArray(bJson.data)) {
          setMyBookings(bJson.data as ServiceBookingDto[]);
        }
        if (mJson.ok) {
          setMyMistriProfile((mJson.data as ServiceProviderDto | null) ?? null);
        }
      }
    } catch {
      toast.error(dict.errors.INTERNAL_ERROR);
    } finally {
      setLoading(false);
    }
  }, [dict.errors.INTERNAL_ERROR, latitude, locale, longitude, user]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  // Poll active bookings every 12s so homeowner sees live Mistri offers & ETA updates immediately
  const hasActiveBooking = myBookings.some(
    (b) => b.status !== "COMPLETED" && b.status !== "CANCELLED",
  );
  useEffect(() => {
    if (!user || !hasActiveBooking) return;
    const timer = setInterval(() => {
      void loadBookingsOnly();
    }, 12_000);
    return () => clearInterval(timer);
  }, [user, hasActiveBooking, loadBookingsOnly]);

  const submitBookingPayload = useCallback(
    async (payload: {
      categoryId: number;
      urgency: BookingUrgency;
      locationId: number | null;
      addressEn: string;
      landmark: string;
      latitude: number | null;
      longitude: number | null;
      contactName: string;
      contactPhone: string;
      issueTitleEn: string;
      issueDescriptionEn: string;
      preferredDate: string;
      preferredSlot: PreferredSlot;
      paymentPreference: "PAY_NOW" | "PAY_ON_VISIT";
    }) => {
      setSubmitting(true);
      try {
        const res = await fetch(`/api/v1/maintenance/bookings?lang=${locale}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify(payload),
        });
        const json = await res.json();
        if (!res.ok || !json.ok) {
          toast.error(json.error?.message || dict.errors.VALIDATION_ERROR);
          return;
        }

        try {
          sessionStorage.removeItem(SERVICE_DRAFT_KEY);
        } catch {}

        const booking = json.data as ServiceBookingDto;
        toast.success(
          isNe
            ? `अनुरोध ${booking.bookingCode} पठाइयो! नजिकका मिस्त्रीहरूलाई सूचित गरिएको छ।`
            : `Request ${booking.bookingCode} sent! Nearby Mistris are being notified live.`,
        );
        setIssueTitleEn("");
        setIssueDescriptionEn("");
        await loadData();
      } catch {
        toast.error(dict.errors.INTERNAL_ERROR);
      } finally {
        setSubmitting(false);
      }
    },
    [dict.errors.INTERNAL_ERROR, dict.errors.VALIDATION_ERROR, isNe, loadData, locale],
  );

  // Auto-submit saved maintenance draft after Google OAuth redirect
  useEffect(() => {
    if (!user || resumedDraftRef.current) return;
    try {
      const raw = sessionStorage.getItem(SERVICE_DRAFT_KEY);
      if (!raw) return;
      const draft = JSON.parse(raw);
      if (draft?.categoryId && draft?.addressEn && draft?.issueDescriptionEn) {
        resumedDraftRef.current = true;
        void submitBookingPayload(draft);
      }
    } catch {}
  }, [user, submitBookingPayload]);

  const handleCreateBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCategoryId) {
      toast.error(isNe ? "कृपया मर्मत सेवा छान्नुहोस्।" : "Please select a service category.");
      return;
    }

    const payload = {
      categoryId: selectedCategoryId,
      urgency,
      locationId: locationId ? Number(locationId) : null,
      addressEn,
      landmark,
      latitude: latitude ?? visitorLocation?.latitude ?? null,
      longitude: longitude ?? visitorLocation?.longitude ?? null,
      contactName,
      contactPhone,
      issueTitleEn,
      issueDescriptionEn,
      preferredDate,
      preferredSlot,
      paymentPreference: "PAY_ON_VISIT" as const,
    };

    if (!user) {
      try {
        sessionStorage.setItem(SERVICE_DRAFT_KEY, JSON.stringify(payload));
      } catch {}
      requireAuth({
        hasDraft: true,
        onAuthenticated: async () => {
          await submitBookingPayload(payload);
        },
      });
      return;
    }

    await submitBookingPayload(payload);
  };

  const handleAcceptOffer = async (bookingId: string, offerId: string) => {
    setAcceptingOfferId(offerId);
    try {
      const res = await fetch(
        `/api/v1/maintenance/bookings/${bookingId}/accept-offer?lang=${locale}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ offerId }),
        },
      );
      const json = await res.json();
      if (!res.ok || !json.ok) {
        toast.error(json.error?.message || "Could not confirm Mistri.");
        return;
      }
      toast.success(
        isNe
          ? "मिस्त्री पक्का भयो! अब फोन नम्बर र सही ठेगाना दुवैतर्फ खुलेको छ।"
          : "Mistri confirmed! Direct phone & exact house pin unlocked for both sides.",
      );
      await loadBookingsOnly();
    } catch {
      toast.error("Failed to confirm Mistri.");
    } finally {
      setAcceptingOfferId(null);
    }
  };

  const handleRegisterMistri = async (e: React.FormEvent) => {
    e.preventDefault();
    if (mistriCategoryIds.length === 0) {
      toast.error(
        isNe ? "कृपया कम्तीमा १ वटा काम/सीप छान्नुहोस्।" : "Please select at least 1 skill/trade.",
      );
      return;
    }

    if (!user) {
      requireAuth({
        onAuthenticated: async () => {
          await loadData();
        },
      });
      return;
    }

    setRegisteringMistri(true);
    try {
      const res = await fetch(`/api/v1/mistri/register?lang=${locale}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          fullName: mistriName,
          phone: mistriPhone,
          categoryIds: mistriCategoryIds,
          city: mistriCity || "Kathmandu",
          serviceArea: mistriArea,
          latitude: mistriLat,
          longitude: mistriLng,
          experienceYears: Number(mistriExp) || 1,
          serviceRadiusKm: 15,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        toast.error(json.error?.message || "Registration failed.");
        return;
      }
      toast.success(
        isNe
          ? "मिस्त्री दर्ता सफल भयो! कलंकी अफिसबाट स्वीकृति भएपछि तपाईं अनलाइन हुन सक्नुहुन्छ।"
          : "Mistri registration saved! Kalanki Office will approve you quickly so you can Go Online.",
      );
      setMyMistriProfile(json.data as ServiceProviderDto);
    } catch {
      toast.error("Could not complete Mistri signup.");
    } finally {
      setRegisteringMistri(false);
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewBookingId) return;
    try {
      const res = await fetch(`/api/v1/maintenance/bookings/${reviewBookingId}/review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          rating: reviewRating,
          commentEn: reviewComment,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        toast.error(json.error?.message || "Could not save review.");
        return;
      }
      toast.success(isNe ? "मूल्याङ्कनको लागि धन्यवाद!" : "Thank you for rating our Mistri!");
      setReviewBookingId(null);
      setReviewComment("");
      await loadBookingsOnly();
    } catch {
      toast.error("Review failed.");
    }
  };

  const toggleMistriCategory = (id: number) => {
    setMistriCategoryIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  return (
    <main className="min-h-screen bg-slate-50 pt-8 pb-20 px-4 sm:px-6">
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Hero */}
        <section className="rounded-3xl bg-gradient-to-br from-orange-950 via-slate-900 to-amber-950 p-6 sm:p-10 text-white shadow-xl space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="max-w-2xl space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-400/20 border border-orange-300/30 px-3 py-1 text-xs font-bold text-orange-200">
                  <ShieldCheck className="w-4 h-4" />
                  {isNe ? "मिस्त्री सेवा · नेपालभर छिटो घर मर्मत" : "Mistri Sewa · On-Demand Home Repairs Across Nepal"}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-400/20 border border-emerald-300/30 px-3 py-1 text-xs font-bold text-emerald-200">
                  <Radio className="w-3.5 h-3.5 animate-pulse" />
                  {nearbyMistris.length}{" "}
                  {isNe ? "मिस्त्री नजिकै अनलाइन छन्" : "Mistris online nearby"}
                </span>
              </div>
              <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight">
                {dict.maintenance.title}
              </h1>
              <p className="text-sm sm:text-base text-slate-200">
                {isNe
                  ? "पाइप फुट्यो, बत्ती गयो, एसी वा फ्रिज बिग्रियो, पेन्टिङ वा घर मर्मत चाहियो? निःशुल्क अनुरोध पठाउनुहोस् — नजिकका मिस्त्रीले तुरुन्त समय पठाउँछन् वा ३ मिनेटभित्र कलंकी अफिसले खटाउँछ।"
                  : "Burst pipe, power outage, broken AC/fridge, painting or home repair? Request free — nearby Mistris send arrival ETAs immediately, backed by our 3-minute Kalanki Office safety net."}
              </p>
            </div>

            {/* 1-Tap Mode Switcher: Homeowner <-> Mistri */}
            <div className="inline-flex rounded-2xl bg-white/10 p-1.5 border border-white/15">
              <button
                type="button"
                onClick={() => setActiveTab("customer")}
                className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold transition-all cursor-pointer ${
                  activeTab === "customer"
                    ? "bg-white text-slate-900 shadow"
                    : "text-white/85 hover:text-white"
                }`}
              >
                🏠 {isNe ? "मिस्त्री बोलाउनुहोस्" : "Need a Mistri"}
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("mistri")}
                className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold transition-all cursor-pointer ${
                  activeTab === "mistri"
                    ? "bg-orange-500 text-white shadow"
                    : "text-white/85 hover:text-white"
                }`}
              >
                🔧 {isNe ? "मिस्त्री बन्नुहोस् (निःशुल्क)" : "Join as a Mistri (Free)"}
              </button>
            </div>
          </div>
        </section>

        {activeTab === "mistri" ? (
          /* 2-Minute Ultra-Simple Mistri Signup (NO ID Photo Needed) */
          <section className="max-w-3xl mx-auto bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-100 text-orange-800 px-3 py-1 text-xs font-extrabold">
                🔧 {isNe ? "२ मिनेटमा निःशुल्क दर्ता · कुनै कागजात चाहिँदैन" : "2-Minute Free Signup · No ID Document Needed Now"}
              </span>
              <h2 className="mt-2 text-2xl font-extrabold text-slate-900">
                {isNe
                  ? "मिस्त्री सेवामा जोड्नुहोस् र आफ्नो नजिकैको काम पाउनुहोस्"
                  : "Register as a Mistri & Receive Nearby Repair Jobs"}
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                {isNe
                  ? "प्लम्बर, इलेक्ट्रिसियन, पेन्टर, एसी/फ्रिज, सिकर्मी, डकर्मी वा सफाइ मिस्त्री — आफ्नो सीप छान्नुहोस्। कलंकी अफिसले स्वीकृत गरेपछि तपाईंले मिस्त्री सेवा एपबाट अनलाइन भई नजिकका काम स्वीकार गर्न सक्नुहुन्छ।"
                  : "Plumbers, electricians, painters, AC/fridge technicians, carpenters, masons & cleaners — pick your trades below. Once Kalanki Office approves you, go online in the Mistri Sewa app to accept live nearby jobs."}
              </p>
            </div>

            {myMistriProfile && (
              <div
                className={`rounded-2xl border p-4 space-y-2 ${
                  myMistriProfile.approvalStatus === "APPROVED"
                    ? "bg-emerald-50 border-emerald-200"
                    : "bg-amber-50 border-amber-200"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-extrabold text-sm text-slate-900">
                    {myMistriProfile.approvalStatus === "APPROVED"
                      ? isNe
                        ? "✅ तपाईंको मिस्त्री खाता स्वीकृत भइसकेको छ!"
                        : "✅ Your Mistri account is APPROVED!"
                      : isNe
                        ? "⏳ तपाईंको मिस्त्री दर्ता कलंकी अफिसको स्वीकृतिको प्रतीक्षामा छ"
                        : "⏳ Your Mistri signup is waiting for Kalanki Office approval"}
                  </div>
                  <span className="text-xs font-extrabold px-2.5 py-0.5 rounded-full bg-white border">
                    {myMistriProfile.approvalStatus}
                  </span>
                </div>
                <p className="text-xs text-slate-700">
                  {myMistriProfile.approvalStatus === "APPROVED"
                    ? isNe
                      ? "नजिकको लाइभ काम लिन Mistri Sewa मोबाइल एप खोली 'म अनलाइन छु' बटन अन गर्नुहोस्।"
                      : "Open the Mistri Sewa mobile app and flip 'Go Online' to receive live nearby homeowner repair requests!"
                    : isNe
                      ? "छिटो स्वीकृतिको लागि तलको ह्वाट्सएप बटन थिची कलंकी अफिसमा सन्देश पठाउनुहोस्।"
                      : "Need fast approval? Message our Kalanki Office on WhatsApp below."}
                </p>
                {myMistriProfile.approvalStatus !== "APPROVED" && (
                  <a
                    href={buildPlatformWhatsAppUrl(
                      `Namaste Mistri Sewa Kalanki Office, I just registered as a Mistri (${myMistriProfile.fullName}, ${myMistriProfile.phone || ""}). Please approve my account.`,
                    )}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-green-600 text-white px-4 py-2 text-xs font-extrabold"
                  >
                    💬 {isNe ? "कलंकी अफिस ह्वाट्सएपमा छिटो स्वीकृति माग्नुहोस्" : "WhatsApp Kalanki Office for Fast Approval"}
                  </a>
                )}
              </div>
            )}

            <form onSubmit={handleRegisterMistri} className="space-y-5">
              <div>
                <label className="block text-xs font-extrabold text-slate-700 mb-2">
                  {isNe ? "१. तपाईं के-के काम गर्नुहुन्छ? (१ वा धेरै छान्नुहोस्) *" : "1. Select Your Skills / Trades (Pick 1 or more) *"}
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {categories.map((cat) => {
                    const Icon = ICONS[cat.iconName] || Wrench;
                    const active = mistriCategoryIds.includes(cat.id);
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => toggleMistriCategory(cat.id)}
                        className={`flex items-center gap-2.5 rounded-xl border p-3 text-left transition-all cursor-pointer ${
                          active
                            ? "border-orange-600 bg-orange-50 ring-2 ring-orange-500/25"
                            : "border-slate-200 hover:border-orange-300 bg-white"
                        }`}
                      >
                        <div
                          className={`p-2 rounded-lg shrink-0 ${
                            active ? "bg-orange-600 text-white" : "bg-slate-100 text-slate-700"
                          }`}
                        >
                          <Icon className="w-4 h-4" />
                        </div>
                        <span className="text-xs font-bold text-slate-900 leading-snug">
                          {cat.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">
                    {isNe ? "तपाईंको पूरा नाम *" : "Full Name *"}
                  </label>
                  <input
                    required
                    value={mistriName}
                    onChange={(e) => setMistriName(e.target.value)}
                    placeholder={isNe ? "जस्तै: रमेश थापा" : "e.g., Ramesh Thapa"}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">
                    {isNe ? "मोबाइल / ह्वाट्सएप नम्बर *" : "Mobile / WhatsApp Number *"}
                  </label>
                  <input
                    required
                    value={mistriPhone}
                    onChange={(e) => setMistriPhone(e.target.value)}
                    placeholder="98XXXXXXXX"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">
                    {isNe ? "सहर (City)" : "City"}
                  </label>
                  <input
                    value={mistriCity}
                    onChange={(e) => setMistriCity(e.target.value)}
                    placeholder="Kathmandu / Pokhara / Lalitpur"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">
                    {isNe ? "तपाईं बस्ने क्षेत्र / चोक *" : "Your Area / Chowk *"}
                  </label>
                  <input
                    required
                    value={mistriArea}
                    onChange={(e) => setMistriArea(e.target.value)}
                    placeholder={isNe ? "जस्तै: कलंकी, कोटेश्वर" : "e.g., Kalanki, Koteshwor"}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">
                    {isNe ? "अनुभव (वर्ष)" : "Experience (Years)"}
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="60"
                    value={mistriExp}
                    onChange={(e) => setMistriExp(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
                  />
                </div>
              </div>

              <FreeOsmLocationPicker
                value={
                  mistriLat != null && mistriLng != null
                    ? { lat: mistriLat, lng: mistriLng }
                    : null
                }
                onChange={(picked) => {
                  setMistriLat(picked.lat);
                  setMistriLng(picked.lng);
                  if (picked.areaName && !mistriArea) setMistriArea(picked.areaName);
                }}
                title={
                  isNe
                    ? "तपाईंको मुख्य काम गर्ने स्थान (निःशुल्क नक्सा)"
                    : "Your Base Working Area (Free Map Pin)"
                }
                subtitle={
                  isNe
                    ? "तपाईंको वरपरका घर मर्मतका अनुरोध पठाउन प्रयोग गरिन्छ"
                    : "Used to broadcast nearby repair requests within 15 km"
                }
                heightClass="h-[220px]"
              />

              <button
                type="submit"
                disabled={registeringMistri}
                className="w-full rounded-2xl bg-orange-600 hover:bg-orange-700 text-white font-extrabold py-3.5 text-sm shadow-sm transition-colors cursor-pointer disabled:opacity-50"
              >
                {registeringMistri
                  ? dict.common.loading
                  : isNe
                    ? "निःशुल्क मिस्त्री दर्ता पक्का गर्नुहोस्"
                    : "Complete Free Mistri Signup"}
              </button>
            </form>
          </section>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Homeowner Request Wizard */}
            <section className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-6">
              {/* Urgency Picker */}
              <div className="space-y-2">
                <h2 className="text-sm font-extrabold text-slate-900">
                  {isNe ? "कति छिटो मिस्त्री चाहियो?" : "How urgently do you need a Mistri?"}
                </h2>
                <div className="grid grid-cols-3 gap-2.5">
                  {(
                    [
                      {
                        key: "EMERGENCY" as const,
                        label: isNe ? "🚨 इमर्जेन्सी SOS" : "🚨 Emergency SOS",
                        sub: isNe ? "पाइप / सर्ट सर्किट" : "Burst pipe / Spark",
                        activeCls: "bg-red-600 text-white border-red-600",
                      },
                      {
                        key: "NOW" as const,
                        label: isNe ? "⚡ अहिले नै" : "⚡ Right Now",
                        sub: isNe ? "तुरुन्त नजिकको मिस्त्री" : "Fastest nearby Mistri",
                        activeCls: "bg-orange-600 text-white border-orange-600",
                      },
                      {
                        key: "SCHEDULED" as const,
                        label: isNe ? "📅 समय तोक्ने" : "📅 Schedule Later",
                        sub: isNe ? "मिति र समय छान्नुहोस्" : "Pick date & slot",
                        activeCls: "bg-slate-900 text-white border-slate-900",
                      },
                    ] as const
                  ).map((opt) => {
                    const selected = urgency === opt.key;
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => {
                          setUrgency(opt.key);
                          if (opt.key === "EMERGENCY") {
                            const sosCat = categories.find((c) => c.slug === "emergency-sos");
                            if (sosCat) setSelectedCategoryId(sosCat.id);
                          }
                        }}
                        className={`rounded-xl border p-3 text-left transition-all cursor-pointer ${
                          selected
                            ? opt.activeCls
                            : "bg-white border-slate-200 text-slate-800 hover:border-orange-300"
                        }`}
                      >
                        <div className="text-xs sm:text-sm font-extrabold">{opt.label}</div>
                        <div
                          className={`text-[11px] mt-0.5 ${
                            selected ? "text-white/85" : "text-slate-500"
                          }`}
                        >
                          {opt.sub}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 10 Nepal Trade Categories */}
              <div>
                <h2 className="text-base font-extrabold text-slate-900 mb-3">
                  {dict.maintenance.selectCategory}
                </h2>
                {loading ? (
                  <p className="text-sm text-slate-500">{dict.common.loading}</p>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
                    {categories.map((cat) => {
                      const Icon = ICONS[cat.iconName] || Wrench;
                      const active = selectedCategoryId === cat.id;
                      const isSos = cat.slug === "emergency-sos";
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => {
                            setSelectedCategoryId(cat.id);
                            if (isSos) setUrgency("EMERGENCY");
                          }}
                          className={`flex flex-col items-start gap-2 rounded-xl border p-3 text-left transition-all cursor-pointer ${
                            active
                              ? isSos
                                ? "border-red-600 bg-red-50 ring-2 ring-red-500/30"
                                : "border-orange-600 bg-orange-50 ring-2 ring-orange-500/30"
                              : isSos
                                ? "border-red-200 bg-red-50/40 hover:border-red-400"
                                : "border-slate-200 hover:border-orange-400 bg-white"
                          }`}
                        >
                          <div
                            className={`p-2 rounded-lg ${
                              active
                                ? isSos
                                  ? "bg-red-600 text-white"
                                  : "bg-orange-600 text-white"
                                : isSos
                                  ? "bg-red-100 text-red-700"
                                  : "bg-slate-100 text-slate-700"
                            }`}
                          >
                            <Icon className="w-5 h-5" />
                          </div>
                          <span className="text-xs font-bold text-slate-900 leading-snug">
                            {cat.name}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <form onSubmit={handleCreateBooking} className="space-y-5">
                <div className="space-y-3">
                  <h3 className="text-base font-extrabold text-slate-900">
                    {dict.maintenance.bookingDetails}
                  </h3>

                  {/* 100% Free OpenStreetMap House Pin Picker */}
                  <FreeOsmLocationPicker
                    value={
                      latitude != null && longitude != null
                        ? { lat: latitude, lng: longitude }
                        : null
                    }
                    onChange={(picked) => {
                      setLatitude(picked.lat);
                      setLongitude(picked.lng);
                      if (picked.address) setAddressEn(picked.address);
                    }}
                    title={
                      isNe
                        ? "घरको सही स्थान पिन गर्नुहोस् (निःशुल्क नक्सा)"
                        : "Pin Your Exact House Location (100% Free Map)"
                    }
                    subtitle={
                      isNe
                        ? "गोपनीयता सुरक्षा: तपाईंले मिस्त्री पक्का नगरेसम्म नजिकका मिस्त्रीलाई ~१५० मि. आसपासको क्षेत्र मात्र देखिन्छ।"
                        : "Privacy protected: nearby Mistris only see your ~150m area until you confirm them."
                    }
                    heightClass="h-[220px]"
                  />

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        {isNe ? "क्षेत्र (ऐच्छिक)" : "Service Area (Optional)"}
                      </label>
                      <select
                        value={locationId}
                        onChange={(e) => setLocationId(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      >
                        <option value="">{isNe ? "क्षेत्र छान्नुहोस्" : "Select Area (Optional)"}</option>
                        {locations.map((loc) => (
                          <option key={loc.id} value={loc.id}>
                            {loc.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <label className="block text-xs font-semibold text-slate-600">
                          {isNe ? "टोल / बाटोको ठेगाना *" : "Street / Tole Address *"}
                        </label>
                        <button
                          type="button"
                          disabled={detectingLocation}
                          onClick={async () => {
                            const detected = await detectExactLocation();
                            if (detected) {
                              setAddressEn(detected.fullAddress || detected.areaName);
                              setLatitude(detected.latitude);
                              setLongitude(detected.longitude);
                              if (detected.locationId) {
                                setLocationId(String(detected.locationId));
                              }
                              toast.success(`${dict.location.currentLocation}: ${detected.areaName}`);
                            }
                          }}
                          className="inline-flex items-center gap-1 text-[11px] font-extrabold text-orange-700 hover:text-orange-800 disabled:opacity-60 cursor-pointer"
                        >
                          {detectingLocation ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <LocateFixed className="w-3.5 h-3.5" />
                          )}
                          <span>
                            {detectingLocation ? dict.location.detecting : dict.location.useExact}
                          </span>
                        </button>
                      </div>
                      <input
                        required
                        value={addressEn}
                        onChange={(e) => setAddressEn(e.target.value)}
                        placeholder={isNe ? "जस्तै: कलंकी चोक, खसीबजार" : "e.g., Street name, Tole, City"}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <input
                      value={landmark}
                      onChange={(e) => setLandmark(e.target.value)}
                      placeholder={isNe ? "नजिकको चिनो (ऐच्छिक)" : "Nearby landmark (optional)"}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                    <input
                      required
                      value={contactName}
                      onChange={(e) => setContactName(e.target.value)}
                      placeholder={isNe ? "तपाईंको नाम *" : "Contact Name *"}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                    <input
                      required
                      value={contactPhone}
                      onChange={(e) => setContactPhone(e.target.value)}
                      placeholder={isNe ? "फोन / ह्वाट्सएप (98...) *" : "Phone / WhatsApp (98...) *"}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>

                  <input
                    value={issueTitleEn}
                    onChange={(e) => setIssueTitleEn(e.target.value)}
                    placeholder={
                      isNe
                        ? "छोटो समस्या (जस्तै: बाथरुमको पाइप चुहियो)"
                        : "Short issue summary (e.g., Bathroom pipe leaking)"
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                  <textarea
                    required
                    rows={3}
                    value={issueDescriptionEn}
                    onChange={(e) => setIssueDescriptionEn(e.target.value)}
                    placeholder={
                      isNe
                        ? "के बिग्रिएको छ? छोटोमा लेख्नुहोस्..."
                        : "Describe what is broken so nearby Mistris bring the right tools..."
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>

                {urgency === "SCHEDULED" && (
                  <div className="space-y-3">
                    <h3 className="text-base font-extrabold text-slate-900">
                      {dict.maintenance.schedule}
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        type="date"
                        required
                        value={preferredDate}
                        onChange={(e) => setPreferredDate(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                      <select
                        value={preferredSlot}
                        onChange={(e) => setPreferredSlot(e.target.value as PreferredSlot)}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      >
                        {SLOTS.map((slot) => (
                          <option key={slot} value={slot}>
                            {dict.maintenance.slots[slot]}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className={`w-full rounded-xl text-white font-extrabold py-3.5 text-sm shadow-sm transition-colors cursor-pointer disabled:opacity-50 ${
                    urgency === "EMERGENCY"
                      ? "bg-red-600 hover:bg-red-700"
                      : "bg-orange-600 hover:bg-orange-700"
                  }`}
                >
                  {submitting
                    ? dict.common.loading
                    : urgency === "EMERGENCY"
                      ? isNe
                        ? "🚨 इमर्जेन्सी मिस्त्री तुरुन्त बोलाउनुहोस् (निःशुल्क)"
                        : "🚨 Broadcast Emergency Mistri Request (Free)"
                      : dict.maintenance.submitBooking}
                </button>
              </form>
            </section>

            {/* Live Homeowner Booking & Incoming Mistri Offers Tracker */}
            <section className="lg:col-span-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
                  <Clock className="w-5 h-5 text-orange-600" />
                  {dict.maintenance.myBookings}
                </h2>
                {hasActiveBooking && (
                  <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                    ● Live Updates
                  </span>
                )}
              </div>

              {myBookings.length === 0 ? (
                <div className="bg-white rounded-2xl border border-slate-200 p-6 text-sm text-slate-500">
                  {dict.maintenance.noBookings}
                </div>
              ) : (
                <div className="space-y-4">
                  {myBookings.map((booking) => {
                    const pendingOffers = (booking.offers || []).filter(
                      (o) => o.status === "PENDING",
                    );
                    const canCompareOffers =
                      !booking.assignedProvider &&
                      (booking.status === "SEARCHING" ||
                        booking.status === "OFFERS_RECEIVED" ||
                        booking.status === "REQUESTED");

                    return (
                      <div
                        key={booking.id}
                        className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-3"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs font-mono font-bold text-slate-500">
                                {booking.bookingCode}
                              </span>
                              {booking.urgency === "EMERGENCY" && (
                                <span className="text-[10px] font-extrabold bg-red-600 text-white px-2 py-0.5 rounded-full">
                                  🚨 SOS
                                </span>
                              )}
                            </div>
                            <h3 className="text-base font-extrabold text-slate-900">
                              {booking.categoryName}
                            </h3>
                            <p className="text-xs text-slate-600">{booking.issueTitle}</p>
                          </div>
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                              STATUS_BADGE[booking.status] || "bg-slate-100 text-slate-700"
                            }`}
                          >
                            {dict.maintenance.status[booking.status] || booking.status}
                          </span>
                        </div>

                        <div className="text-xs text-slate-600 space-y-1">
                          <p>
                            <strong>{isNe ? "ठेगाना:" : "Address:"}</strong> {booking.address}
                          </p>
                          {booking.providerEtaMinutes != null && (
                            <p className="text-sky-700 font-bold">
                              🚗 {isNe ? `मिस्त्री करिब ${booking.providerEtaMinutes} मिनेटमा आइपुग्दै हुनुहुन्छ` : `Mistri ETA: ~${booking.providerEtaMinutes} mins`}
                            </p>
                          )}
                        </div>

                        {/* 3-Minute Kalanki Fallback Reassurance Banner */}
                        {canCompareOffers && booking.kalankiFallbackAlertedAt && pendingOffers.length === 0 && (
                          <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-900 font-semibold">
                            📞{" "}
                            {isNe
                              ? "कलंकी अफिसलाई सूचित गरिएको छ — हाम्रो टोलीले तपाईंलाई छिट्टै कल गरी नजिकको मिस्त्री खटाउँदैछ।"
                              : "Kalanki Office has been alerted automatically and is dispatching a vetted Mistri to you now."}
                          </div>
                        )}

                        {/* Incoming Mistri Offers Comparison (Uber + inDrive Hybrid) */}
                        {canCompareOffers && pendingOffers.length > 0 && (
                          <div className="space-y-2 pt-1">
                            <div className="text-xs font-extrabold text-emerald-800">
                              ✨ {pendingOffers.length}{" "}
                              {isNe ? "नजिकको मिस्त्री तयार छ — १ जना छान्नुहोस्:" : "Mistri(s) ready — pick one to confirm:"}
                            </div>
                            {pendingOffers.map((offer) => (
                              <div
                                key={offer.id}
                                className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3 space-y-2"
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <div>
                                    <div className="text-sm font-extrabold text-slate-900">
                                      {offer.providerName}
                                    </div>
                                    <div className="text-[11px] text-slate-600">
                                      ★ {offer.providerAvgRating.toFixed(1)} · {offer.providerExperienceYears} yrs exp ·{" "}
                                      <strong>~{offer.etaMinutes} min ETA</strong>
                                      {offer.distanceKm != null ? ` · ${offer.distanceKm} km` : ""}
                                    </div>
                                  </div>
                                  <span className="text-[11px] font-extrabold bg-white border border-emerald-200 text-emerald-800 px-2 py-0.5 rounded-lg">
                                    {offer.inspectOnSite || offer.estimatedTotalNpr == null
                                      ? isNe
                                        ? "हेरेपछि दर तय"
                                        : "Inspect on site"
                                      : `Est. NPR ${offer.estimatedTotalNpr}`}
                                  </span>
                                </div>
                                {offer.message && (
                                  <p className="text-xs text-slate-700 italic">
                                    &ldquo;{offer.message}&rdquo;
                                  </p>
                                )}
                                <button
                                  type="button"
                                  disabled={acceptingOfferId === offer.id}
                                  onClick={() => void handleAcceptOffer(booking.id, offer.id)}
                                  className="w-full rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white py-2 text-xs font-extrabold cursor-pointer disabled:opacity-50"
                                >
                                  {acceptingOfferId === offer.id
                                    ? dict.common.loading
                                    : isNe
                                      ? "✅ यो मिस्त्री पक्का गर्नुहोस् (फोन र ठेगाना खोल्नुहोस्)"
                                      : "✅ Confirm This Mistri (Unlock Call & Pin)"}
                                </button>
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Confirmed / Assigned Mistri Contact Card */}
                        {booking.assignedProvider && (
                          <div className="rounded-xl bg-indigo-50 border border-indigo-200 p-3 space-y-2">
                            <div className="text-xs">
                              <p className="font-extrabold text-indigo-950">
                                {dict.maintenance.assignedTechnician}: {booking.assignedProvider.fullName}
                              </p>
                              <p className="text-indigo-700">
                                ★ {booking.assignedProvider.avgRating.toFixed(1)} ·{" "}
                                {booking.assignedProvider.experienceYears} yrs exp
                              </p>
                            </div>
                            <div className="flex flex-wrap gap-2">
                              <a
                                href={`tel:${booking.assignedProvider.phone}`}
                                className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 text-white px-3 py-1.5 text-xs font-bold"
                              >
                                <Phone className="w-3.5 h-3.5" />
                                {booking.assignedProvider.phone}
                              </a>
                              <a
                                href={buildMistriWaUrl(
                                  booking.assignedProvider.phone,
                                  `Namaste ${booking.assignedProvider.fullName}, regarding Mistri Sewa booking ${booking.bookingCode} (${booking.categoryName}).`,
                                )}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 rounded-lg bg-green-600 text-white px-3 py-1.5 text-xs font-bold"
                              >
                                💬 WhatsApp
                              </a>
                            </div>
                          </div>
                        )}

                        <div className="flex flex-wrap gap-2 pt-1">
                          {booking.status === "COMPLETED" && !booking.review && (
                            <button
                              type="button"
                              onClick={() => setReviewBookingId(booking.id)}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 text-white px-3 py-1.5 text-xs font-bold cursor-pointer hover:bg-amber-600"
                            >
                              <Star className="w-3.5 h-3.5" />
                              {dict.maintenance.rateService}
                            </button>
                          )}

                          {booking.review && (
                            <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                              <CheckCircle2 className="w-4 h-4" />
                              Rated {booking.review.rating}/5
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        )}
      </div>

      {/* Post-Job Review Modal */}
      {reviewBookingId && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmitReview}
            className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl"
          >
            <h3 className="text-lg font-bold text-slate-900">{dict.maintenance.rateService}</h3>
            <div className="flex gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setReviewRating(star)}
                  className={`p-2 rounded-lg border cursor-pointer ${
                    star <= reviewRating
                      ? "bg-amber-400 border-amber-500 text-white"
                      : "bg-slate-50 border-slate-200 text-slate-400"
                  }`}
                >
                  <Star className="w-5 h-5 fill-current" />
                </button>
              ))}
            </div>
            <textarea
              rows={3}
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              placeholder={
                isNe
                  ? "मिस्त्रीको समयपालना र कामको गुणस्तरबारे छोटो अनुभव लेख्नुहोस्..."
                  : "Share feedback on the Mistri's punctuality and repair quality..."
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <div className="flex gap-2 justify-end">
              <button
                type="button"
                onClick={() => setReviewBookingId(null)}
                className="rounded-lg border px-4 py-2 text-sm font-semibold text-slate-700 cursor-pointer"
              >
                {dict.common.cancel}
              </button>
              <button
                type="submit"
                className="rounded-lg bg-orange-600 px-4 py-2 text-sm font-bold text-white cursor-pointer"
              >
                {dict.maintenance.submitReview}
              </button>
            </div>
          </form>
        </div>
      )}
    </main>
  );
}
