import { getCurrentUser } from "@/actions/auth";
import { getAppliedJobsForApplicant } from "@/actions/applicant";
import { jobRedirect } from "@/lib/jobsewa/routes-server";
import Image from "next/image";
import { JobLink as Link } from "@/components/jobsewa/portal-link";
import { formatDistanceToNow } from "date-fns";
import {
  Building2,
  MapPin,
  Clock,
  Banknote,
  CheckCircle2,
  Award,
  GraduationCap,
  PhoneCall,
} from "lucide-react";

import { Card, CardContent, CardFooter } from "@/components/jobsewa/ui/card";
import { Badge } from "@/components/jobsewa/ui/badge";
import { Button } from "@/components/jobsewa/ui/button";
import { WithdrawApplicationButton } from "@/components/jobsewa/applicants/withdraw-application-button";

export const dynamic = "force-dynamic";

const STAGE_BADGE_MAP: Record<
  string,
  { label: string; className: string }
> = {
  NEW_APPLICANT: {
    label: "Under Agency Review",
    className: "bg-slate-100 text-slate-700 hover:bg-slate-100",
  },
  CALLED_TO_OFFICE: {
    label: "Called to Kalanki Office",
    className: "bg-blue-100 text-blue-800 hover:bg-blue-100",
  },
  IN_TRAINING: {
    label: "In Training (Kalanki)",
    className: "bg-amber-100 text-amber-900 hover:bg-amber-100",
  },
  TRAINED_READY: {
    label: "Trained & Ready",
    className: "bg-emerald-100 text-emerald-800 hover:bg-emerald-100",
  },
  SENT_TO_EMPLOYER: {
    label: "Sent to Employer",
    className: "bg-purple-100 text-purple-800 hover:bg-purple-100",
  },
  HIRED: {
    label: "Hired / Placed",
    className: "bg-emerald-600 text-white hover:bg-emerald-600",
  },
};

const TRAINED_VERIFIED_STAGES = new Set([
  "TRAINED_READY",
  "SENT_TO_EMPLOYER",
  "HIRED",
]);

export default async function AppliedJobsPage() {
  const user = await getCurrentUser();
  if (!user) return await jobRedirect("/jobs/login");

  const applications = await getAppliedJobsForApplicant(user.id);

  return (
    <div className="max-w-6xl mx-auto py-2 sm:py-6 space-y-6 sm:space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-gray-900">
            Applied Jobs &amp; Training Tracker
          </h2>
          <p className="text-sm sm:text-base text-muted-foreground">
            You have applied to{" "}
            <span className="font-bold text-gray-850">
              {applications.length}
              {applications.length === 1 ? " job" : " jobs"}
            </span>
            . Track your Kalanki office screening &amp; employer placement status below.
          </p>
        </div>

        <div className="inline-flex items-center gap-2 rounded-xl border border-blue-200 bg-blue-50/70 px-3.5 py-2 text-xs font-semibold text-blue-900 w-fit">
          <PhoneCall className="h-3.5 w-3.5 text-blue-700 shrink-0" />
          <span>Kalanki Desk: +977 9851331644</span>
        </div>
      </div>

      {/* Empty State */}
      {applications.length === 0 ? (
        <div className="text-center py-16 sm:py-20 px-4 bg-gray-50 rounded-xl border border-dashed">
          <Building2 className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-900">
            No applications yet
          </h3>
          <p className="text-sm text-gray-500 mb-6">
            You haven&apos;t applied to any jobs yet. Start exploring!
          </p>
          <Button asChild>
            <Link href="/jobs/browse">Browse Jobs</Link>
          </Button>
        </div>
      ) : (
        <div className="grid gap-5 sm:gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
          {applications.map((app) => {
            const { application, job, employer, companyLogo } = app;
            const logoSrc = companyLogo || employer?.bannerImageUrl;
            const stageKey = application.agencyStage || "NEW_APPLICANT";
            const stageConfig =
              STAGE_BADGE_MAP[stageKey] || STAGE_BADGE_MAP.NEW_APPLICANT;
            const isTrainedVerified = TRAINED_VERIFIED_STAGES.has(stageKey);

            return (
              <Card
                key={application.id}
                className="flex flex-col hover:shadow-md transition-shadow"
              >
                <CardContent className="p-6 flex-grow space-y-4">
                  <div className="flex justify-between items-start gap-2">
                    <div className="h-12 w-12 relative rounded-md border bg-gray-50 overflow-hidden flex-shrink-0 flex items-center justify-center">
                      {logoSrc ? (
                        <Image
                          src={logoSrc}
                          alt={employer?.name || "Company"}
                          fill
                          sizes="48px"
                          className="object-cover"
                        />
                      ) : (
                        <Building2 className="w-6 h-6 text-gray-400" />
                      )}
                    </div>

                    <div className="flex flex-col items-end gap-1.5">
                      <Badge
                        variant="secondary"
                        className={`flex items-center gap-1 font-bold text-[11px] ${stageConfig.className}`}
                      >
                        <GraduationCap className="w-3 h-3" />
                        {stageConfig.label}
                      </Badge>

                      {isTrainedVerified && (
                        <Badge
                          variant="secondary"
                          className="flex items-center gap-1 bg-amber-100 text-amber-900 border border-amber-300 font-extrabold text-[10px]"
                        >
                          <Award className="w-3 h-3 text-amber-600" />
                          Job Sewa Trained &amp; Verified ✓
                        </Badge>
                      )}
                    </div>
                  </div>

                  <div>
                    <h3 className="font-semibold text-lg line-clamp-1 mb-1">
                      {job.title}
                    </h3>
                    <p className="text-sm text-blue-600 font-medium line-clamp-1">
                      {employer?.name || "Unknown Company"}
                    </p>
                  </div>

                  <div className="space-y-2 text-sm text-gray-500">
                    <div className="flex items-center gap-2">
                      <MapPin className="w-4 h-4 shrink-0" />
                      <span className="line-clamp-1">
                        {job.location || "Remote"}
                      </span>
                    </div>
                    {(job.minSalary || job.maxSalary) && (
                      <div className="flex items-center gap-2">
                        <Banknote className="w-4 h-4 shrink-0" />
                        <span>
                          {job.salaryCurrency} {job.minSalary} - {job.maxSalary}{" "}
                          / {job.salaryPeriod?.toLowerCase()}
                        </span>
                      </div>
                    )}
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4 shrink-0" />
                      <span>
                        Applied{" "}
                        {formatDistanceToNow(new Date(application.appliedAt), {
                          addSuffix: true,
                        })}
                      </span>
                    </div>
                  </div>

                  {application.agentNotes && (
                    <div className="rounded-xl border border-blue-100 bg-blue-50/70 p-3 text-xs text-slate-700">
                      <p className="font-bold text-blue-900 flex items-center gap-1 mb-0.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-blue-600" />
                        Kalanki Office Note:
                      </p>
                      <p className="leading-relaxed">{application.agentNotes}</p>
                    </div>
                  )}
                </CardContent>

                <CardFooter className="p-6 pt-0 mt-auto flex items-center gap-2">
                  <Button variant="outline" className="flex-1" asChild>
                    <Link href={`/jobs/${job.id}`}>View Job Details</Link>
                  </Button>
                  <WithdrawApplicationButton
                    applicationId={application.id}
                    jobTitle={job.title}
                  />
                </CardFooter>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
