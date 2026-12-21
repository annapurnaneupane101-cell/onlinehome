import React from "react";
import { useRouter } from "expo-router";
import { MistriBookingsScreen } from "@onlinehome/mobile-features";

export default function MistriBookingsTab() {
  const router = useRouter();
  return <MistriBookingsScreen onRequireLogin={() => router.push("/login")} />;
}
