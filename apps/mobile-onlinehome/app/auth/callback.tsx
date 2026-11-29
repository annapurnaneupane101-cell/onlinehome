import React, { useEffect } from "react";
import { ActivityIndicator, View } from "react-native";
import { useRouter } from "expo-router";

export default function AuthCallbackRoute() {
  const router = useRouter();
  useEffect(() => {
    const timer = setTimeout(() => router.replace("/(tabs)"), 300);
    return () => clearTimeout(timer);
  }, [router]);

  return (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
      <ActivityIndicator size="large" color="#047857" />
    </View>
  );
}
