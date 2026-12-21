import React from "react";
import { useRouter } from "expo-router";
import { MistriCustomerHomeScreen } from "@onlinehome/mobile-features";

export default function MistriCustomerTab() {
  const router = useRouter();
  return (
    <MistriCustomerHomeScreen
      onSwitchToMistri={() => router.push("/(tabs)/mistri")}
    />
  );
}
