import React from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "@onlinehome/mobile-ui";
import { useMobileApp } from "../providers/MobileAppProvider";

/**
 * Compact location chip/bar displaying the user's current detected/selected area.
 * Tapping opens the LocationPromptModal to refresh exact GPS or switch area.
 */
export function LocationBar({ compact = false }: { compact?: boolean }) {
  const { colors, fs, ico } = useTheme();
  const { userLocation, detectingLocation, dict, openLocationModal } = useMobileApp();

  return (
    <Pressable
      onPress={openLocationModal}
      style={({ pressed }) => [
        styles.bar,
        compact && styles.barCompact,
        {
          backgroundColor: colors.surface,
          borderColor: userLocation ? colors.border : colors.primary,
          opacity: pressed ? 0.88 : 1,
        },
      ]}
    >
      <View style={[styles.iconCircle, { backgroundColor: colors.primarySoft }]}>
        {detectingLocation ? (
          <ActivityIndicator size="small" color={colors.primary} />
        ) : (
          <Ionicons
            name={userLocation?.source === "gps" ? "locate" : "location"}
            size={ico(16)}
            color={colors.primary}
          />
        )}
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text
          style={{
            color: colors.textMuted,
            fontSize: fs(11),
            fontWeight: "700",
          }}
          numberOfLines={1}
        >
          {dict.location.currentLocation}
        </Text>
        <Text
          style={{
            color: colors.text,
            fontSize: fs(13.5),
            fontWeight: "800",
          }}
          numberOfLines={1}
        >
          {detectingLocation
            ? dict.location.detecting
            : userLocation?.areaName || dict.location.setLocation}
        </Text>
      </View>
      <View style={[styles.actionPill, { backgroundColor: colors.primarySoft }]}>
        <Text style={{ color: colors.primary, fontSize: fs(12), fontWeight: "800" }}>
          {userLocation ? dict.location.changeLocation : dict.location.useExact.split(" ")[0]}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 12,
  },
  barCompact: {
    paddingVertical: 8,
    marginBottom: 10,
  },
  iconCircle: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  actionPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
});
