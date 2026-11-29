"use client";

import { useEffect, useState } from "react";
import { EmployerJobCard } from "./employer-job-card";
import {
  deleteJobAction,
  getEmployerJobsAction,
  toggleEmployerJobCloseAction,
} from "@/actions/employer";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Job } from "@/lib/jobsewa/validators";
import { useRouter } from "next/navigation";
import { useJobPath } from "@/components/jobsewa/portal-link";

export const EmployerJobList = () => {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const router = useRouter();
  const jp = useJobPath();

  useEffect(() => {
    async function fetchJobs() {
      setIsLoading(true);
      try {
        const res = await getEmployerJobsAction();

        if (res.status === "SUCCESS" && res.data) {
          setJobs(res.data);
        } else {
          toast.error(res.message || "Failed to load jobs");
        }
      } catch (error) {
        toast.error("Something went wrong");
      } finally {
        setIsLoading(false);
      }
    }

    fetchJobs();
  }, []);

  const handleDelete = async (jobId: number) => {
    try {
      const res = await deleteJobAction(jobId);
      if (res.status === "SUCCESS") {
        setJobs((prevJobs) => prevJobs.filter((job) => job.id !== jobId));
        toast.success("Job deleted successfully");
      } else {
        toast.error(res.message);
      }
    } catch (error) {
      toast.error("An unexpected error occurred");
    }
  };

  const handleEdit = async (jobId: number) => {
    router.push(jp(`/jobs/employer-dashboard/jobs/${jobId}/edit`));
  };

  const handleToggleClose = async (jobId: number, nextClosed: boolean) => {
    try {
      const res = await toggleEmployerJobCloseAction(jobId, nextClosed);
      if (res.status === "SUCCESS") {
        setJobs((prevJobs) =>
          prevJobs.map((job) =>
            job.id === jobId ? { ...job, isClosed: nextClosed } : job,
          ),
        );
        toast.success(res.message);
      } else {
        toast.error(res.message);
      }
    } catch {
      toast.error("Failed to update job status");
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center min-h-[400px]">
        <Loader2 className="w-8 h-8 animate-spin" />
      </div>
    );
  }

  if (jobs.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">No jobs posted yet</p>
      </div>
    );
  }

  return (
    <section className="grid lg:grid-cols-3 md:grid-cols-2 gap-4">
      {jobs.map((job) => (
        <EmployerJobCard
          key={job.id}
          job={job}
          onDelete={handleDelete}
          onEdit={handleEdit}
          onToggleClose={handleToggleClose}
        />
      ))}
    </section>
  );
};
