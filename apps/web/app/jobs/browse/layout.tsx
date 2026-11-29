import ApplicantSidebar from "@/components/jobsewa/applicants/applicant-sidebar";
import { getCurrentUser } from "@/actions/auth";

export default async function JobsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  const isApplicant = user?.role === "applicant";

  if (isApplicant) {
    return (
      <div className="flex flex-col lg:flex-row min-h-[calc(100vh-4rem)]">
        <ApplicantSidebar />
        <main className="flex-1 min-w-0 bg-gray-50/30">{children}</main>
      </div>
    );
  }

  return (
    <main className="bg-gray-50/30 min-h-[calc(100vh-4rem)]">{children}</main>
  );
}
