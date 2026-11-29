import { jobRedirect } from "@/lib/jobsewa/routes-server";
import { JobLink as Link } from "@/components/jobsewa/portal-link";
import { Heart } from "lucide-react";
import { getCurrentUser } from "@/actions/auth";
import { getSavedJobsForUserAction } from "@/actions/jobs";
import { JobCard } from "@/components/jobsewa/jobs/jobCard";
import { Button } from "@/components/jobsewa/ui/button";

export const dynamic = "force-dynamic";

export default async function SavedJobsPage() {
  const user = await getCurrentUser();
  if (!user) return await jobRedirect("/jobs/login");

  const savedJobs = await getSavedJobsForUserAction();

  return (
    <div className="max-w-6xl mx-auto py-2 sm:py-6 space-y-6 sm:space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-gray-900">
            Liked Jobs
          </h2>
          <p className="text-sm sm:text-base text-muted-foreground">
            You have{" "}
            <span className="font-bold text-gray-900">
              {savedJobs.length} {savedJobs.length === 1 ? "liked job" : "liked jobs"}.
            </span>
          </p>
        </div>

        <Button asChild variant="outline" size="sm" className="self-start sm:self-auto">
          <Link href="/jobs/browse">Browse More Jobs</Link>
        </Button>
      </div>

      {savedJobs.length === 0 ? (
        <div className="text-center py-16 sm:py-20 px-4 bg-gray-50 rounded-xl border border-dashed">
          <Heart className="w-12 h-12 text-rose-400 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-900">
            No liked jobs yet
          </h3>
          <p className="text-sm text-gray-500 max-w-md mx-auto mb-6">
            Tap the heart icon on any job card across Job Sewa to save opportunities here for quick review and application.
          </p>
          <Button asChild>
            <Link href="/jobs/browse">Explore Open Jobs</Link>
          </Button>
        </div>
      ) : (
        <div className="grid gap-5 sm:gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
          {savedJobs.map((job) => (
            <JobCard key={job.id} job={job} isSaved={true} />
          ))}
        </div>
      )}
    </div>
  );
}
