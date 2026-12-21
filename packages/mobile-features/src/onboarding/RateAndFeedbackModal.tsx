import React, { useEffect, useState } from "react";
import {
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import type { Dictionary, Locale } from "@onlinehome/i18n";
import { buildPlatformWhatsAppUrl } from "@onlinehome/schemas";
import { Button, useTheme } from "@onlinehome/mobile-ui";

export function getPlayStoreUrl(
  appId: "onlinehome_mobile" | "jobsewa_mobile" | "mistrisewa_mobile",
) {
  const pkg =
    appId === "mistrisewa_mobile"
      ? "np.com.mistrisewa.app"
      : appId === "jobsewa_mobile"
        ? "org.jobsewa.app"
        : "com.org.onlinehome";
  return {
    marketUrl: `market://details?id=${pkg}`,
    webUrl: `https://play.google.com/store/apps/details?id=${pkg}`,
  };
}

export async function openPlayStoreRating(
  appId: "onlinehome_mobile" | "jobsewa_mobile" | "mistrisewa_mobile",
) {
  const { marketUrl, webUrl } = getPlayStoreUrl(appId);
  try {
    if (Platform.OS === "android") {
      const canOpenMarket = await Linking.canOpenURL(marketUrl);
      if (canOpenMarket) {
        await Linking.openURL(marketUrl);
        return;
      }
    }
    await Linking.openURL(webUrl);
  } catch {
    await Linking.openURL(webUrl).catch(() => null);
  }
}

export function RateAndFeedbackModal({
  visible,
  appId,
  locale,
  dict,
  userName,
  userEmail,
  userPhone,
  onClose,
}: {
  visible: boolean;
  appId: "onlinehome_mobile" | "jobsewa_mobile" | "mistrisewa_mobile";
  locale: Locale;
  dict: Dictionary;
  userName?: string | null;
  userEmail?: string | null;
  userPhone?: string | null;
  onClose: () => void;
}) {
  const { colors, fs, lh, ico } = useTheme();
  const [stars, setStars] = useState(5);
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (visible) {
      setStars(5);
      setMessage("");
      setSubmitted(false);
    }
  }, [visible]);

  const appLabel =
    appId === "mistrisewa_mobile"
      ? "Mistri Sewa"
      : appId === "jobsewa_mobile"
        ? "Job Sewa"
        : "Online Home";

  const handleSendFeedback = async () => {
    const trimmed = message.trim();
    const text = [
      `${appLabel} App Feedback (${stars}/5 stars)`,
      userName ? `Name: ${userName}` : null,
      userPhone ? `Phone: ${userPhone}` : null,
      userEmail ? `Email: ${userEmail}` : null,
      trimmed ? `Feedback: ${trimmed}` : "General positive feedback",
    ]
      .filter(Boolean)
      .join("\n");

    setSubmitted(true);
    await Linking.openURL(buildPlatformWhatsAppUrl(text)).catch(() => null);
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.backdrop}
      >
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.text, fontSize: fs(19), fontWeight: "900" }}>
                {dict.feedback.modalTitle}
              </Text>
              <Text style={{ color: colors.textMuted, fontSize: fs(13), marginTop: 2 }}>
                {dict.feedback.modalSubtitle}
              </Text>
            </View>
            <Pressable onPress={onClose} hitSlop={10} style={{ padding: 4 }}>
              <Ionicons name="close" size={ico(22)} color={colors.textMuted} />
            </Pressable>
          </View>

          {submitted ? (
            <View style={{ alignItems: "center", paddingVertical: 14, gap: 10 }}>
              <View style={[styles.doneCircle, { backgroundColor: colors.primarySoft }]}>
                <Ionicons name="heart" size={ico(34)} color={colors.primary} />
              </View>
              <Text style={{ color: colors.text, fontSize: fs(17), fontWeight: "900", textAlign: "center" }}>
                {dict.feedback.sentTitle}
              </Text>
              <Text
                style={{
                  color: colors.textMuted,
                  fontSize: fs(13.5),
                  lineHeight: lh(13.5, 1.45),
                  textAlign: "center",
                }}
              >
                {dict.feedback.sentSubtitle}
              </Text>
              <Button
                title={dict.feedback.rateNow}
                icon="star"
                onPress={() => {
                  void openPlayStoreRating(appId);
                  onClose();
                }}
                style={{ width: "100%", marginTop: 6 }}
              />
              <Button
                title={dict.common.cancel}
                variant="ghost"
                onPress={onClose}
                style={{ width: "100%" }}
              />
            </View>
          ) : (
            <View style={{ gap: 14 }}>
              <View style={{ alignItems: "center", gap: 8 }}>
                <Text style={{ color: colors.text, fontSize: fs(14), fontWeight: "800" }}>
                  {dict.feedback.starsLabel}
                </Text>
                <View style={styles.starsRow}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Pressable key={n} onPress={() => setStars(n)} hitSlop={6}>
                      <Ionicons
                        name={n <= stars ? "star" : "star-outline"}
                        size={ico(34)}
                        color={n <= stars ? "#f59e0b" : colors.border}
                      />
                    </Pressable>
                  ))}
                </View>
              </View>

              {stars >= 4 ? (
                <Button
                  title={dict.feedback.rateNow}
                  icon="logo-google-playstore"
                  onPress={() => {
                    void openPlayStoreRating(appId);
                    onClose();
                  }}
                />
              ) : null}

              <TextInput
                value={message}
                onChangeText={setMessage}
                multiline
                numberOfLines={4}
                textAlignVertical="top"
                placeholder={dict.feedback.messagePlaceholder}
                placeholderTextColor={colors.textMuted}
                style={[
                  styles.textarea,
                  {
                    color: colors.text,
                    borderColor: colors.border,
                    backgroundColor: colors.background,
                    fontSize: fs(14),
                  },
                ]}
              />

              <Button
                title={
                  locale === "ne"
                    ? `${dict.feedback.submit} (WhatsApp)`
                    : `${dict.feedback.submit} via WhatsApp`
                }
                icon="send-outline"
                variant={stars >= 4 ? "outline" : "primary"}
                onPress={() => void handleSendFeedback()}
              />
            </View>
          )}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.62)",
    justifyContent: "center",
    paddingHorizontal: 18,
  },
  card: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 20,
    gap: 14,
  },
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
  },
  starsRow: {
    flexDirection: "row",
    gap: 10,
  },
  textarea: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
    minHeight: 96,
  },
  doneCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    alignItems: "center",
    justifyContent: "center",
  },
});
