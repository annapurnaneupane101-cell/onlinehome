"use client";

import React, { useEffect, useState, useCallback, useRef } from "react";
import { toast } from "sonner";
import {
  Wrench,
  Droplets,
  Zap,
  Wind,
  Paintbrush,
  Hammer,
  Sparkles,
  Sun,
  CheckCircle2,
  Clock,
  Star,
  Phone,
  ShieldCheck,
} from "lucide-react";
import type {
  LocationDto,
  PreferredSlot,
  ServiceBookingDto,
  ServiceCategoryDto,
} from "@onlinehome/schemas";
import { useAuth } from "@/contexts/AuthContext";
import { useLocale } from "@/contexts/LocaleContext";

const ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  droplets: Droplets,
  zap: Zap,
  wind: Wind,
  paintbrush: Paintbrush,
  hammer: Hammer,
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
  CONFIRMED: "bg-blue-100 text-blue-800 border-blue-200",
  ASSIGNED: "bg-indigo-100 text-indigo-800 border-indigo-200",
  IN_PROGRESS: "bg-purple-100 text-purple-800 border-purple-200",
  COMPLETED: "bg-emerald-100 text-emerald-800 border-emerald-200",
  CANCELLED: "bg-rose-100 text-rose-800 border-rose-200",
};

const SERVICE_DRAFT_KEY = "oh_draft_service_booking";

export default function HomeMaintenancePage() {
  const { user, profile, requireAuth } = useAuth();
  const { locale, dict } = useLocale();
  const resumedDraftRef = useRef(false);

  const [categories, setCategories] = useState<ServiceCategoryDto[]>([]);
  const [locations, setLocations] = useState<LocationDto[]>([]);
  const [myBookings, setMyBookings] = useState<ServiceBookingDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(null);
  const [locationId, setLocationId] = useState<string>("");
  const [addressEn, setAddressEn] = useState("");
  const [landmark, setLandmark] = useState("");
  const [contactName, setContactName] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [issueTitleEn, setIssueTitleEn] = useState("");
  const [issueDescriptionEn, setIssueDescriptionEn] = useState("");
  const [preferredDate, setPreferredDate] = useState(() => {
    const tomorrow = new Date(Date.now() + 86400000);
    return tomorrow.toISOString().slice(0, 10);
  });
  const [preferredSlot, setPreferredSlot] = useState<PreferredSlot>("MORNING_8_11");

  // Review state
  const [reviewBookingId, setReviewBookingId] = useState<string | null>(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");

  useEffect(() => {
    if (profile?.full_name && !contactName) setContactName(profile.full_name);
  }, [profile?.full_name, contactName]);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [catRes, locRes] = await Promise.all([
        fetch(`/api/v1/maintenance/categories?lang=${locale}`),
        fetch(`/api/v1/locations?lang=${locale}`),
      ]);
      const catJson = await catRes.json();
      const locJson = await locRes.json();
      if (catJson.ok && Array.isArray(catJson.data)) {
        setCategories(catJson.data);
        if (!selectedCategoryId && catJson.data[0]) {
          setSelectedCategoryId(catJson.data[0].id);
        }
      }
      if (locJson.ok && Array.isArray(locJson.data)) {
        setLocations(locJson.data);
      }

      if (user) {
        const bRes = await fetch(`/api/v1/maintenance/bookings/mine?lang=${locale}`, {
          credentials: "include",
        });
        const bJson = await bRes.json();
        if (bJson.ok && Array.isArray(bJson.data)) {
          setMyBookings(bJson.data);
        }
      }
    } catch {
      toast.error(dict.errors.INTERNAL_ERROR);
    } finally {
      setLoading(false);
    }
  }, [dict.errors.INTERNAL_ERROR, locale, selectedCategoryId, user]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const submitBookingPayload = useCallback(
    async (payload: {
      categoryId: number;
      locationId: number | null;
      addressEn: string;
      landmark: string;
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
        toast.success(`Request ${booking.bookingCode} saved! Our Kalanki team will call you shortly.`);
        setIssueTitleEn("");
        setIssueDescriptionEn("");
        await loadData();
      } catch {
        toast.error(dict.errors.INTERNAL_ERROR);
      } finally {
        setSubmitting(false);
      }
    },
    [dict.errors.INTERNAL_ERROR, dict.errors.VALIDATION_ERROR, loadData, locale],
  );

  // Auto-submit saved maintenance draft after Google/Facebook OAuth redirect
  useEffect(() => {
    if (!user || resumedDraftRef.current) return;
    try {
      const raw = sessionStorage.getItem(SERVICE_DRAFT_KEY);
      if (!raw) return;
      const draft = JSON.parse(raw);
      if (draft?.categoryId && draft?.addressEn && draft?.issueTitleEn) {
        resumedDraftRef.current = true;
        void submitBookingPayload(draft);
      }
    } catch {}
  }, [user, submitBookingPayload]);

  const handleCreateBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCategoryId) {
      toast.error("Please select a service category.");
      return;
    }

    const payload = {
      categoryId: selectedCategoryId,
      locationId: locationId ? Number(locationId) : null,
      addressEn,
      landmark,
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
      toast.success("Thank you for rating our technician!");
      setReviewBookingId(null);
      setReviewComment("");
      await loadData();
    } catch {
      toast.error("Review failed.");
    }
  };

  return (
    <main className="min-h-screen bg-slate-50 pt-10 pb-20 px-4 sm:px-6">
      <div className="max-w-6xl mx-auto space-y-10">
        {/* Hero */}
        <section className="rounded-3xl bg-gradient-to-br from-emerald-950 via-slate-900 to-cyan-950 p-6 sm:p-10 text-white shadow-xl">
          <div className="max-w-2xl space-y-3">
            <span className="inline-flex items-center gap-2 rounded-full bg-cyan-400/20 px-3 py-1 text-xs font-bold text-cyan-200">
              <ShieldCheck className="w-4 h-4" />
              Verified Technicians · Fast Home Service
            </span>
            <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight">
              {dict.maintenance.title}
            </h1>
            <p className="text-sm sm:text-base text-slate-200">
              {dict.maintenance.subtitle}
            </p>
          </div>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Booking Wizard */}
          <section className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-6">
            <div>
              <h2 className="text-lg font-bold text-slate-900 mb-3">
                {dict.maintenance.selectCategory}
              </h2>
              {loading ? (
                <p className="text-sm text-slate-500">{dict.common.loading}</p>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {categories.map((cat) => {
                    const Icon = ICONS[cat.iconName] || Wrench;
                    const active = selectedCategoryId === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setSelectedCategoryId(cat.id)}
                        className={`flex flex-col items-start gap-2 rounded-xl border p-3 text-left transition-all cursor-pointer ${
                          active
                            ? "border-emerald-600 bg-emerald-50 ring-2 ring-emerald-500/30"
                            : "border-slate-200 hover:border-emerald-400 bg-white"
                        }`}
                      >
                        <div
                          className={`p-2 rounded-lg ${
                            active ? "bg-emerald-600 text-white" : "bg-slate-100 text-slate-700"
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
                  <h3 className="text-base font-bold text-slate-900">
                    {dict.maintenance.bookingDetails}
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Service Area
                      </label>
                      <select
                        value={locationId}
                        onChange={(e) => setLocationId(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      >
                        <option value="">Select Area (Optional)</option>
                        {locations.map((loc) => (
                          <option key={loc.id} value={loc.id}>
                            {loc.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Street / Tole Address *
                      </label>
                      <input
                        required
                        value={addressEn}
                        onChange={(e) => setAddressEn(e.target.value)}
                        placeholder="e.g., Street name, Tole, City"
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <input
                      value={landmark}
                      onChange={(e) => setLandmark(e.target.value)}
                      placeholder="Nearby landmark (optional)"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                    <input
                      required
                      value={contactName}
                      onChange={(e) => setContactName(e.target.value)}
                      placeholder="Contact Name *"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                    <input
                      required
                      value={contactPhone}
                      onChange={(e) => setContactPhone(e.target.value)}
                      placeholder="Phone / WhatsApp (98...) *"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>

                  <input
                    required
                    value={issueTitleEn}
                    onChange={(e) => setIssueTitleEn(e.target.value)}
                    placeholder="Short issue summary (e.g., Bathroom pipe leaking)"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                  <textarea
                    required
                    rows={3}
                    value={issueDescriptionEn}
                    onChange={(e) => setIssueDescriptionEn(e.target.value)}
                    placeholder="Describe the repair problem in detail..."
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>

                <div className="space-y-3">
                  <h3 className="text-base font-bold text-slate-900">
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

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold py-3 text-sm shadow-sm transition-colors cursor-pointer disabled:opacity-50"
                >
                  {submitting ? dict.common.loading : dict.maintenance.submitBooking}
                </button>
              </form>
          </section>

          {/* Live Customer Booking Tracker */}
          <section className="lg:col-span-5 space-y-4">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Clock className="w-5 h-5 text-emerald-700" />
              {dict.maintenance.myBookings}
            </h2>

            {myBookings.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-6 text-sm text-slate-500">
                {dict.maintenance.noBookings}
              </div>
            ) : (
              <div className="space-y-4">
                {myBookings.map((booking) => (
                  <div
                    key={booking.id}
                    className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-xs font-mono font-bold text-slate-500">
                          {booking.bookingCode}
                        </span>
                        <h3 className="text-base font-bold text-slate-900">
                          {booking.categoryName}
                        </h3>
                        <p className="text-xs text-slate-600">{booking.issueTitle}</p>
                      </div>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                          STATUS_BADGE[booking.status] || "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {dict.maintenance.status[booking.status]}
                      </span>
                    </div>

                    <div className="text-xs text-slate-600 space-y-1">
                      <p>
                        <strong>Address:</strong> {booking.address}
                      </p>
                      <p>
                        <strong>Schedule:</strong> {booking.preferredDate} ·{" "}
                        {dict.maintenance.slots[booking.preferredSlot]}
                      </p>
                    </div>

                    {booking.assignedProvider && (
                      <div className="rounded-xl bg-indigo-50 border border-indigo-100 p-3 flex items-center justify-between">
                        <div className="text-xs">
                          <p className="font-bold text-indigo-950">
                            {dict.maintenance.assignedTechnician}: {booking.assignedProvider.fullName}
                          </p>
                          <p className="text-indigo-700">
                            ★ {booking.assignedProvider.avgRating.toFixed(1)} ·{" "}
                            {booking.assignedProvider.experienceYears} yrs exp
                          </p>
                        </div>
                        <a
                          href={`tel:${booking.assignedProvider.phone}`}
                          className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 text-white px-3 py-1.5 text-xs font-bold"
                        >
                          <Phone className="w-3.5 h-3.5" />
                          {booking.assignedProvider.phone}
                        </a>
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
                ))}
              </div>
            )}
          </section>
        </div>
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
              placeholder="Share feedback on the technician's punctuality and repair quality..."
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
                className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-bold text-white cursor-pointer"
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
