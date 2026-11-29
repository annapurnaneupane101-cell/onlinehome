"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Briefcase,
  CheckCircle2,
  ExternalLink,
  FileText,
  GraduationCap,
  Loader2,
  Mail,
  Phone,
  Search,
  UserCheck,
} from "lucide-react";
import { toast } from "sonner";
import { updateCandidateAgencyStageAction } from "@/actions/agency";

export interface AgentApplicationRow {
  id: number;
  jobId: number;
  jobTitle: string;
  companyName: string;
  jobLocation: string;
  employerId: number;
  employerPhone: string | null;
  employerEmail: string | null;
  applicantId: number;
  applicantName: string;
  applicantEmail: string;
  applicantPhone: string;
  resumeUrl: string | null;
  coverLetter: string | null;
  status: string;
  appliedAt: string;
  agencyStage: string;
  trainingFeePaid: boolean;
  trainingFeeAmount: number;
  agentNotes: string;
  assignedAgentName: string | null;
}

interface AgentTrainingDeskProps {
  applications: AgentApplicationRow[];
  leads: Array<{
    id: number;
    name: string;
    phoneNumber: string;
    jobTitle: string | null;
    companyName: string | null;
    source: string;
    message: string | null;
    createdAt: Date | string;
  }>;
  defaultTrainingFeeNpr: number;
}

const STAGE_OPTIONS = [
  { value: "NEW_APPLICANT", label: "1. New Applicant (To Call)" },
  { value: "CALLED_TO_OFFICE", label: "2. Called to Kalanki Office" },
  { value: "IN_TRAINING", label: "3. In Training at Office" },
  { value: "TRAINED_READY", label: "4. Trained & Ready" },
  { value: "SENT_TO_EMPLOYER", label: "5. Sent to Employer" },
  { value: "HIRED", label: "6. Hired / Placed" },
] as const;

export function AgentTrainingDesk({
  applications,
  leads,
  defaultTrainingFeeNpr,
}: AgentTrainingDeskProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [searchQuery, setSearchQuery] = useState("");
  const [stageFilter, setStageFilter] = useState("ALL");
  const [notesMap, setNotesMap] = useState<Record<number, string>>({});

  const filteredApps = applications.filter((app) => {
    if (stageFilter !== "ALL" && app.agencyStage !== stageFilter) return false;
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      app.applicantName.toLowerCase().includes(q) ||
      app.applicantPhone.toLowerCase().includes(q) ||
      app.jobTitle.toLowerCase().includes(q) ||
      app.companyName.toLowerCase().includes(q)
    );
  });

  const handleUpdateCandidate = (
    app: AgentApplicationRow,
    nextStage: AgentApplicationRow["agencyStage"],
    nextFeePaid: boolean
  ) => {
    startTransition(async () => {
      const res = await updateCandidateAgencyStageAction({
        applicationId: app.id,
        jobId: app.jobId,
        applicantId: app.applicantId,
        applicantEmail: app.applicantEmail,
        applicantName: app.applicantName,
        jobTitle: app.jobTitle,
        stage: nextStage as any,
        trainingFeePaid: nextFeePaid,
        trainingFeeAmount: app.trainingFeeAmount || defaultTrainingFeeNpr,
        agentNotes:
          notesMap[app.id] !== undefined ? notesMap[app.id] : app.agentNotes,
      });

      if (res.status === "SUCCESS") {
        toast.success(res.message);
        router.refresh();
      } else {
        toast.error(res.message);
      }
    });
  };

  return (
    <div className="space-y-8">
      {/* Search & Stage Filter Bar */}
      <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search candidate name, phone number, job title, or employer..."
            className="w-full rounded-xl border border-slate-300 pl-10 pr-4 py-2.5 text-sm focus:border-blue-600 focus:outline-none"
          />
        </div>

        <select
          value={stageFilter}
          onChange={(e) => setStageFilter(e.target.value)}
          className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-800"
        >
          <option value="ALL">All Training Stages ({applications.length})</option>
          {STAGE_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      {/* Candidate Matching & Training Pipeline */}
      <div className="space-y-4">
        {filteredApps.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center text-sm text-slate-500">
            No candidates match this filter yet.
          </div>
        ) : (
          filteredApps.map((app) => {
            const currentNotes =
              notesMap[app.id] !== undefined ? notesMap[app.id] : app.agentNotes;

            return (
              <div
                key={app.id}
                className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm space-y-4"
              >
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  {/* Candidate & Matched Job Info */}
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded-full bg-blue-100 px-3 py-1 text-xs font-extrabold text-blue-900">
                        <UserCheck className="h-3.5 w-3.5" />
                        {app.applicantName}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-purple-100 px-3 py-1 text-xs font-bold text-purple-900">
                        <Briefcase className="h-3.5 w-3.5" />
                        Matched Job: {app.jobTitle} ({app.companyName})
                      </span>
                      {app.trainingFeePaid && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Training Fee Paid (Rs. {app.trainingFeeAmount})
                        </span>
                      )}
                    </div>

                    {/* Direct Contact Links for Agent */}
                    <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm font-semibold">
                      {app.applicantPhone ? (
                        <>
                          <a
                            href={`tel:${app.applicantPhone}`}
                            className="inline-flex items-center gap-1.5 text-emerald-700 hover:underline"
                          >
                            <Phone className="h-3.5 w-3.5" />
                            <span>Call Employee: {app.applicantPhone}</span>
                          </a>
                          <a
                            href={`https://wa.me/977${app.applicantPhone
                              .replace(/\D/g, "")
                              .slice(-10)}?text=${encodeURIComponent(
                              `Namaste ${app.applicantName}, this is Job Sewa Office (Kalanki, Kathmandu) regarding your application for "${app.jobTitle}". Please visit our office for orientation/training before placement.`
                            )}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-bold text-white hover:bg-emerald-700"
                          >
                            WhatsApp Employee
                          </a>
                        </>
                      ) : (
                        <span className="text-slate-400">No phone recorded</span>
                      )}

                      {app.applicantEmail && (
                        <a
                          href={`mailto:${app.applicantEmail}`}
                          className="inline-flex items-center gap-1 text-blue-700 hover:underline"
                        >
                          <Mail className="h-3.5 w-3.5" />
                          <span>{app.applicantEmail}</span>
                        </a>
                      )}

                      {app.resumeUrl && (
                        <a
                          href={app.resumeUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-700"
                        >
                          <FileText className="h-3.5 w-3.5" />
                          <span>Open CV</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>

                    <p className="text-xs text-slate-500">
                      <strong>Employer Contact:</strong> {app.companyName} •{" "}
                      {app.jobLocation}{" "}
                      {app.employerPhone ? `• Phone: ${app.employerPhone}` : ""}
                    </p>
                  </div>

                  {/* Right Controls: Stage Selector & Training Fee Toggle */}
                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    <select
                      value={app.agencyStage}
                      disabled={isPending}
                      onChange={(e) =>
                        handleUpdateCandidate(
                          app,
                          e.target.value,
                          app.trainingFeePaid
                        )
                      }
                      className="rounded-xl border-2 border-blue-200 bg-blue-50/50 px-3.5 py-2 text-xs sm:text-sm font-extrabold text-blue-950"
                    >
                      {STAGE_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() =>
                        handleUpdateCandidate(
                          app,
                          app.agencyStage,
                          !app.trainingFeePaid
                        )
                      }
                      className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer ${
                        app.trainingFeePaid
                          ? "bg-emerald-600 text-white"
                          : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      <GraduationCap className="h-4 w-4" />
                      <span>
                        {app.trainingFeePaid
                          ? "Training Fee Paid ✓"
                          : `Mark Fee Paid (Rs. ${defaultTrainingFeeNpr})`}
                      </span>
                    </button>
                  </div>
                </div>

                {/* Agent Notes Row */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-2 border-t border-slate-100">
                  <input
                    type="text"
                    value={currentNotes}
                    onChange={(e) =>
                      setNotesMap((prev) => ({
                        ...prev,
                        [app.id]: e.target.value,
                      }))
                    }
                    placeholder="Add Kalanki office training notes, interview date, or remarks..."
                    className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs sm:text-sm text-slate-800 focus:bg-white focus:border-blue-600 focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() =>
                      handleUpdateCandidate(
                        app,
                        app.agencyStage,
                        app.trainingFeePaid
                      )
                    }
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 px-4 py-2 text-xs font-bold text-white shrink-0 cursor-pointer"
                  >
                    {isPending ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : null}
                    <span>Save Note</span>
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Website Visitor Contacts & Employer Leads Section */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
        <h2 className="text-lg font-extrabold text-slate-900">
          Recent Website Visitor &amp; Employer Contacts ({leads.length})
        </h2>
        <div className="divide-y divide-slate-100 max-h-96 overflow-y-auto">
          {leads.map((lead) => (
            <div
              key={lead.id}
              className="py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs sm:text-sm"
            >
              <div>
                <p className="font-bold text-slate-900">
                  {lead.name} •{" "}
                  <a
                    href={`tel:${lead.phoneNumber}`}
                    className="text-emerald-700 underline"
                  >
                    {lead.phoneNumber}
                  </a>
                </p>
                <p className="text-xs text-slate-600">
                  {lead.message || lead.jobTitle || lead.source}
                </p>
              </div>
              <a
                href={`https://wa.me/977${lead.phoneNumber
                  .replace(/\D/g, "")
                  .slice(-10)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white w-fit"
              >
                WhatsApp Visitor
              </a>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
