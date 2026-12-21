import React, { useEffect } from "react";
import { Pressable, Text, View } from "react-native";
import { Stack, usePathname, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import * as SplashScreen from "expo-splash-screen";
import Constants from "expo-constants";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { jobsewaTheme } from "@onlinehome/mobile-ui";
import { MobileAppProvider, useMobileApp } from "@onlinehome/mobile-features";

void SplashScreen.preventAutoHideAsync().catch(() => null);

class RootErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { error: Error | null }
> {
  state: { error: Error | null } = { error: null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch() {
    void SplashScreen.hideAsync().catch(() => null);
  }

  render() {
    if (this.state.error) {
      return (
        <View
          style={{
            flex: 1,
            backgroundColor: "#0d3056",
            alignItems: "center",
            justifyContent: "center",
            padding: 24,
            gap: 12,
          }}
        >
          <Text style={{ color: "#ffffff", fontSize: 20, fontWeight: "900", textAlign: "center" }}>
            Job Sewa
          </Text>
          <Text style={{ color: "#dbeafe", fontSize: 14, textAlign: "center" }}>
            Something went wrong while loading this screen.
          </Text>
          <Pressable
            onPress={() => this.setState({ error: null })}
            style={{
              backgroundColor: "#fbbf24",
              paddingHorizontal: 22,
              paddingVertical: 11,
              borderRadius: 12,
              marginTop: 6,
            }}
          >
            <Text style={{ color: "#0d3056", fontSize: 15, fontWeight: "900" }}>Try Again</Text>
          </Pressable>
        </View>
      );
    }
    return this.props.children;
  }
}

const extra = (Constants.expoConfig?.extra ?? {}) as {
  apiBaseUrl?: string;
  supabaseUrl?: string;
  supabaseAnonKey?: string;
};

function SplashAutoHider() {
  const { loadingAuth } = useMobileApp();

  useEffect(() => {
    if (!loadingAuth) {
      void SplashScreen.hideAsync().catch(() => null);
    }
  }, [loadingAuth]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void SplashScreen.hideAsync().catch(() => null);
    }, 2500);
    return () => clearTimeout(timer);
  }, []);

  return null;
}

function getWhatsAppBottomOffset(pathname: string): number {
  if (
    pathname === "/" ||
    pathname === "/activity" ||
    pathname === "/hire" ||
    pathname === "/account"
  ) {
    return 76;
  }
  return 18;
}

export default function JobSewaRootLayout() {
  const router = useRouter();
  const pathname = usePathname() || "/";
  const whatsappBottomOffset = getWhatsAppBottomOffset(pathname);

  return (
    <RootErrorBoundary>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <SafeAreaProvider>
          <MobileAppProvider
            appId="jobsewa_mobile"
            scheme="jobsewa"
            theme={jobsewaTheme}
            locationMode="coarse"
            whatsappBottomOffset={whatsappBottomOffset}
            onNotificationJobTap={(jobId) => router.push(`/job/${jobId}`)}
            apiBaseUrl={
              process.env.EXPO_PUBLIC_JOBSEWA_API_URL ||
              process.env.EXPO_PUBLIC_API_BASE_URL ||
              extra.apiBaseUrl ||
              "https://www.jobsewa.org"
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
            <SplashAutoHider />
            <StatusBar style="light" />
            <Stack screenOptions={{ headerShown: false }}>
              <Stack.Screen name="(tabs)" />
              <Stack.Screen name="login" options={{ presentation: "modal" }} />
              <Stack.Screen name="auth/callback" />
              <Stack.Screen
                name="job/[id]"
                options={{
                  headerShown: true,
                  title: "Job Vacancy",
                  headerStyle: { backgroundColor: "#0d3056" },
                  headerTintColor: "#ffffff",
                  headerTitleStyle: { fontWeight: "900" },
                }}
              />
              <Stack.Screen name="jobs/[id]" />
              <Stack.Screen name="jobs/index" />
            </Stack>
          </MobileAppProvider>
        </SafeAreaProvider>
      </GestureHandlerRootView>
    </RootErrorBoundary>
  );
}
