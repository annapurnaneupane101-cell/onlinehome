import React, { useEffect } from "react";
import { ActivityIndicator, Text, View } from "react-native";
import * as Linking from "expo-linking";
import { useLocalSearchParams, useRouter } from "expo-router";
import { exchangeOAuthCodeOnce, useMobileApp } from "@onlinehome/mobile-features";

export default function JobSewaAuthCallbackRoute() {
  const { code } = useLocalSearchParams<{ code?: string }>();
  const { supabase, refreshMe } = useMobileApp();
  const router = useRouter();

  useEffect(() => {
    void (async () => {
      try {
        if (code) {
          await exchangeOAuthCodeOnce(supabase, code);
          await refreshMe();
        } else {
          const initialUrl = await Linking.getInitialURL();
          if (initialUrl) {
            const parsed = new URL(initialUrl);
            const urlCode = parsed.searchParams.get("code");
            if (urlCode) {
              await exchangeOAuthCodeOnce(supabase, urlCode);
              await refreshMe();
            } else {
              const hashParams = new URLSearchParams(parsed.hash.replace(/^#/, ""));
              const accessToken = hashParams.get("access_token");
              const refreshToken = hashParams.get("refresh_token");
              if (accessToken && refreshToken) {
                await supabase.auth.setSession({
                  access_token: accessToken,
                  refresh_token: refreshToken,
                });
                await refreshMe();
              }
            }
          }
        }
      } finally {
        router.replace("/(tabs)");
      }
    })();
  }, [code, refreshMe, router, supabase]);

  return (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center", gap: 12 }}>
      <ActivityIndicator size="large" color="#0d3056" />
      <Text style={{ fontWeight: "700", color: "#0f172a" }}>Completing Job Sewa Sign-In...</Text>
    </View>
  );
}
