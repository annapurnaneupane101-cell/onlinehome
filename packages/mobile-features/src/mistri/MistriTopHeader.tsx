import React from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LocaleToggle, TextScaleButton, type TextScaleKey } from "@onlinehome/mobile-ui";
import type { Locale } from "@onlinehome/i18n";

export function MistriTopHeader({
  mode,
  onToggleMode,
  locale,
  onChangeLocale,
  textScale,
  onChangeTextScale,
}: {
  mode: "customer" | "mistri";
  onToggleMode: () => void;
  locale: Locale;
  onChangeLocale: (next: Locale) => void;
  textScale: TextScaleKey;
  onChangeTextScale: (next: TextScaleKey) => void;
}) {
  const insets = useSafeAreaInsets();
  const isNe = locale === "ne";

  return (
    <View
      style={[
        styles.headerWrap,
        {
          backgroundColor: mode === "mistri" ? "#0f2744" : "#c2410c",
          borderBottomColor: mode === "mistri" ? "#1e3a5f" : "#9a3412",
          paddingTop: Math.max(insets.top, Platform.OS === "web" ? 8 : 6),
        },
      ]}
    >
      <View style={styles.headerRow}>
        {/* Left: Brand Title */}
        <View style={styles.leftSlot}>
          <Ionicons name="construct" size={18} color="#fef3c7" />
          <Text allowFontScaling={false} numberOfLines={1} style={styles.brandText}>
            {isNe ? "मिस्त्री सेवा" : "Mistri Sewa"}
          </Text>
        </View>

        {/* Center: 1-Tap Customer <-> Mistri Mode Switcher (inDrive-style) */}
        <Pressable
          onPress={onToggleMode}
          accessibilityRole="button"
          hitSlop={6}
          style={({ pressed }) => [
            styles.modePill,
            {
              backgroundColor: mode === "mistri" ? "#ea580c" : "#0f2744",
              opacity: pressed ? 0.88 : 1,
            },
          ]}
        >
          <Ionicons
            name={mode === "mistri" ? "home-outline" : "hammer-outline"}
            size={13}
            color="#ffffff"
          />
          <Text allowFontScaling={false} numberOfLines={1} style={styles.modeText}>
            {mode === "mistri"
              ? isNe
                ? "घरधनी मोड"
                : "Customer"
              : isNe
                ? "मिस्त्री मोड"
                : "Mistri Mode"}
          </Text>
        </Pressable>

        {/* Right: Aa Text Sizer + NE/EN Language Switch */}
        <View style={styles.rightSlot}>
          <TextScaleButton
            textScale={textScale}
            locale={locale}
            variant="dark"
            compact
            onChange={onChangeTextScale}
          />
          <LocaleToggle
            locale={locale}
            variant="dark"
            compact
            onChange={onChangeLocale}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  headerWrap: {
    borderBottomWidth: 1,
    paddingBottom: 9,
    paddingHorizontal: 10,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: 40,
    gap: 6,
  },
  leftSlot: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    flexShrink: 1,
  },
  brandText: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "900",
    letterSpacing: -0.2,
  },
  modePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1.2,
    borderColor: "rgba(255,255,255,0.45)",
  },
  modeText: {
    color: "#ffffff",
    fontSize: 11.5,
    fontWeight: "900",
  },
  rightSlot: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
});
