import React from "react";
import { Stack, usePathname } from "expo-router";
import { StatusBar } from "expo-status-bar";
import Constants from "expo-constants";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { onlinehomeTheme } from "@onlinehome/mobile-ui";
import { MobileAppProvider } from "@onlinehome/mobile-features";

const extra = (Constants.expoConfig?.extra ?? {}) as {
  apiBaseUrl?: string;
  supabaseUrl?: string;
  supabaseAnonKey?: string;
};

function getWhatsAppBottomOffset(pathname: string): number {
  // Home & Properties tabs show both the bottom tab bar (~62px) and Sticky Post Dock (~68px)
  if (pathname === "/" || pathname === "/properties") {
    return 146;
  }
  // Jobs (Post Job moved to top header), Services & Account tabs show only the bottom tab bar
  if (pathname === "/jobs" || pathname === "/services" || pathname === "/account") {
    return 76;
  }
  // Stack pages (Property Details, Job Details, Add/Request forms, Login) have no bottom tab bar
  return 18;
}

export default function RootLayout() {
  const pathname = usePathname() || "/";
  const whatsappBottomOffset = getWhatsAppBottomOffset(pathname);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <MobileAppProvider
          appId="onlinehome_mobile"
          scheme="onlinehome"
          theme={onlinehomeTheme}
          whatsappBottomOffset={whatsappBottomOffset}
          apiBaseUrl={
            process.env.EXPO_PUBLIC_API_BASE_URL ||
            extra.apiBaseUrl ||
            "https://onlinehome.com.np"
          }
          supabaseUrl={
            process.env.EXPO_PUBLIC_SUPABASE_URL ||
            extra.supabaseUrl ||
            "https://edprxvdtxhpeoxztcmon.supabase.co"
          }
          supabaseAnonKey={
            process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || extra.supabaseAnonKey || ""
          }
        >
          <StatusBar style="dark" />
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="login" options={{ presentation: "modal" }} />
            <Stack.Screen name="auth/callback" />
            <Stack.Screen
              name="property/[id]"
              options={{ headerShown: true, title: "Property Details" }}
            />
            <Stack.Screen
              name="property/add"
              options={{ headerShown: true, title: "Post Property Free" }}
            />
            <Stack.Screen
              name="property/request"
              options={{ headerShown: true, title: "Request Room / Home" }}
            />
            <Stack.Screen
              name="job/[id]"
              options={{ headerShown: true, title: "Job Details" }}
            />
          </Stack>
        </MobileAppProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
