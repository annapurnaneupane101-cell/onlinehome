import React from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Button, useTheme } from "@onlinehome/mobile-ui";
import type { Dictionary } from "@onlinehome/i18n";
import type { UserLocationSnapshot } from "@onlinehome/schemas";

export function CityChangeModal({
  visible,
  dict,
  candidate,
  distanceKm,
  onConfirm,
  onKeepCurrent,
}: {
  visible: boolean;
  dict: Dictionary;
  candidate: UserLocationSnapshot | null;
  distanceKm: number;
  onConfirm: () => void;
  onKeepCurrent: () => void;
}) {
  const { colors, fs, lh, ico } = useTheme();
  if (!candidate) return null;

  const nextCityLabel = candidate.city || candidate.areaName;
  const subtitle = dict.location.cityMovedSubtitle.replace("{city}", nextCityLabel);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onKeepCurrent}
    >
      <View style={styles.backdrop}>
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={styles.headerRow}>
            <View style={[styles.iconWrap, { backgroundColor: colors.primarySoft }]}>
              <Ionicons name="navigate" size={ico(22)} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.title, { color: colors.text, fontSize: fs(17) }]}>
                {dict.location.cityMovedTitle}
              </Text>
              {distanceKm > 0 ? (
                <Text
                  style={{
                    color: colors.primary,
                    fontSize: fs(12),
                    fontWeight: "800",
                    marginTop: 2,
                  }}
                >
                  ~{distanceKm} km · {nextCityLabel}
                </Text>
              ) : null}
            </View>
            <Pressable
              onPress={onKeepCurrent}
              hitSlop={8}
              style={[styles.closeBtn, { backgroundColor: colors.surfaceMuted }]}
              accessibilityLabel="Close"
            >
              <Ionicons name="close" size={ico(18)} color={colors.text} />
            </Pressable>
          </View>

          <Text
            style={[
              styles.subtitle,
              { color: colors.textMuted, fontSize: fs(14), lineHeight: lh(14, 1.45) },
            ]}
          >
            {subtitle}
          </Text>

          <View style={styles.actions}>
            <Button
              title={dict.location.updateToNewCity}
              icon="locate"
              onPress={onConfirm}
            />
            <Button
              title={dict.location.keepSavedArea}
              variant="outline"
              onPress={onKeepCurrent}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.55)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  card: {
    width: "100%",
    maxWidth: 400,
    borderRadius: 22,
    borderWidth: 1,
    padding: 18,
    gap: 14,
    shadowColor: "#0f172a",
    shadowOpacity: 0.2,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 10,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontWeight: "900",
    letterSpacing: -0.2,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  subtitle: {
    fontWeight: "600",
  },
  actions: {
    gap: 8,
  },
});
