import React from "react";
import { useRouter } from "expo-router";
import { JobActivityScreen } from "@onlinehome/mobile-features";

export default function JobSewaHireTab() {
  const router = useRouter();
  return (
    <JobActivityScreen
      initialTab="employer"
      onSelectJob={(jobId) => router.push(`/job/${jobId}`)}
      onRequireLogin={() => router.push("/login")}
    />
  );
}
