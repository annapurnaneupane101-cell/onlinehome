"use client";

import React, { useEffect, useState, useCallback } from "react";
import { toast } from "sonner";
import type { PaymentDto } from "@onlinehome/schemas";

export default function AdminPaymentsLedgerPage() {
  const [payments, setPayments] = useState<PaymentDto[]>([]);
  const [vertical, setVertical] = useState("");
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);

  const loadPayments = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (vertical) qs.set("vertical", vertical);
      if (status) qs.set("status", status);
      const res = await fetch(`/api/v1/admin/payments?${qs.toString()}`, {
        credentials: "include",
      });
      const json = await res.json();
      if (json.ok) setPayments(json.data);
    } catch {
      toast.error("Failed to load payments ledger.");
    } finally {
      setLoading(false);
    }
  }, [status, vertical]);

  useEffect(() => {
    void loadPayments();
  }, [loadPayments]);

  const decide = async (id: string, action: "approve" | "reject") => {
    const res = await fetch(`/api/v1/admin/payments/${id}/${action}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ adminNote: `${action.toUpperCase()} via Admin Ledger` }),
    });
    const json = await res.json();
    if (!res.ok || !json.ok) {
      toast.error(json.error?.message || "Action failed");
      return;
    }
    toast.success(`Payment ${action}d successfully!`);
    await loadPayments();
  };

  return (
    <div className="p-6 max-w-6xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Unified Payments Ledger</h1>
          <p className="text-sm text-slate-600">
            Verify eSewa, Khalti, Manual QR, and Cash fees across Real Estate, Job Sewa, and Home Maintenance.
          </p>
        </div>
        <div className="flex gap-2">
          <select
            value={vertical}
            onChange={(e) => setVertical(e.target.value)}
            className="rounded-lg border px-3 py-2 text-sm bg-white"
          >
            <option value="">All Verticals</option>
            <option value="REAL_ESTATE">Real Estate</option>
            <option value="JOBSEWA">Job Sewa</option>
            <option value="MAINTENANCE">Home Maintenance</option>
          </select>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="rounded-lg border px-3 py-2 text-sm bg-white"
          >
            <option value="">All Statuses</option>
            <option value="PENDING_VERIFICATION">Pending Verification</option>
            <option value="COMPLETED">Completed</option>
            <option value="INITIATED">Initiated</option>
            <option value="FAILED">Failed</option>
          </select>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
        {loading ? (
          <div className="p-6 text-sm text-slate-500">Loading payments...</div>
        ) : payments.length === 0 ? (
          <div className="p-6 text-sm text-slate-500">No payment records found.</div>
        ) : (
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b text-xs uppercase text-slate-600">
              <tr>
                <th className="p-3">Vertical / Purpose</th>
                <th className="p-3">Provider & Ref</th>
                <th className="p-3">Amount</th>
                <th className="p-3">Status</th>
                <th className="p-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {payments.map((p) => (
                <tr key={p.id}>
                  <td className="p-3">
                    <div className="font-bold text-slate-900">{p.vertical}</div>
                    <div className="text-xs text-slate-600">{p.purpose}</div>
                    <div className="text-[11px] font-mono text-slate-400">
                      {p.referenceType}: {p.referenceId}
                    </div>
                  </td>
                  <td className="p-3 text-xs space-y-0.5">
                    <div className="font-semibold">{p.provider}</div>
                    <div>Ref: {p.providerRefId || p.providerTxnUuid || "-"}</div>
                    {p.senderIdentifier && <div>Sender: {p.senderIdentifier}</div>}
                  </td>
                  <td className="p-3 font-bold text-slate-900">NPR {p.amountNpr}</td>
                  <td className="p-3">
                    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold">
                      {p.status}
                    </span>
                  </td>
                  <td className="p-3">
                    {p.status !== "COMPLETED" && (
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => decide(p.id, "approve")}
                          className="rounded-lg bg-emerald-700 text-white px-3 py-1 text-xs font-bold cursor-pointer"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => decide(p.id, "reject")}
                          className="rounded-lg bg-rose-600 text-white px-3 py-1 text-xs font-bold cursor-pointer"
                        >
                          Reject
                        </button>
                      </div>
                    )}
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
