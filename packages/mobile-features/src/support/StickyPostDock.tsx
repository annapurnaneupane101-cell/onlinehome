import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

export type StickyPostDockMode = "both" | "property" | "jobs";

export interface StickyPostDockProps {
  mode: StickyPostDockMode;
  onPostProperty?: () => void;
  onPostJobs?: () => void;
}

/**
 * Sticky thumb-zone bottom Post Dock for Expo mobile screens (sits directly above the bottom tab bar).
 * Labels ("Post Property" / "Post Jobs") are permanently locked in English.
 */
export function StickyPostDock({
  mode,
  onPostProperty,
  onPostJobs,
}: StickyPostDockProps) {
  return (
    <View style={styles.dock} pointerEvents="box-none">
      <View style={styles.dockBar}>
        {mode === "both" ? (
          <View style={styles.twinRow}>
            <Pressable
              onPress={onPostProperty}
              accessibilityRole="button"
              accessibilityLabel="Post Property"
              style={({ pressed }) => [
                styles.twinBtn,
                styles.propertyBtn,
                pressed && styles.pressed,
              ]}
            >
              <View style={styles.iconWrapEmerald}>
                <Ionicons name="add" size={20} color="#ffffff" />
              </View>
              <View style={styles.textCol}>
                <Text allowFontScaling={false} style={styles.topEmerald}>
                  Post
                </Text>
                <Text allowFontScaling={false} style={styles.bottomWhite}>
                  Property
                </Text>
              </View>
            </Pressable>

            <Pressable
              onPress={onPostJobs}
              accessibilityRole="button"
              accessibilityLabel="Post Job"
              style={({ pressed }) => [
                styles.twinBtn,
                styles.jobsNavyBtn,
                pressed && styles.pressed,
              ]}
            >
              <View style={styles.iconWrapAmber}>
                <Ionicons name="briefcase" size={18} color="#fcd34d" />
              </View>
              <View style={styles.textCol}>
                <Text allowFontScaling={false} style={styles.topGold}>
                  Post
                </Text>
                <Text allowFontScaling={false} style={styles.bottomWhite}>
                  Job
                </Text>
              </View>
            </Pressable>
          </View>
        ) : mode === "property" ? (
          <Pressable
            onPress={onPostProperty}
            accessibilityRole="button"
            accessibilityLabel="Post Property"
            style={({ pressed }) => [
              styles.singleBtn,
              styles.propertyBtn,
              pressed && styles.pressed,
            ]}
          >
            <Ionicons name="add-circle" size={21} color="#ffffff" />
            <Text allowFontScaling={false} style={styles.singleBtnText}>
              Post Property
            </Text>
          </Pressable>
        ) : (
          <Pressable
            onPress={onPostJobs}
            accessibilityRole="button"
            accessibilityLabel="Post Job"
            style={({ pressed }) => [
              styles.singleBtn,
              styles.jobsCrimsonBtn,
              pressed && styles.pressed,
            ]}
          >
            <Ionicons name="add-circle" size={21} color="#ffffff" />
            <Text allowFontScaling={false} style={styles.singleBtnText}>
              Post Job
            </Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  dock: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 40,
    elevation: 12,
  },
  dockBar: {
    backgroundColor: "rgba(255, 255, 255, 0.97)",
    borderTopWidth: 1,
    borderTopColor: "#e2e8f0",
    paddingHorizontal: 12,
    paddingVertical: 8,
    shadowColor: "#0f172a",
    shadowOpacity: 0.12,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: -4 },
  },
  twinRow: {
    flexDirection: "row",
    gap: 10,
  },
  twinBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    minHeight: 50,
    borderRadius: 13,
    paddingHorizontal: 10,
    paddingVertical: 7,
    gap: 9,
    shadowColor: "#000000",
    shadowOpacity: 0.16,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  singleBtn: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    minHeight: 48,
    borderRadius: 13,
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 8,
    shadowColor: "#000000",
    shadowOpacity: 0.18,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  propertyBtn: {
    backgroundColor: "#047857",
    borderWidth: 1,
    borderColor: "#34d399",
  },
  jobsNavyBtn: {
    backgroundColor: "#0d3056",
    borderWidth: 1,
    borderColor: "#fbbf24",
  },
  jobsCrimsonBtn: {
    backgroundColor: "#d62633",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.35)",
  },
  iconWrapEmerald: {
    width: 32,
    height: 32,
    borderRadius: 9,
    backgroundColor: "rgba(255,255,255,0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  iconWrapAmber: {
    width: 32,
    height: 32,
    borderRadius: 9,
    backgroundColor: "rgba(251,191,36,0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  textCol: {
    flexShrink: 1,
    justifyContent: "center",
  },
  topEmerald: {
    color: "#d1fae5",
    fontSize: 11.5,
    fontWeight: "800",
    lineHeight: 13,
  },
  topGold: {
    color: "#fde68a",
    fontSize: 11.5,
    fontWeight: "800",
    lineHeight: 13,
  },
  bottomWhite: {
    color: "#ffffff",
    fontSize: 14.5,
    fontWeight: "900",
    lineHeight: 17,
    letterSpacing: -0.2,
  },
  singleBtnText: {
    color: "#ffffff",
    fontSize: 15.5,
    fontWeight: "900",
    letterSpacing: 0.2,
  },
  pressed: {
    opacity: 0.9,
    transform: [{ scale: 0.98 }],
  },
});
