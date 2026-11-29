"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import imageCompression from "browser-image-compression";
import {
  BedDouble,
  Briefcase,
  Building2,
  Bus,
  Car,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Home,
  ImagePlus,
  Layers,
  LayoutGrid,
  Loader2,
  MapPin,
  Minus,
  PawPrint,
  Phone,
  Plus,
  ShieldCheck,
  Sofa,
  Sparkles,
  Store,
  Trash2,
  Users,
  UtensilsCrossed,
  Wifi,
  Droplets,
  Bike,
  Bath,
  LandPlot,
  LogIn,
} from "lucide-react";
import { toast } from "sonner";
import {
  buildAutoPropertyCopy,
  formatPropertyUnitLabel,
  MAX_PROPERTY_PHOTOS,
  PROPERTY_FACILITY_CATALOG,
  PROPERTY_TYPE_CATALOG,
} from "@onlinehome/schemas";
import { useAuth } from "@/contexts/AuthContext";
import { useLocale } from "@/contexts/LocaleContext";

const GUEST_CLAIM_STORAGE_KEY = "oh_guest_pending_claim_v1";

const POPULAR_AREAS = [
  { en: "Kalanki, Kathmandu", ne: "कलंकी, काठमाडौं", lat: 27.6933, lng: 85.2816 },
  { en: "New Baneshwor, Kathmandu", ne: "नयाँ बानेश्वर, काठमाडौं", lat: 27.6889, lng: 85.3357 },
  { en: "Koteshwor, Kathmandu", ne: "कोटेश्वर, काठमाडौं", lat: 27.6756, lng: 85.3459 },
  { en: "Patan / Jawalakhel, Lalitpur", ne: "पाटन / जावलाखेल, ललितपुर", lat: 27.6731, lng: 85.3137 },
  { en: "Imadol, Lalitpur", ne: "इमाडोल, ललितपुर", lat: 27.6634, lng: 85.3494 },
  { en: "Bhaisepati, Lalitpur", ne: "भैंसेपाटी, ललितपुर", lat: 27.6512, lng: 85.3064 },
  { en: "Chabahil, Kathmandu", ne: "चाबहिल, काठमाडौं", lat: 27.7172, lng: 85.3463 },
  { en: "Budhanilkantha, Kathmandu", ne: "बूढानीलकण्ठ, काठमाडौं", lat: 27.7782, lng: 85.3621 },
  { en: "Kirtipur, Kathmandu", ne: "कीर्तिपुर, काठमाडौं", lat: 27.6787, lng: 85.2775 },
  { en: "Suryabinayak, Bhaktapur", ne: "सूर्यविनायक, भक्तपुर", lat: 27.6644, lng: 85.4241 },
  { en: "Pokhara", ne: "पोखरा", lat: 28.2096, lng: 83.9856 },
];

const TYPE_ICONS = {
  room: BedDouble,
  bk: UtensilsCrossed,
  bhk: LayoutGrid,
  apartment: Building2,
  house: Home,
  flat: Layers,
  hostel: Users,
  "office-space": Briefcase,
  land: LandPlot,
  shutter: Store,
};

const FACILITY_ICONS = {
  wifi: Wifi,
  "attached-bathroom": Bath,
  "common-bathroom": Droplets,
  "water-24h": Droplets,
  "bike-parking": Bike,
  "car-parking": Car,
  "bus-stop": Bus,
  furnished: Sofa,
  "modular-kitchen": UtensilsCrossed,
  "pets-allowed": PawPrint,
};

function StepBadge({ number }) {
  return (
    <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white text-sm font-black shadow-xs">
      {number}
    </span>
  );
}

export default function AddNewListing() {
  const { user, profile, openAuthModal } = useAuth();
  const { locale, localizePath } = useLocale();
  const isNe = locale === "ne";

  const [action, setAction] = useState("Rent");
  const [propertyType, setPropertyType] = useState("Room");
  const [unitCount, setUnitCount] = useState(1);
  const [price, setPrice] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [coordinates, setCoordinates] = useState(null);
  const [facilities, setFacilities] = useState([]);
  const [imageUrls, setImageUrls] = useState([]);
  const [videoUrl, setVideoUrl] = useState("");
  const [uploadingPhotos, setUploadingPhotos] = useState(false);

  const [showCustomCopy, setShowCustomCopy] = useState(false);
  const [customTitle, setCustomTitle] = useState("");
  const [customDescription, setCustomDescription] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [submittedResult, setSubmittedResult] = useState(null);
  const [claiming, setClaiming] = useState(false);
  const [claimed, setClaimed] = useState(false);

  const fileInputRef = useRef(null);
  const phonePrefilledRef = useRef(false);

  // Pre-fill owner's mobile number automatically when logged in
  useEffect(() => {
    const candidate =
      profile?.phone ||
      user?.user_metadata?.phone ||
      user?.phone ||
      "";
    if (candidate && !phonePrefilledRef.current && !phone) {
      phonePrefilledRef.current = true;
      setPhone(candidate);
    }
  }, [profile?.phone, user, phone]);

  // Filter visible property types cleanly by Rent vs Sell
  const visiblePropertyTypes = useMemo(
    () =>
      PROPERTY_TYPE_CATALOG.filter(
        (item) =>
          item.actionScope === "both" ||
          (action === "Rent" ? item.actionScope === "rent" : item.actionScope === "sell"),
      ),
    [action],
  );

  // Ensure selected propertyType stays valid when toggling Rent <-> Sell
  useEffect(() => {
    const valid = visiblePropertyTypes.some((item) => item.value === propertyType);
    if (!valid && visiblePropertyTypes.length > 0) {
      setPropertyType(action === "Sell" ? "House" : "Room");
    }
  }, [action, propertyType, visiblePropertyTypes]);

  const activeTypeMeta = useMemo(
    () => PROPERTY_TYPE_CATALOG.find((item) => item.value === propertyType) || PROPERTY_TYPE_CATALOG[0],
    [propertyType],
  );

  const autoCopy = useMemo(
    () =>
      buildAutoPropertyCopy({
        action,
        propertyType,
        unitCount,
        address: address.trim() || (isNe ? "काठमाडौं उपत्यका" : "Kathmandu Valley"),
        price: Number(price) || (action === "Rent" ? 15000 : 15000000),
        facilities,
      }),
    [action, propertyType, unitCount, address, price, facilities, isNe],
  );

  // Auto-claim guest listing after Google / Facebook / Email sign-in
  const claimPendingListing = useCallback(async (pendingListingId, claimToken) => {
    if (!pendingListingId || !claimToken) return;
    setClaiming(true);
    try {
      const res = await fetch("/api/v1/properties/claim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ pendingListingId, claimToken }),
      });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.ok) {
        setClaimed(true);
        try {
          sessionStorage.removeItem(GUEST_CLAIM_STORAGE_KEY);
        } catch {}
        toast.success(
          isNe
            ? "यो प्रोपर्टी तपाईंको खातामा सफलतापूर्वक जोडियो!"
            : "Listing linked to your account successfully!",
        );
      }
    } catch {
      // Non-fatal
    } finally {
      setClaiming(false);
    }
  }, [isNe]);

  useEffect(() => {
    if (!user) return;
    if (submittedResult?.isGuest && submittedResult?.claimToken && !claimed) {
      void claimPendingListing(submittedResult.id, submittedResult.claimToken);
      return;
    }
    try {
      const raw = sessionStorage.getItem(GUEST_CLAIM_STORAGE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw);
      if (saved?.id && saved?.claimToken) {
        setSubmittedResult(saved);
        void claimPendingListing(saved.id, saved.claimToken);
      }
    } catch {}
  }, [user, submittedResult, claimed, claimPendingListing]);

  const toggleFacility = (slug) => {
    setFacilities((prev) =>
      prev.includes(slug) ? prev.filter((item) => item !== slug) : [...prev, slug],
    );
  };

  const handlePhotoFiles = async (event) => {
    const selected = Array.from(event.target.files || []);
    if (event.target) event.target.value = "";
    if (selected.length === 0) return;

    const remaining = MAX_PROPERTY_PHOTOS - imageUrls.length;
    if (remaining <= 0) {
      toast.error(
        isNe
          ? `अधिकतम ${MAX_PROPERTY_PHOTOS} वटा फोटो मात्र राख्न मिल्छ।`
          : `Maximum ${MAX_PROPERTY_PHOTOS} photos allowed to keep uploads fast.`,
      );
      return;
    }

    const batch = selected.slice(0, remaining);
    if (selected.length > remaining) {
      toast.info(
        isNe
          ? `अधिकतम ${MAX_PROPERTY_PHOTOS} फोटो सीमाका कारण पहिलो ${remaining} फोटो अपलोड हुँदैछ।`
          : `Uploading first ${remaining} photo(s) (max ${MAX_PROPERTY_PHOTOS} allowed).`,
      );
    }

    setUploadingPhotos(true);
    const uploaded = [];
    try {
      for (const rawFile of batch) {
        let uploadFile = rawFile;
        try {
          uploadFile = await imageCompression(rawFile, {
            maxSizeMB: 0.35,
            maxWidthOrHeight: 1280,
            useWebWorker: true,
          });
        } catch {
          // Fallback to original file if compression fails
        }

        const signRes = await fetch("/api/v1/uploads/signed-url", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({
            purpose: "property-images",
            fileName: uploadFile.name || `property-${Date.now()}.jpg`,
            contentType: uploadFile.type || "image/jpeg",
          }),
        });
        const signJson = await signRes.json().catch(() => null);
        if (!signRes.ok || !signJson?.ok) {
          throw new Error(signJson?.error?.message || "Could not prepare photo upload");
        }

        const putRes = await fetch(signJson.data.signedUrl, {
          method: "PUT",
          headers: { "Content-Type": uploadFile.type || "image/jpeg" },
          body: uploadFile,
        });
        if (!putRes.ok) {
          throw new Error("Photo upload failed");
        }
        uploaded.push(signJson.data.publicUrl);
      }

      if (uploaded.length > 0) {
        setImageUrls((prev) => [...prev, ...uploaded].slice(0, MAX_PROPERTY_PHOTOS));
        toast.success(
          isNe
            ? `${uploaded.length} फोटो अपलोड भयो।`
            : `${uploaded.length} photo(s) uploaded!`,
        );
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Photo upload failed.");
    } finally {
      setUploadingPhotos(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const numericPrice = Number(String(price).replace(/,/g, "").trim());
    const cleanPhone = phone.trim();

    if (!numericPrice || numericPrice <= 0) {
      toast.error(
        isNe
          ? action === "Rent"
            ? "कृपया मासिक भाडा रकम लेख्नुहोस्।"
            : "कृपया प्रोपर्टीको मूल्य लेख्नुहोस्।"
          : action === "Rent"
            ? "Please enter the monthly rent amount."
            : "Please enter the property price.",
      );
      return;
    }

    if (cleanPhone.length < 7) {
      toast.error(
        isNe
          ? "कृपया मान्य मोबाइल नम्बर लेख्नुहोस् (जस्तै: 98XXXXXXXX)।"
          : "Please enter a valid mobile number (e.g. 98XXXXXXXX).",
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/v1/properties", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          action,
          propertyType,
          unitCount: activeTypeMeta.hasUnits ? unitCount : 1,
          price: numericPrice,
          phone: cleanPhone,
          address: address.trim(),
          coordinates,
          isApproxLocation: true,
          facilities,
          imageUrls: imageUrls.slice(0, MAX_PROPERTY_PHOTOS),
          videoUrl: videoUrl.trim(),
          postTitle: customTitle.trim(),
          description: customDescription.trim(),
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.ok) {
        throw new Error(json?.error?.message || "Could not submit your listing.");
      }

      const data = json.data;
      setSubmittedResult(data);
      if (data.isGuest && data.claimToken) {
        try {
          sessionStorage.setItem(GUEST_CLAIM_STORAGE_KEY, JSON.stringify(data));
        } catch {}
      }
      toast.success(
        isNe
          ? "तपाईंको प्रोपर्टी निःशुल्क पेश भयो!"
          : "Your property listing was submitted free!",
      );
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to submit property.");
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedResult) {
    return (
      <div className="min-h-[80vh] bg-slate-50 py-10 px-4">
        <div className="max-w-2xl mx-auto space-y-5">
          <div className="rounded-3xl bg-white border border-emerald-200 shadow-lg p-6 sm:p-8 text-center space-y-4">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
              <CheckCircle2 className="h-9 w-9" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900">
              {isNe ? "प्रोपर्टी सफलतापूर्वक पेश भयो!" : "Property Submitted Successfully!"}
            </h1>
            <p className="text-base font-medium text-slate-600 max-w-lg mx-auto">
              {isNe
                ? "अनलाइनहोम कलंकी टोलीले छिट्टै तपाईंलाई कल गरेर बाँकी विवरण प्रमाणित गरी साइटमा लाइभ गर्नेछ। पोस्टिङ १००% निःशुल्क छ।"
                : "Our OnlineHome Kalanki team will call you shortly to confirm any extra details and publish it live. Listing is 100% free."}
            </p>

            <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 text-left space-y-1.5">
              <p className="text-xs font-extrabold uppercase tracking-wider text-emerald-700">
                {isNe ? `विज्ञापन #${submittedResult.id}` : `Submission #${submittedResult.id}`}
              </p>
              <p className="text-lg font-extrabold text-slate-900">
                {isNe && submittedResult.postTitleNe
                  ? submittedResult.postTitleNe
                  : submittedResult.postTitle}
              </p>
              <p className="text-sm font-semibold text-slate-600 flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-emerald-600 shrink-0" />
                <span>{submittedResult.address}</span>
              </p>
            </div>

            {/* 1-Tap Claim Account for Guest Owners (100% Supabase Google/Facebook/Email — Zero SMS OTP) */}
            {submittedResult.isGuest && !claimed && (
              <div className="rounded-2xl bg-gradient-to-br from-emerald-50 to-teal-50 border-2 border-emerald-300 p-5 text-left space-y-3">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white">
                    <LogIn className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-black text-emerald-950">
                      {isNe
                        ? "आफ्नो खातासँग जोड्नुहोस् (ऐच्छिक)"
                        : "Save & Track This Listing in Your Account"}
                    </h2>
                    <p className="text-sm text-emerald-900/80 font-medium mt-0.5">
                      {isNe
                        ? "Google, Facebook वा Email बाट १ ट्यापमा साइन-इन गरेर यो पोस्ट भविष्यमा एडिट वा व्यवस्थापन गर्नुहोस्।"
                        : "Sign in with Google, Facebook, or Email in one tap to claim this listing, check approval status, or edit anytime."}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={claiming}
                  onClick={() => openAuthModal({ mode: "signin" })}
                  className="w-full h-12 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold text-base shadow-md transition-colors cursor-pointer disabled:opacity-60"
                >
                  {claiming
                    ? isNe
                      ? "खातामा जोडिँदैछ..."
                      : "Linking to your account..."
                    : isNe
                      ? "Google / Facebook / Email बाट जोड्नुहोस्"
                      : "Continue with Google / Facebook / Email"}
                </button>
              </div>
            )}

            {claimed && (
              <div className="inline-flex items-center gap-2 rounded-full bg-emerald-100 text-emerald-800 px-4 py-1.5 text-sm font-extrabold">
                <ShieldCheck className="h-4 w-4" />
                <span>
                  {isNe ? "तपाईंको खातामा सफलतापूर्वक जोडियो" : "Linked to your OnlineHome account"}
                </span>
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setSubmittedResult(null);
                  setClaimed(false);
                  setPrice("");
                  setAddress("");
                  setFacilities([]);
                  setImageUrls([]);
                  setCustomTitle("");
                  setCustomDescription("");
                }}
                className="flex-1 h-12 rounded-xl border-2 border-emerald-700 text-emerald-800 hover:bg-emerald-50 font-extrabold text-base transition-colors cursor-pointer"
              >
                {isNe ? "अर्को प्रोपर्टी थप्नुहोस्" : "Post Another Property"}
              </button>
              <Link
                href={localizePath("/all-properties")}
                className="flex-1 inline-flex items-center justify-center h-12 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-base transition-colors"
              >
                {isNe ? "सबै प्रोपर्टी हेर्नुहोस्" : "Browse Properties"}
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 py-6 sm:py-10 px-3.5 sm:px-6">
      <div className="max-w-3xl mx-auto">
        {/* Page Heading (RoomSewa-inspired clean clarity) */}
        <div className="mb-6 sm:mb-8">
          <div className="inline-flex items-center gap-2 rounded-full bg-emerald-100 border border-emerald-200 px-3.5 py-1 text-xs sm:text-sm font-extrabold text-emerald-800 mb-3">
            <Sparkles className="h-4 w-4 text-emerald-600" />
            <span>
              {isNe
                ? "१००% निःशुल्क · केवल मोबाइल नम्बर र भाडा/मूल्य अनिवार्य"
                : "100% Free · Only Mobile Number & Rent/Price Compulsory"}
            </span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
            {isNe ? "आफ्नो प्रोपर्टी राख्नुहोस्" : "List your property"}
          </h1>
          <p className="mt-2 text-base sm:text-lg text-slate-600 font-medium">
            {isNe
              ? "निःशुल्क विज्ञापन। विवरण भर्नुहोस्—शीर्षक र विवरण हामी आफैं लेखिदिन्छौं, र बाँकी कुरा हाम्रो टोलीले कल गरेर पूरा गरिदिनेछ।"
              : "Free to list. Fill in what you know — we write the title and description for you, and our team can call to fill the rest."}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* ================= STEP 1: PROPERTY TYPE + UNITS AVAILABLE ================= */}
          <section className="rounded-2xl bg-white border border-slate-200/90 shadow-xs p-5 sm:p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="flex items-start gap-3">
                <StepBadge number={1} />
                <div>
                  <h2 className="text-xl font-black text-slate-900">
                    {isNe ? "प्रोपर्टीको प्रकार" : "Property type"}
                  </h2>
                  <p className="text-sm text-slate-500 font-medium">
                    {action === "Rent"
                      ? isNe
                        ? "तपाईं के भाडामा लगाउँदै हुनुहुन्छ?"
                        : "What are you renting out?"
                      : isNe
                        ? "तपाईं के बिक्री गर्दै हुनुहुन्छ?"
                        : "What are you selling?"}
                  </p>
                </div>
              </div>

              {/* Rent | Sell Toggle */}
              <div className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200 self-start sm:self-auto">
                <button
                  type="button"
                  onClick={() => setAction("Rent")}
                  className={`px-4 py-2 rounded-lg text-sm font-extrabold transition-all cursor-pointer ${
                    action === "Rent"
                      ? "bg-emerald-700 text-white shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {isNe ? "भाडामा (Rent)" : "For Rent"}
                </button>
                <button
                  type="button"
                  onClick={() => setAction("Sell")}
                  className={`px-4 py-2 rounded-lg text-sm font-extrabold transition-all cursor-pointer ${
                    action === "Sell"
                      ? "bg-blue-700 text-white shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {isNe ? "बिक्रीमा (Sell)" : "For Sale"}
                </button>
              </div>
            </div>

            {/* RoomSewa-style Icon Pills */}
            <div className="flex flex-wrap gap-2.5">
              {visiblePropertyTypes.map((pt) => {
                const Icon = TYPE_ICONS[pt.slug] || Home;
                const active = propertyType === pt.value;
                return (
                  <button
                    key={pt.slug}
                    type="button"
                    onClick={() => setPropertyType(pt.value)}
                    className={`inline-flex items-center gap-2 rounded-xl border-2 px-4 py-2.5 text-sm sm:text-base font-extrabold transition-all cursor-pointer ${
                      active
                        ? "border-emerald-600 bg-emerald-50 text-emerald-800 shadow-xs ring-2 ring-emerald-500/15"
                        : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                    }`}
                  >
                    <Icon
                      className={`h-5 w-5 shrink-0 ${
                        active ? "text-emerald-700" : "text-slate-500"
                      }`}
                    />
                    <span>{isNe ? pt.labelNe : pt.labelEn}</span>
                  </button>
                );
              })}
            </div>

            {/* Helpful explanation for BK / BHK / etc. */}
            <p className="text-xs sm:text-sm font-semibold text-emerald-800 bg-emerald-50/70 border border-emerald-200/70 rounded-xl px-3.5 py-2">
              <span className="font-black">
                {formatPropertyUnitLabel(propertyType, activeTypeMeta.hasUnits ? unitCount : 1, locale)}
              </span>
              {" · "}
              <span className="text-slate-600">
                {isNe ? activeTypeMeta.shortHintNe : activeTypeMeta.shortHintEn}
              </span>
            </p>

            {/* Units Available (- 1 +) Stepper */}
            {activeTypeMeta.hasUnits && (
              <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-4">
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">
                    {isNe ? "उपलब्ध संख्या (Units available)" : "Units available"}
                  </h3>
                  <p className="text-sm text-slate-500 font-medium">
                    {isNe
                      ? "जस्तै: १ कोठा, २ कोठा, १ BK, २ BHK आदि"
                      : "e.g., 1 Room, 2 Rooms, 1 BK, 2 BHK, etc."}
                  </p>
                </div>

                <div className="inline-flex items-center rounded-xl border-2 border-slate-200 bg-white overflow-hidden shadow-2xs shrink-0">
                  <button
                    type="button"
                    onClick={() => setUnitCount((c) => Math.max(1, c - 1))}
                    disabled={unitCount <= 1}
                    aria-label="Decrease units"
                    className="h-11 w-11 inline-flex items-center justify-center text-slate-700 hover:bg-slate-100 disabled:opacity-35 cursor-pointer"
                  >
                    <Minus className="h-4.5 w-4.5 stroke-[2.5]" />
                  </button>
                  <span className="min-w-[44px] text-center text-lg font-black text-slate-900 tabular-nums">
                    {unitCount}
                  </span>
                  <button
                    type="button"
                    onClick={() => setUnitCount((c) => Math.min(20, c + 1))}
                    disabled={unitCount >= 20}
                    aria-label="Increase units"
                    className="h-11 w-11 inline-flex items-center justify-center text-emerald-700 hover:bg-emerald-50 disabled:opacity-35 cursor-pointer"
                  >
                    <Plus className="h-4.5 w-4.5 stroke-[2.5]" />
                  </button>
                </div>
              </div>
            )}
          </section>

          {/* ================= STEP 2: RENT / PRICE & MOBILE NUMBER (COMPULSORY) ================= */}
          <section className="rounded-2xl bg-white border-2 border-emerald-200 shadow-xs p-5 sm:p-6 space-y-4">
            <div className="flex items-start gap-3">
              <StepBadge number={2} />
              <div>
                <h2 className="text-xl font-black text-slate-900">
                  {action === "Rent"
                    ? isNe
                      ? "मासिक भाडा र मोबाइल नम्बर *"
                      : "Monthly Rent & Mobile Number *"
                    : isNe
                      ? "मूल्य र मोबाइल नम्बर *"
                      : "Total Price & Mobile Number *"}
                </h2>
                <p className="text-sm text-slate-500 font-medium">
                  {isNe
                    ? "यी दुई मात्र अनिवार्य छन् — बाँकी विवरण हामी कल गरेर पनि भर्न सक्छौं।"
                    : "Only these two fields are compulsory — we can call you to fill any remaining details."}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-extrabold text-slate-800 mb-1.5">
                  {action === "Rent"
                    ? isNe
                      ? "मासिक भाडा (रु.) *"
                      : "Monthly Rent (NPR) *"
                    : isNe
                      ? "कुल मूल्य (रु.) *"
                      : "Total Price (NPR) *"}
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-black text-emerald-700">
                    {isNe ? "रु." : "NPR"}
                  </span>
                  <input
                    type="number"
                    inputMode="numeric"
                    min="1"
                    required
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    placeholder={action === "Rent" ? "15000" : "25000000"}
                    className="w-full h-13 pl-14 pr-4 rounded-xl border-2 border-slate-200 focus:border-emerald-600 focus:ring-4 focus:ring-emerald-500/15 outline-none text-lg font-extrabold text-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-extrabold text-slate-800 mb-1.5">
                  {isNe ? "तपाईंको मोबाइल नम्बर *" : "Your Mobile Number *"}
                </label>
                <div className="relative">
                  <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 h-5 w-5 text-emerald-700" />
                  <input
                    type="tel"
                    inputMode="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="98XXXXXXXX"
                    className="w-full h-13 pl-11 pr-4 rounded-xl border-2 border-slate-200 focus:border-emerald-600 focus:ring-4 focus:ring-emerald-500/15 outline-none text-lg font-extrabold text-slate-900"
                  />
                </div>
                <p className="mt-1.5 text-xs font-semibold text-emerald-800 flex items-center gap-1">
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                  <span>
                    {user
                      ? isNe
                        ? "खाताबाट स्वतः भरियो · नम्बर गोप्य राखिन्छ"
                        : "Auto-filled from your account · Kept private"
                      : isNe
                        ? "नम्बर सार्वजनिक हुँदैन · लग-इन बिना नै पोस्ट गर्न मिल्छ"
                        : "Kept strictly private · No login required to post"}
                  </span>
                </p>
              </div>
            </div>
          </section>

          {/* ================= STEP 3: APPROXIMATE LOCATION (OPTIONAL) ================= */}
          <section className="rounded-2xl bg-white border border-slate-200/90 shadow-xs p-5 sm:p-6 space-y-4">
            <div className="flex items-start gap-3">
              <StepBadge number={3} />
              <div>
                <h2 className="text-xl font-black text-slate-900">
                  {isNe ? "अनुमानित स्थान (ऐच्छिक)" : "Approximate Location (Optional)"}
                </h2>
                <p className="text-sm text-slate-500 font-medium">
                  {isNe
                    ? "क्षेत्र वा टोलको नाम लेख्नुहोस् वा तलबाट छान्नुहोस्।"
                    : "Enter the neighborhood or tap a popular area below."}
                </p>
              </div>
            </div>

            <div className="relative">
              <MapPin className="absolute left-3.5 top-1/2 -translate-y-1/2 h-5 w-5 text-emerald-700" />
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder={
                  isNe
                    ? "जस्तै: कलंकी, नयाँ बानेश्वर, इमाडोल, पोखरा..."
                    : "e.g., Kalanki, New Baneshwor, Patan, Pokhara..."
                }
                className="w-full h-12 pl-11 pr-4 rounded-xl border-2 border-slate-200 focus:border-emerald-600 focus:ring-4 focus:ring-emerald-500/15 outline-none text-base font-bold text-slate-900"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              {POPULAR_AREAS.map((area) => {
                const label = isNe ? area.ne : area.en;
                const active = address === area.en || address === area.ne;
                return (
                  <button
                    key={area.en}
                    type="button"
                    onClick={() => {
                      setAddress(area.en);
                      setCoordinates({ lat: area.lat, lng: area.lng });
                    }}
                    className={`rounded-full px-3 py-1.5 text-xs sm:text-sm font-bold border transition-colors cursor-pointer ${
                      active
                        ? "border-emerald-600 bg-emerald-50 text-emerald-800"
                        : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-emerald-50/60"
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            {/* Explicit Approximate Privacy Notice */}
            <div className="rounded-xl bg-emerald-50/80 border border-emerald-200 p-3.5 flex items-start gap-2.5">
              <ShieldCheck className="h-5 w-5 text-emerald-700 shrink-0 mt-0.5" />
              <p className="text-xs sm:text-sm font-semibold text-emerald-950 leading-relaxed">
                {isNe
                  ? "गोपनीयता सुरक्षा: तपाईंको घरको ठ्याक्कै ठेगाना सार्वजनिक गरिँदैन। जानिबुझी नक्सामा करिब ४५० मिटरको अनुमानित क्षेत्र मात्र देखाइन्छ।"
                  : "Privacy Protection: Your exact house pin is never shown publicly. We purposefully display only an approximate ~450m neighborhood circle to keep owners safe."}
              </p>
            </div>
          </section>

          {/* ================= STEP 4: FACILITIES (OPTIONAL) ================= */}
          <section className="rounded-2xl bg-white border border-slate-200/90 shadow-xs p-5 sm:p-6 space-y-4">
            <div className="flex items-start gap-3">
              <StepBadge number={4} />
              <div>
                <h2 className="text-xl font-black text-slate-900">
                  {isNe ? "सुविधाहरू (Facilities)" : "Facilities"}
                </h2>
                <p className="text-sm text-slate-500 font-medium">
                  {isNe
                    ? "ऐच्छिक। तपाईंको प्रोपर्टीमा भएका सुविधाहरूमा टिक लगाउनुहोस्।"
                    : "Optional. Tick everything the property has."}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5">
              {PROPERTY_FACILITY_CATALOG.map((fac) => {
                const Icon = FACILITY_ICONS[fac.slug] || Check;
                const active = facilities.includes(fac.slug);
                return (
                  <button
                    key={fac.slug}
                    type="button"
                    onClick={() => toggleFacility(fac.slug)}
                    className={`inline-flex items-center gap-2 rounded-xl border-2 px-3.5 py-2.5 text-sm sm:text-base font-bold transition-all cursor-pointer ${
                      active
                        ? "border-emerald-600 bg-emerald-50 text-emerald-900 shadow-xs"
                        : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                    }`}
                  >
                    <Icon
                      className={`h-4.5 w-4.5 shrink-0 ${
                        active ? "text-emerald-700" : "text-slate-500"
                      }`}
                    />
                    <span>{isNe ? fac.labelNe : fac.labelEn}</span>
                    {active && <Check className="h-4 w-4 text-emerald-700 stroke-[3]" />}
                  </button>
                );
              })}
            </div>
          </section>

          {/* ================= STEP 5: PHOTOS (OPTIONAL · MAX 5 PHOTOS) ================= */}
          <section className="rounded-2xl bg-white border border-slate-200/90 shadow-xs p-5 sm:p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <StepBadge number={5} />
                <div>
                  <h2 className="text-xl font-black text-slate-900">
                    {isNe ? "फोटोहरू (अधिकतम ५ वटा)" : "Photos (Optional · Max 5)"}
                  </h2>
                  <p className="text-sm text-slate-500 font-medium">
                    {isNe
                      ? "सर्भर स्पेस बचाउन र छिटो खुल्न अधिकतम ५ वटा स्पष्ट फोटो मात्र अपलोड गर्न मिल्छ।"
                      : "Up to 5 compressed photos allowed to save storage and load lightning fast."}
                  </p>
                </div>
              </div>
              <span className="rounded-full bg-slate-100 border border-slate-200 px-3 py-1 text-xs font-black text-slate-700 shrink-0">
                {imageUrls.length} / {MAX_PROPERTY_PHOTOS}
              </span>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={handlePhotoFiles}
              className="hidden"
            />

            {imageUrls.length < MAX_PROPERTY_PHOTOS && (
              <button
                type="button"
                disabled={uploadingPhotos}
                onClick={() => fileInputRef.current?.click()}
                className="w-full rounded-2xl border-2 border-dashed border-emerald-300 bg-emerald-50/40 hover:bg-emerald-50 py-6 px-4 flex flex-col items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
              >
                {uploadingPhotos ? (
                  <>
                    <Loader2 className="h-8 w-8 text-emerald-700 animate-spin" />
                    <span className="text-sm font-extrabold text-emerald-800">
                      {isNe ? "फोटो कम्प्रेस र अपलोड हुँदैछ..." : "Compressing & uploading photos..."}
                    </span>
                  </>
                ) : (
                  <>
                    <ImagePlus className="h-8 w-8 text-emerald-700" />
                    <span className="text-base font-extrabold text-emerald-900">
                      {isNe
                        ? `फोटो छान्नुहोस् (${MAX_PROPERTY_PHOTOS - imageUrls.length} बाँकी)`
                        : `Add Property Photos (${MAX_PROPERTY_PHOTOS - imageUrls.length} remaining)`}
                    </span>
                    <span className="text-xs font-medium text-slate-500">
                      JPG, PNG or WebP · Auto-compressed
                    </span>
                  </>
                )}
              </button>
            )}

            {imageUrls.length > 0 && (
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
                {imageUrls.map((url, idx) => (
                  <div
                    key={url}
                    className="relative aspect-square rounded-xl overflow-hidden border border-slate-200 bg-slate-100 group"
                  >
                    <Image
                      src={url}
                      alt={`Property photo ${idx + 1}`}
                      fill
                      sizes="140px"
                      className="object-cover"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setImageUrls((prev) => prev.filter((item) => item !== url))
                      }
                      aria-label="Remove photo"
                      className="absolute top-1.5 right-1.5 h-7 w-7 rounded-full bg-slate-900/80 hover:bg-rose-600 text-white flex items-center justify-center cursor-pointer transition-colors"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Optional YouTube Video Tour URL */}
            <div className="pt-4 mt-4 border-t border-slate-100 space-y-2">
              <label
                htmlFor="property-youtube-url"
                className="flex items-center justify-between text-sm font-extrabold text-slate-800"
              >
                <span>
                  {isNe
                    ? "युट्युब भिडियो लिङ्क (ऐच्छिक)"
                    : "YouTube Video Tour Link (Optional)"}
                </span>
                <span className="text-[11px] font-bold text-red-600 bg-red-50 border border-red-200 rounded-full px-2.5 py-0.5">
                  YouTube / Shorts
                </span>
              </label>
              <input
                id="property-youtube-url"
                type="url"
                value={videoUrl}
                onChange={(e) => setVideoUrl(e.target.value)}
                placeholder="https://www.youtube.com/watch?v=... or https://youtube.com/shorts/..."
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
              <p className="text-xs text-slate-500">
                {isNe
                  ? "यदि तपाईंको प्रोपर्टीको YouTube वा Shorts भिडियो छ भने लिङ्क राख्नुहोस् — प्रोपर्टी पेजमा सिधै प्ले हुनेछ।"
                  : "Paste a YouTube or YouTube Shorts link — it will embed directly on your property page."}
              </p>
            </div>
          </section>

          {/* ================= AUTO-GENERATED TITLE / DESCRIPTION PREVIEW ================= */}
          <section className="rounded-2xl bg-white border border-slate-200/90 shadow-xs p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs font-extrabold uppercase tracking-wider text-emerald-700">
                  {isNe ? "स्वतः तयार भएको शीर्षक" : "Auto-Generated Title Preview"}
                </p>
                <p className="text-base sm:text-lg font-black text-slate-900 mt-0.5">
                  {customTitle.trim() || (isNe ? autoCopy.postTitleNe : autoCopy.postTitle)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCustomCopy((v) => !v)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-extrabold text-slate-700 hover:bg-slate-50 cursor-pointer shrink-0"
              >
                <span>{isNe ? "आफैं लेख्नुहोस्" : "Customize"}</span>
                {showCustomCopy ? (
                  <ChevronUp className="h-4 w-4" />
                ) : (
                  <ChevronDown className="h-4 w-4" />
                )}
              </button>
            </div>

            {showCustomCopy && (
              <div className="space-y-3 pt-2 border-t border-slate-100">
                <input
                  type="text"
                  value={customTitle}
                  onChange={(e) => setCustomTitle(e.target.value)}
                  placeholder={isNe ? autoCopy.postTitleNe : autoCopy.postTitle}
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-300 focus:border-emerald-600 outline-none text-sm font-bold"
                />
                <textarea
                  rows={3}
                  value={customDescription}
                  onChange={(e) => setCustomDescription(e.target.value)}
                  placeholder={isNe ? autoCopy.descriptionNe : autoCopy.description}
                  className="w-full p-3.5 rounded-xl border border-slate-300 focus:border-emerald-600 outline-none text-sm font-medium"
                />
              </div>
            )}
          </section>

          {/* ================= SUBMIT CTA ================= */}
          <button
            type="submit"
            disabled={submitting || uploadingPhotos}
            className="w-full h-14 rounded-2xl bg-emerald-700 hover:bg-emerald-800 active:scale-[0.99] disabled:opacity-60 text-white font-black text-lg shadow-xl flex items-center justify-center gap-2.5 transition-all cursor-pointer"
          >
            {submitting ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                <span>{isNe ? "पेश हुँदैछ..." : "Submitting Free Listing..."}</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="h-6 w-6" />
                <span>
                  {isNe ? "निःशुल्क प्रोपर्टी पोस्ट गर्नुहोस्" : "Publish Free Property Listing"}
                </span>
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
