"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Loader2,
  Mail,
  Phone,
  Plus,
  ShieldCheck,
  Smartphone,
  Trash2,
  User,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/jobsewa/ui/button";
import { Input } from "@/components/jobsewa/ui/input";
import {
  addSupportAdminAction,
  removeSupportAdminAction,
} from "@/actions/notifications";
import type { SupportAdminEntry } from "@/lib/jobsewa/support-admin";
import { JOBSEWA_OFFICE } from "@/lib/jobsewa/support-config";

interface AdminTeamManagerProps {
  initialAdmins: SupportAdminEntry[];
}

export function AdminTeamManager({ initialAdmins }: AdminTeamManagerProps) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [email, setEmail] = useState("");
  const [saving, setSaving] = useState(false);
  const [removingId, setRemovingId] = useState<number | null>(null);

  const handleAddAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;

    setSaving(true);
    try {
      const res = await addSupportAdminAction({
        name,
        phoneNumber,
        email,
      });
      if (!res.success) {
        toast.error(res.message || "Could not add admin.");
        return;
      }
      toast.success(res.message || "Support admin added.");
      setName("");
      setPhoneNumber("");
      setEmail("");
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  const handleRemove = async (entry: SupportAdminEntry) => {
    if (!entry.id || removingId) return;
    setRemovingId(entry.id);
    try {
      const res = await removeSupportAdminAction(entry.id);
      if (!res.success) {
        toast.error(res.message || "Could not remove admin.");
        return;
      }
      toast.success(`Removed ${entry.name}`);
      router.refresh();
    } finally {
      setRemovingId(null);
    }
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-xs space-y-5">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#075E54] text-white">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
              Admin Team &amp; Shared WhatsApp Numbers
            </h2>
            <p className="text-xs sm:text-sm text-slate-600">
              Add team phones &amp; emails below to grant Support Inbox access
              and Push / Email alerts when leads arrive.
            </p>
          </div>
        </div>
      </div>

      {/* Free Linked Devices Setup Tip */}
      <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 text-xs sm:text-sm text-emerald-950 space-y-1.5">
        <p className="font-extrabold flex items-center gap-1.5 text-emerald-900">
          <Smartphone className="w-4 h-4 text-emerald-700 shrink-0" />
          <span>
            How ALL Admins Receive Every WhatsApp Message Simultaneously ($0):
          </span>
        </p>
        <p className="text-emerald-900/90 leading-relaxed">
          All visitor <strong>Chat Now</strong> messages go to{" "}
          <strong>{JOBSEWA_OFFICE.primaryPhone}</strong>. On{" "}
          <strong>{JOBSEWA_OFFICE.primaryPhone}</strong> WhatsApp Business, open{" "}
          <strong>Settings &rarr; Linked Devices &rarr; Link a Device</strong>{" "}
          and scan with your partner&apos;s phone (
          <strong>{JOBSEWA_OFFICE.partnerPhone}</strong>) + up to 4 additional
          team phones — every device rings and sees all replies in real time at{" "}
          <strong>Rs. 0</strong> cost.
        </p>
      </div>

      {/* Admin Table */}
      <div className="overflow-x-auto border border-slate-200 rounded-xl">
        <table className="w-full text-left border-collapse text-sm">
          <thead className="bg-slate-50 border-b border-slate-200">
            <tr className="text-xs font-bold uppercase tracking-wider text-slate-500">
              <th className="py-2.5 px-4">Admin Name</th>
              <th className="py-2.5 px-4">Phone / WhatsApp</th>
              <th className="py-2.5 px-4">Email</th>
              <th className="py-2.5 px-4">Role / Access</th>
              <th className="py-2.5 px-4 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {initialAdmins.map((admin, idx) => (
              <tr
                key={`${admin.id ?? "core"}-${admin.phoneNumber}-${idx}`}
                className="hover:bg-slate-50/70"
              >
                <td className="py-3 px-4 font-bold text-slate-900">
                  <span className="inline-flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    {admin.name}
                  </span>
                </td>
                <td className="py-3 px-4 font-semibold text-emerald-800 whitespace-nowrap">
                  <span className="inline-flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 shrink-0" />
                    {admin.phoneNumber}
                  </span>
                </td>
                <td className="py-3 px-4 text-slate-600">
                  {admin.email ? (
                    <span className="inline-flex items-center gap-1.5">
                      <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      {admin.email}
                    </span>
                  ) : (
                    <span className="text-xs text-slate-400">
                      Matches user login phone
                    </span>
                  )}
                </td>
                <td className="py-3 px-4">
                  <span
                    className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      admin.isCore
                        ? "bg-blue-50 text-blue-700"
                        : "bg-emerald-50 text-emerald-700"
                    }`}
                  >
                    {admin.isCore ? "Core Desk (.env)" : "Team Admin"}
                  </span>
                </td>
                <td className="py-3 px-4 text-right">
                  {admin.isCore || !admin.id ? (
                    <span className="text-xs font-semibold text-slate-400">
                      Protected
                    </span>
                  ) : (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={removingId === admin.id}
                      onClick={() => void handleRemove(admin)}
                      className="text-rose-600 hover:text-rose-700 hover:bg-rose-50 h-8 px-2.5 text-xs font-bold cursor-pointer"
                    >
                      {removingId === admin.id ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <>
                          <Trash2 className="w-3.5 h-3.5 mr-1" />
                          Remove
                        </>
                      )}
                    </Button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Add Next Row / Team Admin Form */}
      <form
        onSubmit={handleAddAdmin}
        className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-3.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5 items-end"
      >
        <div className="lg:col-span-3 space-y-1">
          <label
            htmlFor="new-admin-name"
            className="text-xs font-bold text-slate-700"
          >
            Team Member Name *
          </label>
          <Input
            id="new-admin-name"
            type="text"
            required
            placeholder="e.g. Support Staff 3"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="h-10 bg-white text-sm"
          />
        </div>

        <div className="lg:col-span-3 space-y-1">
          <label
            htmlFor="new-admin-phone"
            className="text-xs font-bold text-slate-700"
          >
            WhatsApp / Phone Number *
          </label>
          <Input
            id="new-admin-phone"
            type="tel"
            required
            placeholder="e.g. 9841000000"
            value={phoneNumber}
            onChange={(e) => setPhoneNumber(e.target.value)}
            className="h-10 bg-white text-sm"
          />
        </div>

        <div className="lg:col-span-4 space-y-1">
          <label
            htmlFor="new-admin-email"
            className="text-xs font-bold text-slate-700"
          >
            Email (Optional — for Login &amp; Alerts)
          </label>
          <Input
            id="new-admin-email"
            type="email"
            placeholder="e.g. staff@gmail.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="h-10 bg-white text-sm"
          />
        </div>

        <div className="lg:col-span-2">
          <Button
            type="submit"
            disabled={saving}
            className="w-full h-10 bg-[#0d3056] hover:bg-[#103b6b] text-white font-bold text-xs sm:text-sm gap-1.5 cursor-pointer"
          >
            {saving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Plus className="w-4 h-4" />
            )}
            <span>Add Admin</span>
          </Button>
        </div>
      </form>
    </div>
  );
}
