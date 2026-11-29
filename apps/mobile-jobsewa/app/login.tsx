import React from "react";
import { useRouter } from "expo-router";
import { AuthScreen } from "@onlinehome/mobile-features";

export default function JobSewaLoginRoute() {
  const router = useRouter();
  return <AuthScreen onSuccess={() => router.replace("/(tabs)")} />;
}
