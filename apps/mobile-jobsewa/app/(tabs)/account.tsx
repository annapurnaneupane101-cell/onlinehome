import React from "react";
import { useRouter } from "expo-router";
import { AccountScreen } from "@onlinehome/mobile-features";

export default function JobSewaAccountTab() {
  const router = useRouter();
  return (
    <AccountScreen
      onRequireLogin={() => router.push("/login")}
      showGharbetiToggle={false}
    />
  );
}
