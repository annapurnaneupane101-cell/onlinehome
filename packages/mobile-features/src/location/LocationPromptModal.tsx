import React, { useState } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { Button, Card, Field, useTheme } from "@onlinehome/mobile-ui";
import { NEPAL_QUICK_AREAS, type UserLocationSnapshot } from "@onlinehome/schemas";
import type { Dictionary, Locale } from "@onlinehome/i18n";

export function LocationPromptModal({
  visible,
  locale,
  dict,
  currentLocation,
  detecting,
  errorMsg,
  onRequestGps,
  onSelectManual,
  onClose,
}: {
  visible: boolean;
  locale: Locale;
  dict: Dictionary;
  currentLocation: UserLocationSnapshot | null;
  detecting: boolean;
  errorMsg: string | null;
  onRequestGps: () => Promise<boolean>;
  onSelectManual: (loc: {
    areaName: string;
    fullAddress: string;
    city?: string | null;
    latitude: number;
    longitude: number;
  }) => Promise<void>;
  onClose: () => void;
}) {
  const { colors, brandTitle, fs, lh, ico } = useTheme();
  const [customArea, setCustomArea] = useState("");
  const [savingManual, setSavingManual] = useState(false);

  const handleUseGps = async () => {
    const ok = await onRequestGps();
    if (ok) onClose();
  };

  const handlePickPreset = async (preset: (typeof NEPAL_QUICK_AREAS)[number]) => {
    setSavingManual(true);
    try {
      const label = locale === "ne" ? preset.labelNe : preset.labelEn;
      await onSelectManual({
        areaName: label,
        fullAddress: preset.labelEn,
        city: preset.city,
        latitude: preset.latitude,
        longitude: preset.longitude,
      });
      onClose();
    } finally {
      setSavingManual(false);
    }
  };

  const handleSaveCustom = async () => {
    const trimmed = customArea.trim();
    if (trimmed.length < 2) return;
    setSavingManual(true);
    try {
      await onSelectManual({
        areaName: trimmed,
        fullAddress: trimmed,
        city: "Kathmandu",
        latitude: 27.7172,
        longitude: 85.324,
      });
      setCustomArea("");
      onClose();
    } finally {
      setSavingManual(false);
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <SafeAreaView style={[styles.wrap, { backgroundColor: colors.background }]}>
        <View
          style={[
            styles.topBar,
            { backgroundColor: colors.surface, borderBottomColor: colors.border },
          ]}
        >
          <View style={styles.topLeft}>
            <Ionicons name="location" size={ico(20)} color={colors.primary} />
            <Text style={[styles.topTitle, { color: colors.text, fontSize: fs(15.5) }]}>
              {dict.location.promptTitle}
            </Text>
          </View>
          <Pressable
            onPress={onClose}
            hitSlop={8}
            style={[styles.closeBtn, { backgroundColor: colors.surfaceMuted }]}
            accessibilityLabel="Close"
          >
            <Ionicons name="close" size={ico(20)} color={colors.text} />
          </Pressable>
        </View>

        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <ScrollView
            contentContainerStyle={styles.scroll}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <View style={[styles.heroIcon, { backgroundColor: colors.primarySoft }]}>
              <Ionicons name="navigate" size={ico(30)} color={colors.primary} />
            </View>
            <Text
              style={[
                styles.brandLabel,
                { color: colors.primary, fontSize: fs(12.5) },
              ]}
            >
              {brandTitle}
            </Text>
            <Text
              style={[
                styles.title,
                { color: colors.text, fontSize: fs(22), lineHeight: lh(22, 1.25) },
              ]}
            >
              {dict.location.promptTitle}
            </Text>
            <Text
              style={[
                styles.subtitle,
                { color: colors.textMuted, fontSize: fs(14), lineHeight: lh(14, 1.45) },
              ]}
            >
              {dict.location.promptSubtitle}
            </Text>

            {currentLocation ? (
              <View
                style={[
                  styles.currentPill,
                  { backgroundColor: colors.primarySoft, borderColor: colors.primary },
                ]}
              >
                <Ionicons name="checkmark-circle" size={ico(18)} color={colors.primary} />
                <Text
                  style={{
                    color: colors.primary,
                    fontSize: fs(13.5),
                    fontWeight: "800",
                    flex: 1,
                  }}
                  numberOfLines={1}
                >
                  {dict.location.currentLocation}: {currentLocation.areaName}
                </Text>
              </View>
            ) : null}

            <Card style={{ gap: 10 }}>
              <Button
                title={detecting ? dict.location.detecting : dict.location.useExact}
                icon="locate"
                loading={detecting}
                disabled={detecting || savingManual}
                onPress={() => void handleUseGps()}
              />

              {errorMsg ? (
                <View style={styles.errorBox}>
                  <Ionicons name="information-circle" size={ico(18)} color="#b45309" />
                  <Text style={[styles.errorText, { fontSize: fs(13) }]}>{errorMsg}</Text>
                </View>
              ) : null}
            </Card>

            <Text
              style={[
                styles.sectionLabel,
                { color: colors.text, fontSize: fs(14.5) },
              ]}
            >
              {dict.location.popularAreas}
            </Text>

            <View style={styles.chipWrap}>
              {NEPAL_QUICK_AREAS.map((preset) => {
                const label = locale === "ne" ? preset.labelNe : preset.labelEn;
                const active = currentLocation?.areaName === label;
                return (
                  <Pressable
                    key={preset.labelEn}
                    disabled={savingManual || detecting}
                    onPress={() => void handlePickPreset(preset)}
                    style={({ pressed }) => [
                      styles.areaChip,
                      {
                        backgroundColor: active ? colors.primarySoft : colors.surface,
                        borderColor: active ? colors.primary : colors.border,
                        opacity: pressed ? 0.85 : 1,
                      },
                    ]}
                  >
                    <Ionicons
                      name="location-outline"
                      size={ico(14)}
                      color={active ? colors.primary : colors.textMuted}
                    />
                    <Text
                      style={{
                        color: active ? colors.primary : colors.text,
                        fontSize: fs(13),
                        fontWeight: "700",
                      }}
                    >
                      {label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Card style={{ gap: 10, marginTop: 14 }}>
              <Field
                label={dict.location.chooseManually}
                icon="search-outline"
                value={customArea}
                onChangeText={setCustomArea}
                placeholder={dict.location.customPlaceholder}
              />
              <Button
                title={dict.location.saveArea}
                variant="outline"
                icon="checkmark-outline"
                disabled={customArea.trim().length < 2 || savingManual || detecting}
                loading={savingManual}
                onPress={() => void handleSaveCustom()}
              />
            </Card>

            <Pressable onPress={onClose} style={styles.skipBtn} hitSlop={8}>
              <Text style={[styles.skipText, { color: colors.textMuted, fontSize: fs(13.5) }]}>
                {dict.location.skipForNow}
              </Text>
            </Pressable>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1 },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  topLeft: { flexDirection: "row", alignItems: "center", gap: 8, flex: 1 },
  topTitle: { fontWeight: "900" },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
  },
  scroll: { padding: 18, paddingBottom: 42 },
  heroIcon: {
    width: 60,
    height: 60,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
    marginBottom: 10,
  },
  brandLabel: {
    fontWeight: "900",
    textTransform: "uppercase",
    letterSpacing: 0.7,
    textAlign: "center",
    marginBottom: 4,
  },
  title: { fontWeight: "900", textAlign: "center", letterSpacing: -0.3 },
  subtitle: { textAlign: "center", marginTop: 6, marginBottom: 16 },
  currentPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    marginBottom: 12,
  },
  errorBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#fffbeb",
    borderColor: "#fde68a",
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  errorText: { color: "#92400e", fontWeight: "600", flex: 1 },
  sectionLabel: { fontWeight: "900", marginTop: 18, marginBottom: 10 },
  chipWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  areaChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 999,
    borderWidth: 1,
  },
  skipBtn: { marginTop: 18, alignSelf: "center", paddingVertical: 8, paddingHorizontal: 14 },
  skipText: { fontWeight: "700", textDecorationLine: "underline" },
});
