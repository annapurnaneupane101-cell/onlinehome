import React from "react";
import { useLocalSearchParams, useRouter } from "expo-router";
import { JobDetailScreen } from "@onlinehome/mobile-features";

export default function OnlineHomeJobDetailRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  return (
    <JobDetailScreen
      jobId={Number(id)}
      onRequireLogin={() => router.push("/login")}
      onBack={() => router.back()}
    />
  );
}
