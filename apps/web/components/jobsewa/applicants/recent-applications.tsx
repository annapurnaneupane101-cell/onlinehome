import { JobLink as Link } from "@/components/jobsewa/portal-link";
import Image from "next/image";
import { MapPin, CheckCircle2, ArrowRight, Building2 } from "lucide-react";
import { format } from "date-fns";

import { Badge } from "@/components/jobsewa/ui/badge";
import { Button } from "@/components/jobsewa/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/jobsewa/ui/table";

import { getCurrentUser } from "@/actions/auth";
import { getAppliedJobsForApplicant } from "@/actions/applicant";
import { jobRedirect } from "@/lib/jobsewa/routes-server";

export async function RecentApplications() {
  const user = await getCurrentUser();
  if (!user) return await jobRedirect("/jobs/login");

  const allApplications = await getAppliedJobsForApplicant(user.id);

  const recentApplications = allApplications.slice(0, 5);

  return (
    <div className="rounded-xl border border-gray-200 bg-white shadow-sm overflow-hidden">
      <div className="flex items-center justify-between border-b p-4 sm:p-6">
        <h3 className="font-semibold text-gray-900">Recently Applied</h3>
        <Link
          href="/jobs/dashboard/applied-jobs"
          className="text-sm font-medium text-gray-500 hover:text-blue-600 flex items-center gap-1"
        >
          View all <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {recentApplications.length === 0 ? (
        <div className="p-8 text-center text-gray-500">
          You haven&apos;t applied to any jobs yet.
        </div>
      ) : (
        <>
          {/* Mobile Stacked List (< md) */}
          <div className="divide-y md:hidden">
            {recentApplications.map((app) => {
              const { application, job, employer, companyLogo } = app;
              const logoSrc = companyLogo || employer?.bannerImageUrl;

              return (
                <div key={application.id} className="p-4 space-y-3">
                  <div className="flex items-start gap-3">
                    <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-xs font-bold text-gray-500 overflow-hidden border">
                      {logoSrc ? (
                        <Image
                          src={logoSrc}
                          alt={employer?.name || "Company"}
                          fill
                          sizes="48px"
                          className="object-cover"
                        />
                      ) : (
                        <Building2 className="h-5 w-5 text-gray-400" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5 mb-1">
                        <span className="font-semibold text-sm text-gray-900 line-clamp-1">
                          {job.title}
                        </span>
                        <Badge className="rounded-full px-2 py-0 text-xs font-normal border-0 bg-blue-100 text-blue-700 hover:bg-blue-100">
                          {job.jobType}
                        </Badge>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-gray-500">
                        <span className="flex items-center gap-1 truncate">
                          <MapPin className="h-3 w-3 shrink-0" />{" "}
                          {job.location || "Remote"}
                        </span>
                        {(job.minSalary || job.maxSalary) && (
                          <span>
                            {job.salaryCurrency} {job.minSalary}-{job.maxSalary}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1 text-sm">
                    <div className="flex items-center gap-3">
                      <span className="text-gray-500">
                        {format(new Date(application.appliedAt), "MMM d, yyyy")}
                      </span>
                      <span className="flex items-center gap-1 text-green-600 font-medium">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Applied
                      </span>
                    </div>
                    <Button
                      variant="secondary"
                      size="sm"
                      className="h-8 bg-gray-100 hover:bg-gray-200 text-blue-600 font-medium text-sm"
                      asChild
                    >
                      <Link href={`/jobs/${job.id}`}>View Details</Link>
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Tablet & Desktop Table (md+) */}
          <div className="hidden md:block overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-gray-50/50 hover:bg-gray-50/50">
                  <TableHead className="w-[40%] pl-6">Job</TableHead>
                  <TableHead>Date Applied</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right pr-6">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recentApplications.map((app) => {
                  const { application, job, employer, companyLogo } = app;
                  const logoSrc = companyLogo || employer?.bannerImageUrl;

                  return (
                    <TableRow key={application.id} className="hover:bg-gray-50">
                      <TableCell className="pl-6 py-4">
                        <div className="flex items-start gap-4">
                          <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-xs font-bold text-gray-500 overflow-hidden border">
                            {logoSrc ? (
                              <Image
                                src={logoSrc}
                                alt={employer?.name || "Company"}
                                fill
                                sizes="48px"
                                className="object-cover"
                              />
                            ) : (
                              <Building2 className="h-5 w-5 text-gray-400" />
                            )}
                          </div>

                          <div>
                            <div className="flex items-center gap-2 mb-1">
                              <span className="font-semibold text-gray-900 line-clamp-1">
                                {job.title}
                              </span>
                              <Badge className="rounded-full px-2 py-0.5 text-xs font-normal border-0 bg-blue-100 text-blue-700 hover:bg-blue-100 whitespace-nowrap">
                                {job.jobType}
                              </Badge>
                            </div>
                            <div className="flex items-center gap-3 text-sm text-gray-500">
                              <span className="flex items-center gap-1">
                                <MapPin className="h-3 w-3" />{" "}
                                {job.location || "Remote"}
                              </span>
                              {(job.minSalary || job.maxSalary) && (
                                <span>
                                  {job.salaryCurrency} {job.minSalary}-
                                  {job.maxSalary}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </TableCell>

                      <TableCell className="text-sm text-gray-500 whitespace-nowrap">
                        {format(new Date(application.appliedAt), "MMM d, yyyy")}
                      </TableCell>

                      <TableCell>
                        <div className="flex items-center gap-1.5 text-green-600 font-medium text-sm">
                          <CheckCircle2 className="h-4 w-4" />
                          Applied
                        </div>
                      </TableCell>

                      <TableCell className="text-right pr-6">
                        <Button
                          variant="secondary"
                          size="sm"
                          className="bg-gray-100 hover:bg-gray-200 text-blue-600 font-medium"
                          asChild
                        >
                          <Link href={`/jobs/${job.id}`}>View Details</Link>
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </>
      )}
    </div>
  );
}
