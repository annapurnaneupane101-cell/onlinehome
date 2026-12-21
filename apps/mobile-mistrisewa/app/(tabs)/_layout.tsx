import React from "react";
import { Platform } from "react-native";
import { Tabs, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "@onlinehome/mobile-ui";
import {
  AccountTabIcon,
  MistriTopHeader,
  useAndroidBackExitGuard,
  useMobileApp,
} from "@onlinehome/mobile-features";

const MISTRI_SECONDARY_TABS = ["/mistri", "/bookings", "/account"] as const;

export default function MistriSewaTabsLayout() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { dict, locale, setLocale, textScale, setTextScale } = useMobileApp();
  useAndroidBackExitGuard(MISTRI_SECONDARY_TABS);
  const iconColor = (c: unknown) => (typeof c === "string" ? c : colors.textMuted);

  return (
    <Tabs
      screenOptions={({ route }) => ({
        headerShown: true,
        header: () => (
          <MistriTopHeader
            mode={route.name === "mistri" ? "mistri" : "customer"}
            onToggleMode={() => {
              if (route.name === "mistri") {
                router.push("/(tabs)");
              } else {
                router.push("/(tabs)/mistri");
              }
            }}
            locale={locale}
            onChangeLocale={(l) => void setLocale(l)}
            textScale={textScale}
            onChangeTextScale={(s) => void setTextScale(s)}
          />
        ),
        tabBarAllowFontScaling: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: "#78716c",
        tabBarLabelStyle: {
          fontSize: 11.5,
          fontWeight: "800",
          marginBottom: Platform.OS === "ios" ? 0 : 4,
        },
        tabBarStyle: {
          backgroundColor: "#ffffff",
          borderTopColor: "#e5d9d0",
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
          title: dict.mistri.customerMode,
          tabBarLabel: dict.mistri.customerMode,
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
        name="mistri"
        options={{
          title: dict.mistri.mistriMode,
          tabBarLabel: dict.mistri.mistriMode,
          tabBarIcon: ({ color, focused }) => (
            <Ionicons
              name={focused ? "hammer" : "hammer-outline"}
              size={25}
              color={iconColor(color)}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="bookings"
        options={{
          title: locale === "ne" ? "बुकिङ" : "Bookings",
          tabBarLabel: locale === "ne" ? "बुकिङ" : "Bookings",
          tabBarIcon: ({ color, focused }) => (
            <Ionicons
              name={focused ? "receipt" : "receipt-outline"}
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
