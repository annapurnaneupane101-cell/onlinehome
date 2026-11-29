"use client";

import { useTransition } from "react";
import {
  Briefcase,
  ExternalLink,
  FileText,
  Handshake,
  Lock,
  Mail,
  Phone,
  Unlock,
  User,
} from "lucide-react";
import { toast } from "sonner";
import { formatDistanceToNow } from "date-fns";
import {
  type AgencySettingsData,
  selectAgencyTrainingServiceAction,
} from "@/actions/agency";
import { JOBSEWA_OFFICE } from "@/lib/jobsewa/support-config";

export interface EmployerApplicationItem {
  application: {
    id: number;
    status: string;
    appliedAt: Date | string;
    coverLetter: string | null;
  };
  job: {
    id: number;
    title: string;
  };
  user: {
    name: string;
    email: string;
    phoneNumber?: string | null;
    avatarUrl?: string | null;
  };
  resume: {
    fileUrl: string;
    fileName?: string;
    fileSize?: number;
  } | null;
}

export interface VacancyUnlockStatus {
  id: number;
  jobId: number;
  serviceMode: string;
  paymentMethod: string | null;
  amountNpr: number;
  senderPhoneOrId: string | null;
  transactionRef: string | null;
  screenshotUrl: string | null;
  isUnlocked: boolean;
  status: string;
  adminNote: string | null;
  updatedAt: string;
}

interface VacancyApplicationsManagerProps {
  applications: EmployerApplicationItem[];
  unlockMap: Record<number, VacancyUnlockStatus>;
  settings: AgencySettingsData;
}

function maskPhone(phone?: string | null): string {
  if (!phone) return "98********";
  const digits = phone.replace(/\D/g, "");
  if (digits.length >= 4) {
    return `${digits.slice(0, 2)}******${digits.slice(-2)}`;
  }
  return "98********";
}

function maskEmail(email?: string | null): string {
  if (!email || !email.includes("@")) return "c*******@gmail.com";
  const [local, domain] = email.split("@");
  return `${local.slice(0, 2)}*****@${domain}`;
}

export function VacancyApplicationsManager({
  applications,
  unlockMap,
}: VacancyApplicationsManagerProps) {
  const [isPending, startTransition] = useTransition();

  // Group applications by Job Vacancy (job.id)
  const groupedMap = new Map<
    number,
    { jobId: number; jobTitle: string; items: EmployerApplicationItem[] }
  >();

  for (const item of applications) {
    const jId = Number(item.job.id);
    const existing = groupedMap.get(jId);
    if (existing) {
      existing.items.push(item);
    } else {
      groupedMap.set(jId, {
        jobId: jId,
        jobTitle: item.job.title,
        items: [item],
      });
    }
  }

  const vacancyGroups = Array.from(groupedMap.values());

  const handleChooseFreeAgencyTraining = (jobId: number, jobTitle: string) => {
    startTransition(async () => {
      const res = await selectAgencyTrainingServiceAction({ jobId, jobTitle });
      if (res.status === "SUCCESS") {
        toast.success(res.message);
      } else {
        toast.error(res.message);
      }
    });
  };

  return (
    <div className="space-y-8">
      {vacancyGroups.map((group) => {
        const unlockInfo = unlockMap[group.jobId];
        const isUnlocked = Boolean(unlockInfo?.isUnlocked);
        const isAgencyTrainingChosen =
          unlockInfo?.serviceMode === "AGENCY_TRAINING" && !isUnlocked;

        const officeWhatsappUrl = `https://wa.me/${JOBSEWA_OFFICE.primaryWaDigits}?text=${encodeURIComponent(
          `Namaste Job Sewa, I posted "${group.jobTitle}" (Vacancy #${group.jobId}) and would like candidate coordination.`,
        )}`;

        return (
          <div
            key={group.jobId}
            className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm"
          >
            {/* Vacancy Top Banner */}
            <div className="border-b border-slate-200 bg-slate-50/80 p-5 sm:p-6">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-100 px-3 py-1 text-xs font-bold text-blue-800">
                      <Briefcase className="h-3.5 w-3.5" />
                      Vacancy #{group.jobId}
                    </span>
                    <span className="inline-flex items-center rounded-full bg-slate-200 px-3 py-1 text-xs font-bold text-slate-800">
                      {group.items.length}{" "}
                      {group.items.length === 1 ? "Applicant" : "Applicants"}
                    </span>
                    {isUnlocked ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
                        <Unlock className="h-3.5 w-3.5" />
                        Direct Contact &amp; CV Access Active
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-blue-100 px-3 py-1 text-xs font-bold text-blue-800">
                        <Lock className="h-3.5 w-3.5" />
                        Kalanki Team Screening Active
                      </span>
                    )}
                  </div>

                  <h2 className="mt-2 text-xl sm:text-2xl font-extrabold text-slate-900">
                    {group.jobTitle}
                  </h2>
                </div>

                {/* Employer Free Coordination Actions when contacts are office-managed */}
                {!isUnlocked && (
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                    <a
                      href={officeWhatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-5 py-3 text-sm font-extrabold text-white shadow-sm transition-all"
                    >
                      <Phone className="h-4 w-4" />
                      <span>WhatsApp Kalanki Team ({JOBSEWA_OFFICE.primaryPhone})</span>
                    </a>

                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() =>
                        handleChooseFreeAgencyTraining(group.jobId, group.jobTitle)
                      }
                      className="inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 px-4 py-3 text-xs sm:text-sm font-bold text-emerald-900 transition-colors cursor-pointer"
                    >
                      <Handshake className="h-4 w-4 text-emerald-700" />
                      <span>Request Free Candidate Selection</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Informative Agency Banner when Locked */}
              {!isUnlocked && (
                <div className="mt-4 rounded-2xl border border-blue-200 bg-blue-50/70 px-4 py-3 text-xs sm:text-sm text-slate-700">
                  {isAgencyTrainingChosen ? (
                    <p className="font-semibold text-emerald-900">
                      🤝 <strong>Job Sewa Agency Mode Active:</strong> Our Kalanki
                      office screens candidates and coordinates verified staff
                      interviews for your business.
                    </p>
                  ) : (
                    <p>
                      <strong>Note:</strong> Applicant contacts are protected for
                      candidate privacy. Our Kalanki team screens applicants and
                      coordinates interviews directly — call or WhatsApp{" "}
                      <strong>{JOBSEWA_OFFICE.primaryPhone}</strong> anytime.
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Applicants List for this Vacancy */}
            <div className="divide-y divide-slate-100">
              {group.items.map(({ application, user, resume }) => (
                <div
                  key={application.id}
                  className="p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 hover:bg-slate-50/60 transition-colors"
                >
                  <div className="flex items-start gap-3.5">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-blue-100 text-blue-700 font-bold text-sm">
                      <User className="h-5 w-5" />
                    </div>
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-bold text-slate-900">
                          {user.name}
                        </h3>
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
                          Applied{" "}
                          {formatDistanceToNow(new Date(application.appliedAt), {
                            addSuffix: true,
                          })}
                        </span>
                      </div>

                      {isUnlocked ? (
                        <div className="flex flex-wrap items-center gap-4 pt-1 text-xs sm:text-sm font-semibold">
                          <a
                            href={`tel:${user.phoneNumber || ""}`}
                            className="inline-flex items-center gap-1.5 text-emerald-700 hover:underline"
                          >
                            <Phone className="h-3.5 w-3.5" />
                            <span>{user.phoneNumber || "Phone on CV"}</span>
                          </a>
                          <a
                            href={`mailto:${user.email}`}
                            className="inline-flex items-center gap-1.5 text-blue-700 hover:underline"
                          >
                            <Mail className="h-3.5 w-3.5" />
                            <span>{user.email}</span>
                          </a>
                        </div>
                      ) : (
                        <div className="flex flex-wrap items-center gap-3 pt-1 text-xs sm:text-sm text-slate-500">
                          <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 font-mono text-xs text-slate-700">
                            <Phone className="h-3 w-3 text-slate-500" />
                            {maskPhone(user.phoneNumber)}
                            <Lock className="ml-1 h-3 w-3 text-slate-500" />
                          </span>
                          <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 font-mono text-xs text-slate-700">
                            <Mail className="h-3 w-3 text-slate-500" />
                            {maskEmail(user.email)}
                            <Lock className="ml-1 h-3 w-3 text-slate-500" />
                          </span>
                        </div>
                      )}

                      {application.coverLetter && (
                        <p className="mt-2 text-xs sm:text-sm text-slate-600 bg-slate-50 rounded-xl p-3 border border-slate-100">
                          {application.coverLetter}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Right Resume / Office Contact Action */}
                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    {isUnlocked ? (
                      <>
                        {user.phoneNumber && (
                          <a
                            href={`https://wa.me/977${user.phoneNumber
                              .replace(/\D/g, "")
                              .slice(-10)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-3.5 py-2 text-xs font-bold text-white shadow-xs"
                          >
                            <Phone className="h-3.5 w-3.5" />
                            <span>WhatsApp Candidate</span>
                          </a>
                        )}
                        {resume?.fileUrl ? (
                          <a
                            href={resume.fileUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 hover:bg-blue-100 px-3.5 py-2 text-xs font-bold text-blue-700"
                          >
                            <FileText className="h-3.5 w-3.5" />
                            <span>View / Download CV</span>
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        ) : (
                          <span className="text-xs text-slate-400">No CV attached</span>
                        )}
                      </>
                    ) : (
                      <a
                        href={`tel:${JOBSEWA_OFFICE.primaryPhone}`}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 px-3.5 py-2 text-xs font-bold text-emerald-800 transition-colors"
                      >
                        <Phone className="h-3.5 w-3.5 text-emerald-700" />
                        <span>Call Kalanki Office</span>
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
