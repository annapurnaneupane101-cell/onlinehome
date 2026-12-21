import React from "react";
import { Platform } from "react-native";
import { Tabs, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "@onlinehome/mobile-ui";
import {
  AccountTabIcon,
  JobSewaTopHeader,
  useAndroidBackExitGuard,
  useMobileApp,
} from "@onlinehome/mobile-features";

const JOBSEWA_SECONDARY_TABS = ["/activity", "/hire", "/account"] as const;

export default function JobSewaTabsLayout() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { dict, locale, setLocale, textScale, setTextScale } = useMobileApp();
  useAndroidBackExitGuard(JOBSEWA_SECONDARY_TABS);
  const iconColor = (c: unknown) => (typeof c === "string" ? c : colors.textMuted);

  return (
    <Tabs
      screenOptions={({ route }) => ({
        headerShown: true,
        header: () => (
          <JobSewaTopHeader
            showPostJob={route.name !== "hire"}
            onPostJob={() => router.push("/(tabs)/hire")}
            locale={locale}
            onChangeLocale={(l) => void setLocale(l)}
            textScale={textScale}
            onChangeTextScale={(s) => void setTextScale(s)}
          />
        ),
        tabBarAllowFontScaling: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: "#94a3b8",
        tabBarLabelStyle: {
          fontSize: 11.5,
          fontWeight: "800",
          marginBottom: Platform.OS === "ios" ? 0 : 4,
        },
        tabBarStyle: {
          backgroundColor: "#ffffff",
          borderTopColor: "#e8eef5",
          borderTopWidth: 1,
          height: 62 + Math.max(insets.bottom, 6),
          paddingTop: 6,
          paddingBottom: Math.max(insets.bottom, 6),
          shadowColor: "#0f172a",
          shadowOpacity: 0.06,
          shadowRadius: 12,
          shadowOffset: { width: 0, height: -4 },
          elevation: 8,
        },
      })}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Job Sewa",
          tabBarLabel: dict.nav.browseJobs,
          tabBarIcon: ({ color, focused }) => (
            <Ionicons
              name={focused ? "search" : "search-outline"}
              size={25}
              color={iconColor(color)}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="activity"
        options={{
          title: dict.jobs.myApplications,
          tabBarLabel: dict.jobs.myApplications,
          tabBarIcon: ({ color, focused }) => (
            <Ionicons
              name={focused ? "bookmark" : "bookmark-outline"}
              size={25}
              color={iconColor(color)}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="hire"
        options={{
          title: "Post Job",
          tabBarLabel: "Post Job",
          tabBarIcon: ({ color, focused }) => (
            <Ionicons
              name={focused ? "briefcase" : "briefcase-outline"}
              size={25}
              color={iconColor(color)}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="account"
        options={{
          title: dict.nav.account,
          tabBarLabel: dict.nav.account,
          tabBarIcon: ({ color, focused }) => (
            <AccountTabIcon color={iconColor(color)} focused={focused} />
          ),
        }}
      />
    </Tabs>
  );
}
