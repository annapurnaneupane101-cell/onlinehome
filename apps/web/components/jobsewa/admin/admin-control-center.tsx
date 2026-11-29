"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  ExternalLink,
  Loader2,
  Lock,
  Plus,
  Rocket,
  Settings,
  ShieldCheck,
  Unlock,
  UserCheck,
  Users,
  Wallet,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import {
  type AgencySettingsData,
  adminReviewVacancyUnlockAction,
  adminUpsertStaffOrRoleAction,
  updateAgencySettingsAction,
} from "@/actions/agency";
import { MobileDeployTab } from "@/components/jobsewa/admin/mobile-deploy-tab";

interface AdminControlCenterProps {
  settings: AgencySettingsData;
  unlocks: Array<{
    id: number;
    jobId: number;
    jobTitle: string;
    employerId: number;
    employerName: string;
    employerPhone: string | null;
    employerEmail: string | null;
    serviceMode: string;
    paymentMethod: string | null;
    amountNpr: number;
    senderPhoneOrId: string | null;
    transactionRef: string | null;
    screenshotUrl: string | null;
    isUnlocked: boolean;
    status: string;
    updatedAt: Date | string;
  }>;
  users: Array<{
    id: number;
    name: string;
    email: string;
    role: string;
    phoneNumber: string | null;
    createdAt: Date | string;
  }>;
  canDeployMobile?: boolean;
}

export function AdminControlCenter({
  settings,
  unlocks,
  users,
  canDeployMobile = false,
}: AdminControlCenterProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [activeTab, setActiveTab] = useState<
    "UNLOCKS" | "AGENTS" | "PRICING" | "MOBILE_DEPLOY"
  >("UNLOCKS");

  // Add Agent Form State
  const [agentName, setAgentName] = useState("");
  const [agentEmail, setAgentEmail] = useState("");
  const [agentPhone, setAgentPhone] = useState("");
  const [agentRole, setAgentRole] = useState<"agent" | "admin">("agent");

  // Dynamic Pricing State
  const [unlockFeeNpr, setUnlockFeeNpr] = useState(String(settings.unlockFeeNpr));
  const [unlockOriginalPriceNpr, setUnlockOriginalPriceNpr] = useState(
    String(settings.unlockOriginalPriceNpr)
  );
  const [trainingFeeNpr, setTrainingFeeNpr] = useState(
    String(settings.trainingFeeNpr)
  );
  const [esewaId, setEsewaId] = useState(settings.esewaId);
  const [esewaName, setEsewaName] = useState(settings.esewaName);
  const [bankName, setBankName] = useState(settings.bankName);
  const [bankAccountNumber, setBankAccountNumber] = useState(
    settings.bankAccountNumber
  );
  const [bankAccountName, setBankAccountName] = useState(settings.bankAccountName);

  const handleReviewUnlock = (
    unlockId: number,
    decision: "APPROVED" | "REJECTED"
  ) => {
    startTransition(async () => {
      const res = await adminReviewVacancyUnlockAction({ unlockId, decision });
      if (res.status === "SUCCESS") {
        toast.success(res.message);
        router.refresh();
      } else {
        toast.error(res.message);
      }
    });
  };

  const handleAddStaff = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const res = await adminUpsertStaffOrRoleAction({
        name: agentName,
        email: agentEmail,
        phoneNumber: agentPhone,
        role: agentRole,
      });
      if (res.status === "SUCCESS") {
        toast.success(res.message);
        setAgentName("");
        setAgentEmail("");
        setAgentPhone("");
        router.refresh();
      } else {
        toast.error(res.message);
      }
    });
  };

  const handleChangeUserRole = (
    userId: number,
    role: "admin" | "agent" | "employer" | "applicant"
  ) => {
    startTransition(async () => {
      const res = await adminUpsertStaffOrRoleAction({ userId, role });
      if (res.status === "SUCCESS") {
        toast.success(res.message);
        router.refresh();
      } else {
        toast.error(res.message);
      }
    });
  };

  const handleSavePricing = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const res = await updateAgencySettingsAction({
        unlockFeeNpr: Number(unlockFeeNpr) || 1000,
        unlockOriginalPriceNpr: Number(unlockOriginalPriceNpr) || 2000,
        trainingFeeNpr: Number(trainingFeeNpr) || 500,
        esewaId,
        esewaName,
        bankName,
        bankAccountNumber,
        bankAccountName,
      });
      if (res.status === "SUCCESS") {
        toast.success(res.message);
        router.refresh();
      } else {
        toast.error(res.message);
      }
    });
  };

  const agentsList = users.filter(
    (u) => u.role === "agent" || u.role === "admin"
  );

  return (
    <div className="space-y-6">
      {/* Top Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-4">
        <button
          type="button"
          onClick={() => setActiveTab("UNLOCKS")}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-extrabold transition-all cursor-pointer ${
            activeTab === "UNLOCKS"
              ? "bg-[#0d3056] text-white shadow-sm"
              : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-50"
          }`}
        >
          <Wallet className="h-4 w-4" />
          <span>Employer Payments &amp; Unlocks ({unlocks.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("AGENTS")}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-extrabold transition-all cursor-pointer ${
            activeTab === "AGENTS"
              ? "bg-[#0d3056] text-white shadow-sm"
              : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-50"
          }`}
        >
          <Users className="h-4 w-4" />
          <span>Manage Agents &amp; User Roles ({users.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("PRICING")}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-extrabold transition-all cursor-pointer ${
            activeTab === "PRICING"
              ? "bg-[#0d3056] text-white shadow-sm"
              : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-50"
          }`}
        >
          <Settings className="h-4 w-4" />
          <span>
            Dynamic Pricing (Rs. {settings.unlockFeeNpr.toLocaleString()}) &amp;
            Bank/eSewa
          </span>
        </button>

        {canDeployMobile && (
          <button
            type="button"
            onClick={() => setActiveTab("MOBILE_DEPLOY")}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-extrabold transition-all cursor-pointer ${
              activeTab === "MOBILE_DEPLOY"
                ? "bg-emerald-700 text-white shadow-sm"
                : "bg-emerald-50 text-emerald-900 border border-emerald-200 hover:bg-emerald-100"
            }`}
          >
            <Rocket className="h-4 w-4" />
            <span>Mobile App Deploy</span>
          </button>
        )}
      </div>

      {/* TAB 1: Employer Payments & Vacancy Unlocks */}
      {activeTab === "UNLOCKS" && (
        <div className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm space-y-4">
          <div>
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
              Per-Vacancy Employer Unlock Requests &amp; Agency Choices
            </h2>
            <p className="text-xs sm:text-sm text-slate-600">
              Approve Rs. {settings.unlockFeeNpr.toLocaleString()} payments to
              unlock all applicant phone numbers &amp; CVs for that specific job
              vacancy.
            </p>
          </div>

          {unlocks.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 p-10 text-center text-sm text-slate-500">
              No vacancy unlock or agency requests yet.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {unlocks.map((item) => (
                <div
                  key={item.id}
                  className="py-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-700">
                        Job #{item.jobId}
                      </span>
                      <span className="text-base font-extrabold text-slate-900">
                        {item.jobTitle}
                      </span>
                      {item.isUnlocked ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
                          <Unlock className="h-3 w-3" /> Unlocked
                        </span>
                      ) : item.status === "PENDING_VERIFICATION" ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-900">
                          Payment Pending Approval (Rs. {item.amountNpr})
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-bold text-blue-800">
                          <Lock className="h-3 w-3" /> Agency Training Mode
                        </span>
                      )}
                    </div>

                    <p className="text-xs sm:text-sm text-slate-600">
                      <strong>Employer:</strong> {item.employerName} •{" "}
                      {item.employerPhone || "No phone"} •{" "}
                      {item.employerEmail || ""}
                    </p>

                    {item.paymentMethod && (
                      <p className="text-xs sm:text-sm text-purple-900 font-semibold">
                        Paid via <strong>{item.paymentMethod}</strong> • Sender:{" "}
                        <strong>{item.senderPhoneOrId || "N/A"}</strong> • Ref:{" "}
                        <strong>{item.transactionRef || "N/A"}</strong>
                        {item.screenshotUrl && (
                          <>
                            {" "}
                            •{" "}
                            <a
                              href={item.screenshotUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-blue-600 underline"
                            >
                              View Screenshot <ExternalLink className="h-3 w-3" />
                            </a>
                          </>
                        )}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {!item.isUnlocked ? (
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => handleReviewUnlock(item.id, "APPROVED")}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-4 py-2 text-xs font-extrabold text-white shadow-xs cursor-pointer"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        <span>Approve &amp; Unlock Vacancy</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => handleReviewUnlock(item.id, "REJECTED")}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 px-3.5 py-2 text-xs font-bold text-rose-700 cursor-pointer"
                      >
                        <XCircle className="h-4 w-4" />
                        <span>Lock Again</span>
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: Manage Agents & User Roles */}
      {activeTab === "AGENTS" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left: Add Agent / Admin Form */}
          <form
            onSubmit={handleAddStaff}
            className="lg:col-span-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4 h-fit"
          >
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-blue-600" />
              <h3 className="text-lg font-extrabold text-slate-900">
                Add New Agent or Admin
              </h3>
            </div>
            <p className="text-xs text-slate-600">
              Agents can access the <strong>Agent &amp; Training Desk</strong> to
              call candidates to your Kalanki office, record training, and match
              staff to employers.
            </p>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Full Name *
              </label>
              <input
                type="text"
                required
                value={agentName}
                onChange={(e) => setAgentName(e.target.value)}
                placeholder="e.g. Sita Thapa"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Email Address *
              </label>
              <input
                type="email"
                required
                value={agentEmail}
                onChange={(e) => setAgentEmail(e.target.value)}
                placeholder="e.g. agent@jobsewa.com.np"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Phone / WhatsApp Number
              </label>
              <input
                type="tel"
                value={agentPhone}
                onChange={(e) => setAgentPhone(e.target.value)}
                placeholder="e.g. 9851XXXXXX"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Assign Role
              </label>
              <select
                value={agentRole}
                onChange={(e) =>
                  setAgentRole(e.target.value as "agent" | "admin")
                }
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold"
              >
                <option value="agent">AGENT (Kalanki Office Staff)</option>
                <option value="admin">ADMIN (Full Control)</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={isPending}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 px-4 py-3 text-sm font-extrabold text-white shadow-sm cursor-pointer"
            >
              {isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Plus className="h-4 w-4" />
              )}
              <span>Add / Promote Staff Member</span>
            </button>

            {/* Current Active Agents Summary */}
            <div className="border-t border-slate-100 pt-4 space-y-2">
              <p className="text-xs font-bold uppercase text-slate-500">
                Active Admins &amp; Agents ({agentsList.length})
              </p>
              {agentsList.map((ag) => (
                <div
                  key={ag.id}
                  className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs"
                >
                  <div>
                    <p className="font-bold text-slate-900">{ag.name}</p>
                    <p className="text-slate-500">{ag.email}</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="rounded-full bg-blue-100 px-2 py-0.5 text-[10px] font-extrabold uppercase text-blue-800">
                      {ag.role}
                    </span>
                    {ag.role === "agent" && (
                      <button
                        type="button"
                        onClick={() => handleChangeUserRole(ag.id, "applicant")}
                        className="text-rose-600 hover:underline font-bold cursor-pointer"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </form>

          {/* Right: All Users & Role Switcher Table */}
          <div className="lg:col-span-8 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
            <h3 className="text-lg font-extrabold text-slate-900">
              All Users — Role Swapping Control (ADMIN / AGENT / EMPLOYER / EMPLOYEE)
            </h3>
            <div className="divide-y divide-slate-100 max-h-[540px] overflow-y-auto">
              {users.map((u) => (
                <div
                  key={u.id}
                  className="py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
                >
                  <div>
                    <p className="text-sm font-bold text-slate-900">
                      {u.name}{" "}
                      <span className="text-xs font-normal text-slate-500">
                        (#{u.id})
                      </span>
                    </p>
                    <p className="text-xs text-slate-500">
                      {u.email} {u.phoneNumber ? `• ${u.phoneNumber}` : ""}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <select
                      value={u.role}
                      disabled={isPending}
                      onChange={(e) =>
                        handleChangeUserRole(
                          u.id,
                          e.target.value as
                            | "admin"
                            | "agent"
                            | "employer"
                            | "applicant"
                        )
                      }
                      className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-800"
                    >
                      <option value="applicant">EMPLOYEE (Applicant)</option>
                      <option value="employer">EMPLOYER (Job Provider)</option>
                      <option value="agent">AGENT (Agency Staff)</option>
                      <option value="admin">ADMIN (Owner)</option>
                    </select>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: Dynamic Pricing & Payment Gateway Settings */}
      {activeTab === "PRICING" && (
        <form
          onSubmit={handleSavePricing}
          className="max-w-2xl rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-5"
        >
          <div>
            <h2 className="text-xl font-extrabold text-slate-900">
              Dynamic Vacancy Unlock Price &amp; Payment Account Settings
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-1">
              You can increase or discount the Rs. 1,000 per-vacancy unlock fee
              anytime here—it updates across the entire website immediately.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Vacancy Unlock Fee (NPR) *
              </label>
              <input
                type="number"
                required
                value={unlockFeeNpr}
                onChange={(e) => setUnlockFeeNpr(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-bold text-purple-900"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Original Price Shown (NPR)
              </label>
              <input
                type="number"
                required
                value={unlockOriginalPriceNpr}
                onChange={(e) => setUnlockOriginalPriceNpr(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Candidate Training Fee (NPR)
              </label>
              <input
                type="number"
                required
                value={trainingFeeNpr}
                onChange={(e) => setTrainingFeeNpr(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          <div className="border-t border-slate-100 pt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                eSewa ID / Wallet Number
              </label>
              <input
                type="text"
                value={esewaId}
                onChange={(e) => setEsewaId(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                eSewa Account Name
              </label>
              <input
                type="text"
                value={esewaName}
                onChange={(e) => setEsewaName(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Bank Name
              </label>
              <input
                type="text"
                value={bankName}
                onChange={(e) => setBankName(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Bank Account Number
              </label>
              <input
                type="text"
                value={bankAccountNumber}
                onChange={(e) => setBankAccountNumber(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-mono"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Bank Account Holder Name
              </label>
              <input
                type="text"
                value={bankAccountName}
                onChange={(e) => setBankAccountName(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isPending}
            className="inline-flex items-center gap-2 rounded-xl bg-[#0d3056] hover:bg-[#143e6f] px-6 py-3 text-sm font-extrabold text-white shadow-md cursor-pointer"
          >
            {isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <UserCheck className="h-4 w-4" />
            )}
            <span>Save Dynamic Price &amp; Payment Settings</span>
          </button>
        </form>
      )}

      {/* TAB 4: Owner-Only Android Play Store Manual Deploy */}
      {canDeployMobile && activeTab === "MOBILE_DEPLOY" && <MobileDeployTab />}
    </div>
  );
}
