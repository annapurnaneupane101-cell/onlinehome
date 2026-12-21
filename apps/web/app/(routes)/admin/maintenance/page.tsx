"use client";

import React, { useEffect, useState, useCallback } from "react";
import { toast } from "sonner";
import {
  AlertTriangle,
  CheckCircle2,
  MapPin,
  Phone,
  Radio,
  RefreshCw,
  ShieldCheck,
  UserCheck,
  UserX,
  Wrench,
} from "lucide-react";
import type {
  AdminLiveBoardDto,
  BookingStatus,
  ProviderApprovalStatus,
  ServiceBookingDto,
  ServiceCategoryDto,
  ServiceProviderDto,
} from "@onlinehome/schemas";
import { AdminMaintenanceLiveMap } from "@/components/admin/AdminMaintenanceLiveMap";

const STATUSES: BookingStatus[] = [
  "SEARCHING",
  "OFFERS_RECEIVED",
  "REQUESTED",
  "CONFIRMED",
  "ASSIGNED",
  "EN_ROUTE",
  "ARRIVED",
  "IN_PROGRESS",
  "COMPLETED",
  "CANCELLED",
];

function buildWaLink(phone: string | null | undefined, text: string): string | null {
  if (!phone) return null;
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 7) return null;
  const normalized = digits.startsWith("977") ? digits : `977${digits}`;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(text)}`;
}

export default function AdminMaintenanceDispatchPage() {
  const [board, setBoard] = useState<AdminLiveBoardDto | null>(null);
  const [categories, setCategories] = useState<ServiceCategoryDto[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [selectedBookingId, setSelectedBookingId] = useState<string | null>(null);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [newTechName, setNewTechName] = useState("");
  const [newTechPhone, setNewTechPhone] = useState("");
  const [newTechCity, setNewTechCity] = useState("Kathmandu");
  const [newTechArea, setNewTechArea] = useState("Kalanki");
  const [newTechExp, setNewTechExp] = useState("3");
  const [newTechCategoryIds, setNewTechCategoryIds] = useState<number[]>([]);

  const loadAll = useCallback(
    async (silent = false) => {
      if (silent) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      try {
        const [boardRes, catRes] = await Promise.all([
          fetch("/api/v1/admin/maintenance/live-board", { credentials: "include" }),
          fetch("/api/v1/maintenance/categories"),
        ]);
        const [boardJson, catJson] = await Promise.all([boardRes.json(), catRes.json()]);
        if (boardJson.ok && boardJson.data) {
          setBoard(boardJson.data as AdminLiveBoardDto);
        }
        if (catJson.ok && Array.isArray(catJson.data)) {
          setCategories(catJson.data as ServiceCategoryDto[]);
        }
      } catch {
        if (!silent) toast.error("Failed to load Mistri Sewa Live Dispatch Desk.");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [],
  );

  useEffect(() => {
    void loadAll(false);
  }, [loadAll]);

  useEffect(() => {
    if (!autoRefresh) return;
    const timer = setInterval(() => {
      void loadAll(true);
    }, 15_000);
    return () => clearInterval(timer);
  }, [autoRefresh, loadAll]);

  const bookings: ServiceBookingDto[] = (board?.bookings || []).filter((b) =>
    statusFilter ? b.status === statusFilter : true,
  );
  const providers: ServiceProviderDto[] = board?.providers || [];
  const pendingProviders: ServiceProviderDto[] = board?.pendingProviders || [];
  const approvedProviders = providers.filter((p) => p.approvalStatus === "APPROVED");

  const categoryNameById = new Map(categories.map((c) => [c.id, c.nameEn || c.name]));

  const handleAssign = async (bookingId: string, providerId: string) => {
    if (!providerId) return;
    const res = await fetch(`/api/v1/admin/maintenance/bookings/${bookingId}/assign`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ providerId }),
    });
    const json = await res.json();
    if (!res.ok || !json.ok) {
      toast.error(json.error?.message || "Assignment failed");
      return;
    }
    toast.success("Mistri assigned & homeowner notified!");
    await loadAll(true);
  };

  const handleStatusChange = async (bookingId: string, status: BookingStatus) => {
    const res = await fetch(`/api/v1/admin/maintenance/bookings/${bookingId}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ status }),
    });
    const json = await res.json();
    if (!res.ok || !json.ok) {
      toast.error(json.error?.message || "Status update failed");
      return;
    }
    toast.success(`Updated status to ${status}`);
    await loadAll(true);
  };

  const handleApproval = async (
    providerId: string,
    approvalStatus: ProviderApprovalStatus,
  ) => {
    const res = await fetch(`/api/v1/admin/maintenance/providers/${providerId}/approval`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({
        approvalStatus,
        isVerified: approvalStatus === "APPROVED",
        isActive: approvalStatus !== "SUSPENDED",
      }),
    });
    const json = await res.json();
    if (!res.ok || !json.ok) {
      toast.error(json.error?.message || "Could not update Mistri approval");
      return;
    }
    toast.success(
      approvalStatus === "APPROVED"
        ? "Mistri approved! They can now Go Online and accept nearby jobs."
        : `Mistri status updated to ${approvalStatus}`,
    );
    await loadAll(true);
  };

  const handleAddProvider = async (e: React.FormEvent) => {
    e.preventDefault();
    const selectedCats =
      newTechCategoryIds.length > 0
        ? newTechCategoryIds
        : categories.map((c) => c.id);
    if (selectedCats.length === 0) {
      toast.error("No service categories loaded yet.");
      return;
    }
    const res = await fetch("/api/v1/admin/maintenance/providers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({
        fullName: newTechName,
        phone: newTechPhone,
        city: newTechCity || "Kathmandu",
        serviceArea: newTechArea || "Kalanki",
        latitude: 27.6933,
        longitude: 85.2816,
        experienceYears: Number(newTechExp) || 1,
        categoryIds: selectedCats,
      }),
    });
    const json = await res.json();
    if (!res.ok || !json.ok) {
      toast.error(json.error?.message || "Could not add Mistri");
      return;
    }
    toast.success("Vetted Mistri added & approved!");
    setNewTechName("");
    setNewTechPhone("");
    setNewTechCategoryIds([]);
    await loadAll(true);
  };

  const toggleNewTechCategory = (id: number) => {
    setNewTechCategoryIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-orange-100 text-orange-800 px-3 py-1 text-xs font-extrabold mb-1.5">
            <Radio className="w-3.5 h-3.5 animate-pulse" />
            Mistri Sewa · Kalanki Live Dispatch Control
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Mistri Sewa Live Dispatch & Approvals Desk
          </h1>
          <p className="text-sm text-slate-600">
            Track online Mistris & homeowner repair requests live across Nepal on 100% Free OpenStreetMap, approve new Mistris in 1 click, and catch 3-minute fallback alerts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setAutoRefresh((v) => !v)}
            className={`rounded-lg border px-3 py-2 text-xs font-bold cursor-pointer transition-colors ${
              autoRefresh
                ? "bg-emerald-50 border-emerald-300 text-emerald-800"
                : "bg-white border-slate-300 text-slate-600"
            }`}
          >
            {autoRefresh ? "● Auto-Refresh 15s ON" : "Auto-Refresh OFF"}
          </button>
          <button
            type="button"
            onClick={() => void loadAll(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 text-white px-3.5 py-2 text-xs font-bold cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
          <div className="text-xs font-bold text-slate-500 uppercase">Online Mistris Now</div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-3xl font-black text-emerald-700">
              {board?.onlineProvidersCount ?? 0}
            </span>
            <span className="text-xs font-semibold text-slate-500">
              / {approvedProviders.length} approved
            </span>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
          <div className="text-xs font-bold text-slate-500 uppercase">Open Live Requests</div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-3xl font-black text-orange-600">
              {board?.openBookingsCount ?? 0}
            </span>
            <span className="text-xs font-semibold text-slate-500">active jobs</span>
          </div>
        </div>

        <div
          className={`rounded-2xl border p-4 shadow-sm ${
            (board?.fallbackAlertCount ?? 0) > 0
              ? "bg-red-50 border-red-300"
              : "bg-white border-slate-200"
          }`}
        >
          <div className="text-xs font-bold text-red-700 uppercase flex items-center gap-1">
            <AlertTriangle className="w-3.5 h-3.5" />
            3-Min Kalanki Fallback
          </div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-3xl font-black text-red-700">
              {board?.fallbackAlertCount ?? 0}
            </span>
            <span className="text-xs font-semibold text-red-600">need manual dispatch</span>
          </div>
        </div>

        <div
          className={`rounded-2xl border p-4 shadow-sm ${
            pendingProviders.length > 0
              ? "bg-amber-50 border-amber-300"
              : "bg-white border-slate-200"
          }`}
        >
          <div className="text-xs font-bold text-amber-800 uppercase flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5" />
            Pending Mistri Approvals
          </div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-3xl font-black text-amber-700">
              {pendingProviders.length}
            </span>
            <span className="text-xs font-semibold text-amber-700">awaiting 1-click OK</span>
          </div>
        </div>
      </div>

      {/* Live 100% Free OpenStreetMap Radar */}
      <section className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
        <AdminMaintenanceLiveMap
          bookings={board?.bookings || []}
          providers={providers}
          selectedBookingId={selectedBookingId}
          onSelectBooking={(id) => setSelectedBookingId(id)}
        />
      </section>

      {/* Pending Mistri Approvals Queue */}
      {pendingProviders.length > 0 && (
        <section className="bg-amber-50 rounded-2xl border border-amber-300 p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-extrabold text-amber-950 flex items-center gap-2">
                <UserCheck className="w-5 h-5 text-amber-700" />
                Pending Mistri Signups ({pendingProviders.length})
              </h2>
              <p className="text-xs text-amber-800">
                Call or WhatsApp to verify quickly, then tap Approve so they can flip &ldquo;Go Online&rdquo; in the Mistri Sewa app.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {pendingProviders.map((p) => {
              const waHref = buildWaLink(
                p.phone,
                `Namaste ${p.fullName}, this is Kalanki Office (Mistri Sewa). Confirming your Mistri registration.`,
              );
              return (
                <div
                  key={p.id}
                  className="bg-white rounded-xl border border-amber-200 p-4 flex flex-col justify-between gap-3 shadow-sm"
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <div className="font-extrabold text-slate-900 text-sm">{p.fullName}</div>
                      <span className="text-[11px] font-bold bg-amber-100 text-amber-900 px-2 py-0.5 rounded-full">
                        PENDING
                      </span>
                    </div>
                    <div className="text-xs text-slate-600 flex flex-wrap items-center gap-2">
                      <span className="font-mono font-bold text-slate-900">{p.phone || "No phone"}</span>
                      <span>·</span>
                      <span>{p.experienceYears} yrs exp</span>
                      <span>·</span>
                      <span>
                        {[p.serviceArea, p.city].filter(Boolean).join(", ") || "Nepal"} ({p.serviceRadiusKm} km)
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1 pt-1">
                      {p.categoryIds.map((cid) => (
                        <span
                          key={cid}
                          className="text-[11px] font-semibold bg-slate-100 text-slate-700 px-2 py-0.5 rounded-md"
                        >
                          {categoryNameById.get(cid) || `Trade #${cid}`}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => void handleApproval(p.id, "APPROVED")}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white px-3 py-1.5 text-xs font-bold cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Approve Mistri
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleApproval(p.id, "SUSPENDED")}
                      className="inline-flex items-center gap-1 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-800 px-3 py-1.5 text-xs font-bold cursor-pointer"
                    >
                      <UserX className="w-3.5 h-3.5" />
                      Reject
                    </button>
                    {p.phone && (
                      <a
                        href={`tel:${p.phone}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-bold text-slate-700"
                      >
                        <Phone className="w-3.5 h-3.5" />
                        Call
                      </a>
                    )}
                    {waHref && (
                      <a
                        href={waHref}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg bg-green-600 text-white px-2.5 py-1.5 text-xs font-bold"
                      >
                        WhatsApp
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Bookings Dispatch Table */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-extrabold text-slate-900">
              Live & Recent Repair Bookings ({bookings.length})
            </h2>
            <p className="text-xs text-slate-500">
              Assign any approved Mistri manually if a homeowner hits the 3-minute fallback or calls Kalanki Office directly.
            </p>
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-bold bg-white"
          >
            <option value="">All Statuses</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        <div className="overflow-x-auto">
          {loading ? (
            <div className="p-6 text-sm text-slate-500">Loading live bookings...</div>
          ) : bookings.length === 0 ? (
            <div className="p-6 text-sm text-slate-500">No bookings match this filter.</div>
          ) : (
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 border-b text-[11px] uppercase text-slate-600 font-bold">
                <tr>
                  <th className="p-3">Booking & Urgency</th>
                  <th className="p-3">Homeowner & Exact Pin</th>
                  <th className="p-3">Offers & Schedule</th>
                  <th className="p-3">Assign Mistri</th>
                  <th className="p-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {bookings.map((b) => {
                  const isHighlighted = selectedBookingId === b.id;
                  const exactLat = b.latitude ?? b.publicLatitude;
                  const exactLng = b.longitude ?? b.publicLongitude;
                  const gmapsUrl =
                    typeof exactLat === "number" && typeof exactLng === "number"
                      ? `https://www.google.com/maps/dir/?api=1&destination=${exactLat},${exactLng}&travelmode=driving`
                      : null;

                  return (
                    <tr
                      key={b.id}
                      onClick={() => setSelectedBookingId(b.id)}
                      className={`align-top transition-colors ${
                        isHighlighted
                          ? "bg-orange-50/70"
                          : b.kalankiFallbackAlertedAt
                            ? "bg-red-50/50"
                            : "hover:bg-slate-50"
                      }`}
                    >
                      <td className="p-3 space-y-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-mono text-xs font-extrabold text-slate-600">
                            {b.bookingCode}
                          </span>
                          <span
                            className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                              b.urgency === "EMERGENCY"
                                ? "bg-red-600 text-white"
                                : b.urgency === "NOW"
                                  ? "bg-orange-100 text-orange-800"
                                  : "bg-slate-100 text-slate-700"
                            }`}
                          >
                            {b.urgency === "EMERGENCY" ? "🚨 EMERGENCY" : b.urgency}
                          </span>
                        </div>
                        <div className="font-bold text-slate-900">{b.categoryName}</div>
                        <div className="text-xs text-slate-600 max-w-xs">{b.issueTitle}</div>
                        {b.kalankiFallbackAlertedAt && (
                          <div className="inline-flex items-center gap-1 text-[11px] font-bold bg-red-100 text-red-800 px-2 py-0.5 rounded-md">
                            <AlertTriangle className="w-3 h-3" />
                            3-Min Fallback Triggered
                          </div>
                        )}
                      </td>

                      <td className="p-3 text-xs space-y-1">
                        <div className="font-bold text-slate-900">{b.contactName}</div>
                        <a
                          href={`tel:${b.contactPhone}`}
                          className="text-emerald-700 font-mono font-bold hover:underline block"
                        >
                          {b.contactPhone}
                        </a>
                        <div className="text-slate-600 max-w-xs">{b.address}</div>
                        {b.landmark && (
                          <div className="text-slate-400">Landmark: {b.landmark}</div>
                        )}
                        {gmapsUrl && (
                          <a
                            href={gmapsUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-[11px] font-bold text-orange-700 hover:underline pt-0.5"
                          >
                            <MapPin className="w-3 h-3" />
                            Exact Pin on Google Maps ↗
                          </a>
                        )}
                      </td>

                      <td className="p-3 text-xs space-y-1">
                        <div className="font-semibold text-slate-700">
                          {b.preferredDate} · {b.preferredSlot}
                        </div>
                        <div className="text-slate-600">
                          Offers received:{" "}
                          <span className="font-extrabold text-slate-900">
                            {b.offers?.length || 0}
                          </span>
                        </div>
                        {b.providerEtaMinutes != null && (
                          <div className="text-blue-700 font-bold">
                            Live ETA: ~{b.providerEtaMinutes} min
                          </div>
                        )}
                        {b.finalQuoteNpr != null && (
                          <div className="text-emerald-700 font-bold">
                            Recorded Job Value: NPR {b.finalQuoteNpr}
                          </div>
                        )}
                      </td>

                      <td className="p-3">
                        <select
                          value={b.assignedProvider?.id || ""}
                          onChange={(e) => void handleAssign(b.id, e.target.value)}
                          className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white max-w-[210px]"
                        >
                          <option value="">-- Assign Approved Mistri --</option>
                          {approvedProviders
                            .slice()
                            .sort((a, z) => Number(z.isOnline) - Number(a.isOnline))
                            .map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.isOnline ? "🟢 " : "⚪ "}
                                {p.fullName} ({p.phone || "no phone"})
                              </option>
                            ))}
                        </select>
                      </td>

                      <td className="p-3">
                        <select
                          value={b.status}
                          onChange={(e) =>
                            void handleStatusChange(b.id, e.target.value as BookingStatus)
                          }
                          className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-bold bg-white"
                        >
                          {STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </section>

      {/* Registered Mistris Directory & Quick Add */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleAddProvider}
          className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 space-y-3 shadow-sm"
        >
          <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
            <Wrench className="w-4 h-4 text-orange-600" />
            Quick Add Vetted Mistri (Auto-Approved)
          </h2>
          <div className="space-y-2.5">
            <input
              required
              value={newTechName}
              onChange={(e) => setNewTechName(e.target.value)}
              placeholder="Mistri Full Name (e.g., Ramesh Thapa)"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                required
                value={newTechPhone}
                onChange={(e) => setNewTechPhone(e.target.value)}
                placeholder="Phone (98XXXXXXXX)"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                type="number"
                min="0"
                value={newTechExp}
                onChange={(e) => setNewTechExp(e.target.value)}
                placeholder="Exp (Yrs)"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                value={newTechCity}
                onChange={(e) => setNewTechCity(e.target.value)}
                placeholder="City (Kathmandu)"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                value={newTechArea}
                onChange={(e) => setNewTechArea(e.target.value)}
                placeholder="Area (Kalanki)"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <div className="text-xs font-bold text-slate-600 mb-1.5">
                Trades (leave empty to enable all trades):
              </div>
              <div className="flex flex-wrap gap-1.5">
                {categories.map((cat) => {
                  const selected = newTechCategoryIds.includes(cat.id);
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => toggleNewTechCategory(cat.id)}
                      className={`text-[11px] font-bold px-2.5 py-1 rounded-full border cursor-pointer transition-colors ${
                        selected
                          ? "bg-orange-600 border-orange-600 text-white"
                          : "bg-slate-50 border-slate-200 text-slate-700 hover:border-orange-300"
                      }`}
                    >
                      {cat.nameEn || cat.name}
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="submit"
              className="w-full rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white px-4 py-2.5 text-sm font-extrabold cursor-pointer"
            >
              Add & Approve Mistri
            </button>
          </div>
        </form>

        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 space-y-3 shadow-sm">
          <h2 className="text-base font-extrabold text-slate-900">
            All Registered Mistris ({providers.length})
          </h2>
          <div className="divide-y divide-slate-100 max-h-[340px] overflow-y-auto pr-1">
            {providers.map((p) => (
              <div
                key={p.id}
                className="py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <div>
                  <div className="font-bold text-slate-900 flex items-center gap-1.5">
                    <span>{p.isOnline ? "🟢" : "⚪"}</span>
                    <span>{p.fullName}</span>
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-full font-extrabold ${
                        p.approvalStatus === "APPROVED"
                          ? "bg-emerald-100 text-emerald-800"
                          : p.approvalStatus === "PENDING"
                            ? "bg-amber-100 text-amber-800"
                            : "bg-rose-100 text-rose-800"
                      }`}
                    >
                      {p.approvalStatus}
                    </span>
                  </div>
                  <div className="text-slate-500">
                    {p.phone || "No phone"} · {[p.serviceArea, p.city].filter(Boolean).join(", ") || "Nepal"} · ★ {p.avgRating.toFixed(1)} · {p.completedJobsCount} jobs
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  {p.approvalStatus !== "APPROVED" ? (
                    <button
                      type="button"
                      onClick={() => void handleApproval(p.id, "APPROVED")}
                      className="rounded-lg bg-emerald-700 text-white px-2.5 py-1 font-bold cursor-pointer"
                    >
                      Approve
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => void handleApproval(p.id, "SUSPENDED")}
                      className="rounded-lg border border-rose-200 bg-rose-50 text-rose-700 px-2.5 py-1 font-bold cursor-pointer"
                    >
                      Suspend
                    </button>
                  )}
                </div>
              </div>
            ))}
            {providers.length === 0 && (
              <p className="text-slate-500 py-4">No Mistris registered yet.</p>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
