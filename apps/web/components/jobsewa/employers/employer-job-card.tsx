import { Card, CardContent } from "@/components/jobsewa/ui/card";
import { Badge } from "@/components/jobsewa/ui/badge";
import { Button } from "@/components/jobsewa/ui/button";
import { Pencil, Trash2, MapPin, Lock, Unlock } from "lucide-react";
import { JobCardProps } from "@/lib/jobsewa/validators";
import { JobViewsBadge } from "@/components/jobsewa/jobs/job-views-badge";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/jobsewa/ui/alert-dialog";

export const EmployerJobCard = ({
  job,
  onDelete,
  onEdit,
  onToggleClose,
}: JobCardProps) => {
  const isClosed = Boolean(job.isClosed);

  return (
    <Card className={`hover:shadow-md transition ${isClosed ? "opacity-80 bg-slate-50/70" : ""}`}>
      <CardContent className="space-y-3 p-4">
        <div className="flex justify-between items-start gap-2">
          <div className="min-w-0 space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-semibold text-lg leading-snug">{job.title}</h3>
              <Badge
                variant={isClosed ? "destructive" : "default"}
                className={
                  isClosed
                    ? "text-[11px] font-bold"
                    : "bg-emerald-600 hover:bg-emerald-600 text-white text-[11px] font-bold"
                }
              >
                {isClosed ? "Closed" : "Open"}
              </Badge>
            </div>
          </div>

          <div className="flex gap-1 shrink-0">
            {onToggleClose && (
              <Button
                size="icon"
                variant="ghost"
                title={isClosed ? "Reopen Job" : "Close Job"}
                onClick={() => onToggleClose(job.id, !isClosed)}
                className={
                  isClosed
                    ? "text-emerald-700 hover:text-emerald-800 hover:bg-emerald-50"
                    : "text-amber-700 hover:text-amber-800 hover:bg-amber-50"
                }
              >
                {isClosed ? <Unlock className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
              </Button>
            )}
            <Button
              size="icon"
              variant="ghost"
              title="Edit Job"
              onClick={() => onEdit?.(job.id)}
            >
              <Pencil className="w-4 h-4" />
            </Button>
            {/* <Button size="icon" variant="ghost" className="text-destructive">
              <Trash2 className="w-4 h-4" />
            </Button> */}

            {/* Delete with Confirmation */}
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button
                  size="icon"
                  variant="ghost"
                  className="text-destructive hover:text-destructive hover:bg-destructive/10"
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This action cannot be undone. This will permanently delete
                    the job listing for
                    <span className="font-semibold text-foreground">
                      "{job.title}"
                    </span>
                    .
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                    onClick={() => onDelete?.(job.id)}
                  >
                    Delete
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-sm">
          <Badge variant="secondary">{job.jobType}</Badge>
          <Badge variant="secondary">{job.workType}</Badge>
          <Badge variant="secondary">{job.jobLevel}</Badge>
          <JobViewsBadge jobId={job.id} createdAt={job.createdAt} />
        </div>

        {job.location && (
          <p className="flex items-center gap-1 text-sm text-muted-foreground">
            <MapPin className="w-4 h-4" />
            {job.location}
          </p>
        )}

        {job.minSalary && job.maxSalary && (
          <p className="text-sm font-medium">
            {job.salaryCurrency} {job.minSalary} - {job.maxSalary} /
            {job.salaryPeriod}
          </p>
        )}
      </CardContent>
    </Card>
  );
};
