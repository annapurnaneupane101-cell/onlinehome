import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Animated,
  Easing,
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { buildPlatformWhatsAppUrl, PLATFORM_SUPPORT_CONFIG } from "@onlinehome/schemas";
import { useMobileApp } from "../providers/MobileAppProvider";

const CALLER_STORAGE_KEY = "onlinehome_mobile_wa_caller_v1";
const USE_NATIVE_DRIVER = Platform.OS !== "web";

export function FloatingWhatsAppChat({
  bottomOffset = 76,
}: {
  bottomOffset?: number;
}) {
  const insets = useSafeAreaInsets();
  const { appId, api, authMe, dict, locale } = useMobileApp();
  const isJobSewa = appId === "jobsewa_mobile";
  const isMistriSewa = appId === "mistrisewa_mobile";

  const [open, setOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const [nameInput, setNameInput] = useState("");
  const [phoneInput, setPhoneInput] = useState("");
  const [messageInput, setMessageInput] = useState("");
  const [lastSentWaHref, setLastSentWaHref] = useState<string | null>(null);

  // Web-parity pulsing green ping halo + sparkle sweep on WhatsApp icon & "Chat Now" pill
  const pingAnim = useRef(new Animated.Value(0)).current;
  const sparkleSweepAnim = useRef(new Animated.Value(0)).current;
  const badgePulseAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const pingLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pingAnim, {
          toValue: 1,
          duration: 1450,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(pingAnim, {
          toValue: 0,
          duration: 0,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.delay(350),
      ]),
    );

    const sweepLoop = Animated.loop(
      Animated.sequence([
        Animated.delay(900),
        Animated.timing(sparkleSweepAnim, {
          toValue: 1,
          duration: 1150,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(sparkleSweepAnim, {
          toValue: 0,
          duration: 0,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.delay(1100),
      ]),
    );

    const badgePulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(badgePulseAnim, {
          toValue: 1,
          duration: 1200,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(badgePulseAnim, {
          toValue: 0,
          duration: 1200,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]),
    );

    pingLoop.start();
    sweepLoop.start();
    badgePulseLoop.start();

    return () => {
      pingLoop.stop();
      sweepLoop.stop();
      badgePulseLoop.stop();
    };
  }, [badgePulseAnim, pingAnim, sparkleSweepAnim]);

  const pingScale = pingAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.58],
  });
  const pingOpacity = pingAnim.interpolate({
    inputRange: [0, 0.25, 1],
    outputRange: [0.55, 0.42, 0],
  });
  const fabScale = badgePulseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.05],
  });
  const iconSweepX = sparkleSweepAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-58, 72],
  });
  const pillSweepX = sparkleSweepAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-68, 92],
  });
  const sparkleStarOpacity = badgePulseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.5, 1],
  });

  useEffect(() => {
    if (!open) return;
    let active = true;
    void AsyncStorage.getItem(CALLER_STORAGE_KEY)
      .then((raw) => {
        if (!active) return;
        let cachedName = "";
        let cachedPhone = "";
        if (raw) {
          try {
            const parsed = JSON.parse(raw) as { name?: string; phoneNumber?: string };
            cachedName = (parsed.name || "").trim();
            cachedPhone = (parsed.phoneNumber || "").trim();
          } catch {
            // ignore corrupt storage
          }
        }
        setNameInput((prev) => prev || authMe?.fullName || cachedName);
        setPhoneInput((prev) => prev || authMe?.phone || cachedPhone);
      })
      .catch(() => null);
    return () => {
      active = false;
    };
  }, [authMe?.fullName, authMe?.phone, open]);

  const brandGreeting = isJobSewa
    ? "Hello Job Sewa,"
    : isMistriSewa
      ? "Namaste Mistri Sewa,"
      : "Hello OnlineHome,";
  const directWaUrl = buildPlatformWhatsAppUrl(
    isJobSewa
      ? "Hello Job Sewa, I have a query"
      : isMistriSewa
        ? "Namaste Mistri Sewa, I need help"
        : "Hello OnlineHome, I have a query",
  );

  const openExternal = async (url: string) => {
    try {
      await Linking.openURL(url);
    } catch {
      Alert.alert("Unable to open link", url);
    }
  };

  const handleSend = async () => {
    if (sending) return;
    const cleanName = nameInput.trim();
    const cleanPhone = phoneInput.trim();
    const cleanMessage = messageInput.trim();
    const digitsOnly = cleanPhone.replace(/\D/g, "");

    if (cleanName.length < 2) {
      Alert.alert(dict.support.yourName, "Please enter your full name.");
      return;
    }
    if (digitsOnly.length < 7 || digitsOnly.length > 15) {
      Alert.alert(dict.support.yourPhone, "Please enter a valid phone / WhatsApp number.");
      return;
    }
    if (!cleanMessage) {
      Alert.alert(dict.support.yourMessage, "Please write a message first.");
      return;
    }

    const fullWhatsAppText = [
      brandGreeting,
      `Name: ${cleanName}`,
      `Phone: ${cleanPhone}`,
      `Message: ${cleanMessage}`,
    ].join("\n");

    const waUrl = buildPlatformWhatsAppUrl(fullWhatsAppText);
    setLastSentWaHref(waUrl);

    void AsyncStorage.setItem(
      CALLER_STORAGE_KEY,
      JSON.stringify({ name: cleanName, phoneNumber: cleanPhone }),
    ).catch(() => null);

    setSending(true);
    try {
      // Save lead to Supabase via unified Hono API (non-fatal if offline)
      await api.support
        .submitWhatsAppLead({
          name: cleanName,
          phoneNumber: cleanPhone,
          message: cleanMessage,
          source: isJobSewa
            ? "jobsewa_mobile_chat_now"
            : isMistriSewa
              ? "mistrisewa_mobile_chat_now"
              : "onlinehome_mobile_chat_now",
        })
        .catch(() => null);
      setMessageInput("");
    } finally {
      setSending(false);
    }

    await openExternal(waUrl);
  };

  const officeAddress =
    locale === "ne" ? PLATFORM_SUPPORT_CONFIG.addressNe : PLATFORM_SUPPORT_CONFIG.addressEn;

  return (
    <>
      {!open && (
        <View
          pointerEvents="box-none"
          style={[
            styles.floatingContainer,
            { bottom: Math.max(insets.bottom, 6) + bottomOffset },
          ]}
        >
          <Pressable
            onPress={() => {
              setLastSentWaHref(null);
              setOpen(true);
            }}
            accessibilityRole="button"
            accessibilityLabel={dict.support.chatNow}
            style={({ pressed }) => [
              styles.fabWrapper,
              pressed && { transform: [{ scale: 0.94 }] },
            ]}
          >
            <Animated.View
              style={[
                styles.fabCircleWrap,
                { transform: [{ scale: fabScale }] },
              ]}
            >
              {/* Expanding translucent green ping ring (exact web animate-ping parity) */}
              <Animated.View
                pointerEvents="none"
                style={[
                  styles.fabPingRing,
                  {
                    opacity: pingOpacity,
                    transform: [{ scale: pingScale }],
                  },
                ]}
              />
              <View style={styles.fabCircle}>
                {/* Diagonal sparkle shimmer across WhatsApp icon */}
                <Animated.View
                  pointerEvents="none"
                  style={[
                    styles.fabShimmerBeam,
                    {
                      transform: [
                        { translateX: iconSweepX },
                        { rotate: "22deg" },
                      ],
                    },
                  ]}
                />
                <Ionicons name="logo-whatsapp" size={28} color="#ffffff" />
              </View>
              {/* Tiny twinkling sparkle dot on top-right of WhatsApp circle */}
              <Animated.View
                pointerEvents="none"
                style={[
                  styles.sparkleBadge,
                  { opacity: sparkleStarOpacity },
                ]}
              >
                <Ionicons name="sparkles" size={11} color="#fef08a" />
              </Animated.View>
            </Animated.View>

            <Animated.View
              style={[
                styles.chatNowPill,
                { transform: [{ scale: fabScale }] },
              ]}
            >
              <Animated.View
                pointerEvents="none"
                style={[
                  styles.pillShimmerBeam,
                  {
                    transform: [
                      { translateX: pillSweepX },
                      { rotate: "22deg" },
                    ],
                  },
                ]}
              />
              <Text allowFontScaling={false} style={styles.chatNowText}>
                {dict.support.chatNow}
              </Text>
            </Animated.View>
          </Pressable>
        </View>
      )}

      <Modal
        visible={open}
        transparent
        animationType="slide"
        onRequestClose={() => setOpen(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={styles.modalBackdrop}
        >
          <Pressable style={styles.dismissArea} onPress={() => setOpen(false)} />
          <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 16) }]}>
            {/* Header */}
            <View style={styles.sheetHeader}>
              <View style={styles.headerLeft}>
                <View style={styles.headerAvatar}>
                  <Ionicons name="logo-whatsapp" size={22} color="#ffffff" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.headerTitle} numberOfLines={1}>
                    {isJobSewa
                      ? dict.support.jobsewaDesk
                      : isMistriSewa
                        ? locale === "ne"
                          ? "मिस्त्री सेवा सहायता डेस्क"
                          : "Mistri Sewa Support Desk"
                        : dict.support.onlinehomeDesk}
                  </Text>
                  <Text style={styles.headerSub} numberOfLines={1}>
                    ● {dict.support.whatsappSupport} ({PLATFORM_SUPPORT_CONFIG.primaryPhone})
                  </Text>
                </View>
              </View>
              <Pressable
                onPress={() => setOpen(false)}
                accessibilityRole="button"
                accessibilityLabel="Close support modal"
                style={styles.closeBtn}
              >
                <Text style={styles.closeBtnText}>✕</Text>
              </Pressable>
            </View>

            <ScrollView
              contentContainerStyle={styles.sheetBody}
              keyboardShouldPersistTaps="handled"
            >
              {/* Instant 1-Tap Action Bar */}
              <View style={styles.quickActionRow}>
                <Pressable
                  onPress={() => void openExternal(directWaUrl)}
                  style={[styles.quickBtn, { backgroundColor: "#25D366" }]}
                >
                  <Text style={styles.quickBtnText}>💬 {dict.support.directWhatsapp}</Text>
                </Pressable>
                <Pressable
                  onPress={() =>
                    void openExternal(`tel:${PLATFORM_SUPPORT_CONFIG.primaryPhone}`)
                  }
                  style={[styles.quickBtn, { backgroundColor: "#0d3056" }]}
                >
                  <Text style={styles.quickBtnText}>📞 {dict.support.callNow}</Text>
                </Pressable>
              </View>

              {/* Office Welcome + Map Navigation Card */}
              <View style={styles.welcomeCard}>
                <Text style={styles.welcomeText}>
                  {isJobSewa
                    ? dict.support.welcomeJobSewa
                    : isMistriSewa
                      ? locale === "ne"
                        ? "नमस्ते! मिस्त्री सेवामा स्वागत छ। मर्मत सेवा वा मिस्त्री दर्तासम्बन्धी कुनै सहयोग चाहिएमा तल मेसेज लेख्नुहोस् वा कलंकी अफिस सम्पर्क गर्नुहोस्:"
                        : "Namaste! Welcome to Mistri Sewa. Write below for quick repair dispatch or Mistri signup support from our Kalanki office:"
                      : dict.support.welcomeOnlineHome}
                </Text>
                <Pressable
                  onPress={() => void openExternal(PLATFORM_SUPPORT_CONFIG.mapNavigateUrl)}
                  style={styles.officeBox}
                >
                  <Text style={styles.officeAddress}>📍 {officeAddress}</Text>
                  <Text style={styles.officeMapLink}>
                    🧭 {dict.support.navigateOffice} ↗
                  </Text>
                </Pressable>
              </View>

              {lastSentWaHref ? (
                <View style={styles.sentBanner}>
                  <Text style={styles.sentTitle}>✓ {dict.support.savedOpeningWhatsapp}</Text>
                  <Pressable
                    onPress={() => void openExternal(lastSentWaHref)}
                    style={styles.sentOpenBtn}
                  >
                    <Text style={styles.sentOpenBtnText}>
                      💬 {dict.support.openWhatsappNow}
                    </Text>
                  </Pressable>
                </View>
              ) : null}

              {/* 1-Step WhatsApp Message Form */}
              <View style={styles.formCard}>
                <Text style={styles.label}>{dict.support.yourName}</Text>
                <TextInput
                  value={nameInput}
                  onChangeText={setNameInput}
                  placeholder={dict.support.namePlaceholder}
                  placeholderTextColor="#94a3b8"
                  style={styles.input}
                />

                <Text style={styles.label}>{dict.support.yourPhone}</Text>
                <TextInput
                  value={phoneInput}
                  onChangeText={setPhoneInput}
                  placeholder={dict.support.phonePlaceholder}
                  placeholderTextColor="#94a3b8"
                  keyboardType="phone-pad"
                  style={styles.input}
                />

                <Text style={styles.label}>{dict.support.yourMessage}</Text>
                <TextInput
                  value={messageInput}
                  onChangeText={setMessageInput}
                  placeholder={
                    isJobSewa
                      ? dict.support.messagePlaceholderJobSewa
                      : isMistriSewa
                        ? locale === "ne"
                          ? "पाइप, बिजुली, एसी वा मिस्त्री दर्ताबारे लेख्नुहोस्..."
                          : "Ask about home repairs, Mistri dispatch or signup..."
                        : dict.support.messagePlaceholderOnlineHome
                  }
                  placeholderTextColor="#94a3b8"
                  multiline
                  numberOfLines={3}
                  textAlignVertical="top"
                  style={[styles.input, styles.textArea]}
                />

                <Pressable
                  onPress={() => void handleSend()}
                  disabled={sending}
                  style={[styles.submitBtn, sending && { opacity: 0.7 }]}
                >
                  {sending ? (
                    <ActivityIndicator color="#ffffff" size="small" />
                  ) : (
                    <Text style={styles.submitBtnText}>
                      💬 {dict.support.sendOnWhatsapp} ({PLATFORM_SUPPORT_CONFIG.primaryPhoneDisplay})
                    </Text>
                  )}
                </Pressable>
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  floatingContainer: {
    position: "absolute",
    right: 12,
    zIndex: 9999,
    elevation: 24,
  },
  fabWrapper: {
    alignItems: "center",
  },
  fabCircleWrap: {
    width: 54,
    height: 54,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  fabPingRing: {
    position: "absolute",
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: "#25D366",
  },
  fabCircle: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: "#25D366",
    borderWidth: 2,
    borderColor: "#ffffff",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    shadowColor: "#25D366",
    shadowOpacity: 0.45,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 10,
  },
  fabShimmerBeam: {
    position: "absolute",
    top: -12,
    bottom: -12,
    width: 18,
    backgroundColor: "rgba(255, 255, 255, 0.36)",
  },
  sparkleBadge: {
    position: "absolute",
    top: -2,
    right: -2,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: "#0d3056",
    borderWidth: 1.5,
    borderColor: "#ffffff",
    alignItems: "center",
    justifyContent: "center",
    elevation: 12,
  },
  chatNowPill: {
    marginTop: 4,
    backgroundColor: "#0d3056",
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.92)",
    paddingHorizontal: 9,
    paddingVertical: 2.5,
    overflow: "hidden",
    elevation: 6,
  },
  pillShimmerBeam: {
    position: "absolute",
    top: -8,
    bottom: -8,
    width: 16,
    backgroundColor: "rgba(254, 240, 138, 0.36)",
  },
  chatNowText: {
    color: "#ffffff",
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 0.3,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(2, 6, 23, 0.62)",
    justifyContent: "flex-end",
  },
  dismissArea: {
    flex: 1,
  },
  sheet: {
    backgroundColor: "#efeae2",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: "88%",
    overflow: "hidden",
  },
  sheetHeader: {
    backgroundColor: "#075E54",
    paddingHorizontal: 16,
    paddingVertical: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flex: 1,
  },
  headerAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#25D366",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.3)",
  },
  headerTitle: {
    color: "#ffffff",
    fontSize: 15,
    fontWeight: "900",
  },
  headerSub: {
    color: "#d1fae5",
    fontSize: 11,
    marginTop: 2,
    fontWeight: "600",
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "rgba(255,255,255,0.16)",
    alignItems: "center",
    justifyContent: "center",
  },
  closeBtnText: {
    color: "#ffffff",
    fontSize: 15,
    fontWeight: "800",
  },
  sheetBody: {
    padding: 14,
    gap: 12,
  },
  quickActionRow: {
    flexDirection: "row",
    gap: 8,
  },
  quickBtn: {
    flex: 1,
    borderRadius: 12,
    paddingVertical: 11,
    paddingHorizontal: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  quickBtnText: {
    color: "#ffffff",
    fontSize: 12,
    fontWeight: "800",
  },
  welcomeCard: {
    backgroundColor: "#ffffff",
    borderRadius: 16,
    padding: 13,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    gap: 10,
  },
  welcomeText: {
    color: "#1e293b",
    fontSize: 13,
    lineHeight: 19,
  },
  officeBox: {
    backgroundColor: "#f8fafc",
    borderRadius: 12,
    padding: 10,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    gap: 4,
  },
  officeAddress: {
    color: "#0f172a",
    fontSize: 12,
    fontWeight: "700",
  },
  officeMapLink: {
    color: "#047857",
    fontSize: 12,
    fontWeight: "800",
    textDecorationLine: "underline",
  },
  sentBanner: {
    backgroundColor: "#ecfdf5",
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: "#a7f3d0",
    gap: 8,
  },
  sentTitle: {
    color: "#065f46",
    fontSize: 12,
    fontWeight: "800",
  },
  sentOpenBtn: {
    backgroundColor: "#25D366",
    borderRadius: 10,
    paddingVertical: 9,
    alignItems: "center",
  },
  sentOpenBtnText: {
    color: "#ffffff",
    fontSize: 12,
    fontWeight: "800",
  },
  formCard: {
    backgroundColor: "#ffffff",
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },
  label: {
    color: "#334155",
    fontSize: 12,
    fontWeight: "800",
    marginBottom: 5,
    marginTop: 8,
  },
  input: {
    backgroundColor: "#f8fafc",
    borderWidth: 1,
    borderColor: "#cbd5e1",
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: "#0f172a",
  },
  textArea: {
    minHeight: 74,
  },
  submitBtn: {
    marginTop: 14,
    backgroundColor: "#25D366",
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: "center",
    justifyContent: "center",
  },
  submitBtnText: {
    color: "#ffffff",
    fontSize: 13,
    fontWeight: "900",
  },
});
