import React from "react";
import { useRouter } from "expo-router";
import { MistriPartnerScreen } from "@onlinehome/mobile-features";

export default function MistriPartnerTab() {
  const router = useRouter();
  return <MistriPartnerScreen onRequireLogin={() => router.push("/login")} />;
}
