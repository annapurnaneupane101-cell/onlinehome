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
import { isValidContactPhone, normalizeContactPhone } from "@onlinehome/schemas";
import type { Dictionary } from "@onlinehome/i18n";

export function MandatoryPhoneModal({
  visible,
  fullName,
  email,
  dict,
  onSave,
  onSignOut,
}: {
  visible: boolean;
  fullName?: string;
  email?: string;
  dict: Dictionary;
  onSave: (normalizedPhone: string) => Promise<void>;
  onSignOut: () => Promise<void>;
}) {
  const { colors, brandTitle, fs, lh, ico } = useTheme();
  const [phone, setPhone] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setErrorMsg(null);
    if (!isValidContactPhone(phone)) {
      setErrorMsg(dict.auth.phoneInvalid);
      return;
    }
    const normalized = normalizeContactPhone(phone);
    setSaving(true);
    try {
      await onSave(normalized);
      setPhone("");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not save phone number. Try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={() => {
        // Mandatory step: user must save a phone number or sign out.
      }}
    >
      <SafeAreaView style={[styles.wrap, { backgroundColor: colors.background }]}>
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <ScrollView
            contentContainerStyle={styles.scroll}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <View style={[styles.iconBadge, { backgroundColor: colors.primarySoft }]}>
              <Ionicons name="call" size={ico(30)} color={colors.primary} />
            </View>

            <Text
              style={[
                styles.brandTag,
                { color: colors.primary, fontSize: fs(13) },
              ]}
            >
              {brandTitle}
            </Text>

            <Text
              style={[
                styles.title,
                { color: colors.text, fontSize: fs(24), lineHeight: lh(24, 1.25) },
              ]}
            >
              {dict.auth.phoneRequiredTitle}
            </Text>
            <Text
              style={[
                styles.subtitle,
                { color: colors.textMuted, fontSize: fs(14.5), lineHeight: lh(14.5, 1.45) },
              ]}
            >
              {dict.auth.phoneRequiredSubtitle}
            </Text>

            {(fullName || email) ? (
              <View
                style={[
                  styles.accountPill,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <Ionicons name="person-circle-outline" size={ico(20)} color={colors.primary} />
                <View style={{ flex: 1 }}>
                  {fullName ? (
                    <Text
                      style={{ color: colors.text, fontSize: fs(14), fontWeight: "800" }}
                      numberOfLines={1}
                    >
                      {fullName}
                    </Text>
                  ) : null}
                  {email ? (
                    <Text
                      style={{ color: colors.textMuted, fontSize: fs(12.5) }}
                      numberOfLines={1}
                    >
                      {email}
                    </Text>
                  ) : null}
                </View>
              </View>
            ) : null}

            <Card style={styles.card}>
              <Field
                label={dict.auth.contactPhoneRequired}
                icon="call-outline"
                value={phone}
                onChangeText={(val) => {
                  setPhone(val);
                  if (errorMsg) setErrorMsg(null);
                }}
                keyboardType="phone-pad"
                placeholder={dict.auth.phonePlaceholder}
                autoFocus
              />

              {errorMsg ? (
                <View style={styles.errorBox}>
                  <Ionicons name="alert-circle" size={ico(16)} color="#b91c1c" />
                  <Text style={[styles.errorText, { fontSize: fs(13) }]}>{errorMsg}</Text>
                </View>
              ) : null}

              <Button
                title={dict.auth.phoneSave}
                icon="checkmark-circle-outline"
                loading={saving}
                disabled={saving}
                onPress={() => void handleSave()}
              />
            </Card>

            <Pressable
              onPress={() => void onSignOut()}
              disabled={saving}
              style={styles.signOutBtn}
              hitSlop={10}
            >
              <Text style={[styles.signOutText, { color: colors.textMuted, fontSize: fs(13.5) }]}>
                {dict.auth.switchAccount}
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
  scroll: {
    flexGrow: 1,
    justifyContent: "center",
    padding: 20,
    paddingBottom: 40,
  },
  iconBadge: {
    width: 64,
    height: 64,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
    marginBottom: 14,
  },
  brandTag: {
    fontWeight: "900",
    textAlign: "center",
    textTransform: "uppercase",
    letterSpacing: 0.8,
    marginBottom: 6,
  },
  title: {
    fontWeight: "900",
    textAlign: "center",
    letterSpacing: -0.3,
  },
  subtitle: {
    textAlign: "center",
    marginTop: 8,
    marginBottom: 18,
  },
  accountPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 14,
  },
  card: { gap: 12 },
  errorBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#fef2f2",
    borderColor: "#fecaca",
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  errorText: {
    color: "#b91c1c",
    fontWeight: "700",
    flex: 1,
  },
  signOutBtn: {
    marginTop: 18,
    alignSelf: "center",
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  signOutText: {
    fontWeight: "700",
    textDecorationLine: "underline",
  },
});
