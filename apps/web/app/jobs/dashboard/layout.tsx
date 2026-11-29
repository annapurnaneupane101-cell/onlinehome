import ApplicantSidebar from "@/components/jobsewa/applicants/applicant-sidebar";
import { getCurrentUser } from "@/actions/auth";
import { jobRedirect } from "@/lib/jobsewa/routes-server";
import React from "react";

export default async function DashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const user = await getCurrentUser();

  if (!user) return await jobRedirect("/jobs/login");

  if (user.role !== "applicant") return await jobRedirect("/jobs/employer-dashboard");

  return (
    <div className="flex flex-col lg:flex-row min-h-[calc(100vh-4rem)] bg-background">
      <ApplicantSidebar />
      <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full">
        {children}
      </main>
    </div>
  );
}
