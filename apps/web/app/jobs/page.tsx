import { Suspense } from "react";
import { JobLink as Link } from "@/components/jobsewa/portal-link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/jobsewa/ui/button";
import { getHomePageData, getSavedJobIdsAction } from "@/actions/jobs";
import { HeroSection } from "@/components/jobsewa/home/hero-section";
import { RecentJobsMarquee } from "@/components/jobsewa/home/recent-jobs-marquee";
import { HomeJobCard } from "@/components/jobsewa/home/home-job-card";
import { EmployersMarquee } from "@/components/jobsewa/home/employers-marquee";
import { NepalJobsPaginated } from "@/components/jobsewa/home/nepal-jobs-paginated";
import { ThankYouPostedBanner } from "@/components/jobsewa/home/thank-you-posted-banner";
import { FreeJobNeedCard } from "@/components/jobsewa/jobs/free-job-need-card";
import { LocalizedText } from "@/components/jobsewa/localized-text";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [
    { recentJobs, featuredJobs, allNepalJobs, employers, searchSuggestions },
    savedJobIds,
  ] = await Promise.all([getHomePageData(), getSavedJobIdsAction()]);

  const savedJobSet = new Set(savedJobIds);

  return (
    <div className="min-h-screen flex flex-col">
      <main className="flex-1">
        {/* Welcome / Thank You Banner when an Employer just posted a job */}
        <Suspense fallback={null}>
          <ThankYouPostedBanner />
        </Suspense>

        {/* 1. Hero Section with Animated Stats, Search Bar & Browse Tabs */}
        <HeroSection searchSuggestions={searchSuggestions} />

        {/* 2. Right-to-Left Animating Recent Jobs Strip */}
        <RecentJobsMarquee jobs={recentJobs} />

        {/* 2b. Free Job Need Callback Form */}
        <section className="pt-6 sm:pt-10 bg-white">
          <div className="container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <FreeJobNeedCard />
          </div>
        </section>

        {/* 3. Featured Jobs Section */}
        <section className="py-9 sm:py-16 bg-white">
          <div className="container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-end gap-3.5 sm:gap-4 mb-6 sm:mb-10">
              <div>
                <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-gray-900 tracking-tight">
                  <LocalizedText k="jobsPortal.featuredJobs" />
                </h2>
                <p className="text-sm sm:text-base lg:text-lg text-gray-600 mt-1 sm:mt-2">
                  <LocalizedText k="jobsPortal.featuredJobsSub" />
                </p>
              </div>
              <Button
                variant="outline"
                className="w-full sm:w-auto flex gap-2 shrink-0 text-sm sm:text-base font-bold"
                asChild
              >
                <Link href="/jobs/browse">
                  <LocalizedText k="jobsPortal.viewAllJobs" />{" "}
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </Button>
            </div>

            {featuredJobs.length > 0 ? (
              <div className="grid gap-5 sm:gap-6 grid-cols-1 sm:grid-cols-2">
                {featuredJobs.map((job) => (
                  <HomeJobCard
                    key={`featured-${job.id}`}
                    job={job}
                    badgeVariant="featured"
                    isSaved={savedJobSet.has(job.id)}
                  />
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 py-12 px-6 text-center">
                <p className="text-slate-600 font-semibold">
                  <LocalizedText k="jobsPortal.syncingFeatured" />
                </p>
              </div>
            )}
          </div>
        </section>

        {/* 4. Jobs All Over Nepal Section (3 per page with instant pagination) */}
        {allNepalJobs.length > 0 && (
          <section
            id="all-nepal-jobs"
            className="py-9 sm:py-16 bg-slate-50/70 border-t border-slate-200/70"
          >
            <div className="container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="flex flex-col sm:flex-row sm:justify-between sm:items-end gap-3.5 sm:gap-4 mb-6 sm:mb-10">
                <div>
                  <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-gray-900 tracking-tight">
                    <LocalizedText k="jobsPortal.jobsAllNepal" />
                  </h2>
                  <p className="text-sm sm:text-base lg:text-lg text-gray-600 mt-1 sm:mt-2">
                    <LocalizedText k="jobsPortal.jobsAllNepalSub" />
                  </p>
                </div>
                <Button
                  variant="outline"
                  className="w-full sm:w-auto flex gap-2 shrink-0 text-sm sm:text-base font-bold bg-white"
                  asChild
                >
                  <Link href="/jobs/browse">
                    <LocalizedText k="jobsPortal.browseNepalJobs" />{" "}
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </Button>
              </div>

              <NepalJobsPaginated
                jobs={allNepalJobs}
                savedJobIds={savedJobIds}
              />
            </div>
          </section>
        )}

        {/* 5. Right-to-Left Animating Our Employers Strip */}
        <EmployersMarquee employers={employers} />
      </main>
    </div>
  );
}
