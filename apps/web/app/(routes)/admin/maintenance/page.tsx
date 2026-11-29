"use client";

import React, { useEffect, useState, useCallback } from "react";
import { toast } from "sonner";
import type {
  BookingStatus,
  ServiceBookingDto,
  ServiceCategoryDto,
  ServiceProviderDto,
} from "@onlinehome/schemas";

const STATUSES: BookingStatus[] = [
  "REQUESTED",
  "CONFIRMED",
  "ASSIGNED",
  "IN_PROGRESS",
  "COMPLETED",
  "CANCELLED",
];

export default function AdminMaintenanceDispatchPage() {
  const [bookings, setBookings] = useState<ServiceBookingDto[]>([]);
  const [providers, setProviders] = useState<ServiceProviderDto[]>([]);
  const [categories, setCategories] = useState<ServiceCategoryDto[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [loading, setLoading] = useState(true);

  const [newTechName, setNewTechName] = useState("");
  const [newTechPhone, setNewTechPhone] = useState("");
  const [newTechExp, setNewTechExp] = useState("3");

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [bRes, pRes, cRes] = await Promise.all([
        fetch(`/api/v1/admin/maintenance/bookings${statusFilter ? `?status=${statusFilter}` : ""}`, {
          credentials: "include",
        }),
        fetch("/api/v1/admin/maintenance/providers", { credentials: "include" }),
        fetch("/api/v1/maintenance/categories"),
      ]);
      const [bJson, pJson, cJson] = await Promise.all([bRes.json(), pRes.json(), cRes.json()]);
      if (bJson.ok) setBookings(bJson.data);
      if (pJson.ok) setProviders(pJson.data);
      if (cJson.ok) setCategories(cJson.data);
    } catch {
      toast.error("Failed to load maintenance dispatch desk.");
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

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
    toast.success("Technician assigned & customer notified!");
    await loadAll();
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
    await loadAll();
  };

  const handleAddProvider = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/v1/admin/maintenance/providers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({
        fullName: newTechName,
        phone: newTechPhone,
        experienceYears: Number(newTechExp) || 1,
        categoryIds: categories.map((c) => c.id),
      }),
    });
    const json = await res.json();
    if (!res.ok || !json.ok) {
      toast.error(json.error?.message || "Could not add technician");
      return;
    }
    toast.success("Vetted technician added!");
    setNewTechName("");
    setNewTechPhone("");
    await loadAll();
  };

  return (
    <div className="p-6 max-w-6xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Home Maintenance Dispatch Desk</h1>
          <p className="text-sm text-slate-600">
            Assign vetted Kalanki technicians and track Kathmandu home repair bookings.
          </p>
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
        >
          <option value="">All Statuses</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      {/* Quick Add Vetted Technician */}
      <form
        onSubmit={handleAddProvider}
        className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap gap-3 items-end"
      >
        <div className="flex-1 min-w-[180px]">
          <label className="block text-xs font-semibold text-slate-600 mb-1">
            Add Vetted Technician Name
          </label>
          <input
            required
            value={newTechName}
            onChange={(e) => setNewTechName(e.target.value)}
            placeholder="e.g., Ramesh Thapa (Plumber)"
            className="w-full rounded-lg border px-3 py-2 text-sm"
          />
        </div>
        <div className="w-44">
          <label className="block text-xs font-semibold text-slate-600 mb-1">Phone</label>
          <input
            required
            value={newTechPhone}
            onChange={(e) => setNewTechPhone(e.target.value)}
            placeholder="98XXXXXXXX"
            className="w-full rounded-lg border px-3 py-2 text-sm"
          />
        </div>
        <div className="w-28">
          <label className="block text-xs font-semibold text-slate-600 mb-1">Exp (Yrs)</label>
          <input
            type="number"
            min="0"
            value={newTechExp}
            onChange={(e) => setNewTechExp(e.target.value)}
            className="w-full rounded-lg border px-3 py-2 text-sm"
          />
        </div>
        <button
          type="submit"
          className="rounded-lg bg-emerald-700 text-white px-4 py-2 text-sm font-bold cursor-pointer"
        >
          Add Technician
        </button>
      </form>

      {/* Bookings Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
        {loading ? (
          <div className="p-6 text-sm text-slate-500">Loading bookings...</div>
        ) : bookings.length === 0 ? (
          <div className="p-6 text-sm text-slate-500">No maintenance bookings found.</div>
        ) : (
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b text-xs uppercase text-slate-600">
              <tr>
                <th className="p-3">Booking</th>
                <th className="p-3">Customer & Address</th>
                <th className="p-3">Schedule & Fee</th>
                <th className="p-3">Assign Technician</th>
                <th className="p-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {bookings.map((b) => (
                <tr key={b.id} className="align-top">
                  <td className="p-3">
                    <div className="font-mono text-xs font-bold text-slate-500">{b.bookingCode}</div>
                    <div className="font-bold text-slate-900">{b.categoryName}</div>
                    <div className="text-xs text-slate-600">{b.issueTitle}</div>
                  </td>
                  <td className="p-3 text-xs space-y-0.5">
                    <div className="font-semibold text-slate-900">{b.contactName}</div>
                    <div className="text-emerald-700 font-mono">{b.contactPhone}</div>
                    <div className="text-slate-600">{b.address}</div>
                  </td>
                  <td className="p-3 text-xs space-y-0.5">
                    <div>{b.preferredDate}</div>
                    <div className="text-slate-500">{b.preferredSlot}</div>
                    <div className="font-semibold">
                      NPR {b.inspectionFeeNpr} ({b.inspectionFeePaid ? "PAID" : b.paymentPreference})
                    </div>
                  </td>
                  <td className="p-3">
                    <select
                      value={b.assignedProvider?.id || ""}
                      onChange={(e) => handleAssign(b.id, e.target.value)}
                      className="rounded-lg border px-2 py-1.5 text-xs bg-white"
                    >
                      <option value="">-- Select Tech --</option>
                      {providers.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.fullName} ({p.phone})
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="p-3">
                    <select
                      value={b.status}
                      onChange={(e) => handleStatusChange(b.id, e.target.value as BookingStatus)}
                      className="rounded-lg border px-2 py-1.5 text-xs font-semibold bg-white"
                    >
                      {STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
