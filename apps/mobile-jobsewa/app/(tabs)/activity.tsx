import React from "react";
import { useRouter } from "expo-router";
import { JobActivityScreen } from "@onlinehome/mobile-features";

export default function JobSewaActivityTab() {
  const router = useRouter();
  return (
    <JobActivityScreen
      initialTab="applied"
      onSelectJob={(jobId) => router.push(`/job/${jobId}`)}
      onRequireLogin={() => router.push("/login")}
    />
  );
}
