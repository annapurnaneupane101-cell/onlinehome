import React from "react";
import { Platform, View } from "react-native";
import { Tabs, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LocaleToggle, TextScaleButton, useTheme } from "@onlinehome/mobile-ui";
import { AccountTabIcon, JobSewaTopHeader, useMobileApp } from "@onlinehome/mobile-features";

export default function OnlineHomeTabsLayout() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { dict, locale, setLocale, textScale, setTextScale } = useMobileApp();
  const iconColor = (c: unknown) => (typeof c === "string" ? c : colors.textMuted);

  return (
    <Tabs
      screenOptions={{
        headerShown: true,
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
        headerStyle: {
          backgroundColor: "#ffffff",
          elevation: 0,
          shadowOpacity: 0,
          borderBottomWidth: 1,
          borderBottomColor: "#edf2f7",
        },
        headerTitleStyle: {
          fontWeight: "900",
          fontSize: 19,
          color: "#065f46",
        },
        headerRight: () => (
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginRight: 12 }}>
            <TextScaleButton
              textScale={textScale}
              locale={locale}
              onChange={(s) => void setTextScale(s)}
            />
            <LocaleToggle locale={locale} onChange={(l) => void setLocale(l)} />
          </View>
        ),
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: dict.brand.onlinehome,
          tabBarLabel: dict.nav.home,
          tabBarIcon: ({ color, focused }) => (
            <Ionicons
              name={focused ? "home" : "home-outline"}
              size={25}
              color={iconColor(color)}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="properties"
        options={{
          title: dict.nav.properties,
          tabBarLabel: dict.nav.properties,
          tabBarIcon: ({ color, focused }) => (
            <Ionicons
              name={focused ? "business" : "business-outline"}
              size={25}
              color={iconColor(color)}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="services"
        options={{
          title: dict.nav.maintenance,
          tabBarLabel: locale === "ne" ? "मर्मत" : "Services",
          tabBarIcon: ({ color, focused }) => (
            <Ionicons
              name={focused ? "construct" : "construct-outline"}
              size={25}
              color={iconColor(color)}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="jobs"
        options={{
          title: "Job Sewa",
          tabBarLabel: dict.nav.jobs,
          header: () => (
            <JobSewaTopHeader
              showPostJob
              onPostJob={() =>
                router.push(`/(tabs)/jobs?tab=employer&post=${Date.now()}`)
              }
              locale={locale}
              onChangeLocale={(l) => void setLocale(l)}
              textScale={textScale}
              onChangeTextScale={(s) => void setTextScale(s)}
            />
          ),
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
