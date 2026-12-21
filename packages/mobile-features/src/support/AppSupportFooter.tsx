import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Linking,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { buildPlatformWhatsAppUrl, PLATFORM_SUPPORT_CONFIG } from "@onlinehome/schemas";
import { useMobileApp } from "../providers/MobileAppProvider";

export function AppSupportFooter() {
  const { appId, api, dict, openWebTool } = useMobileApp();
  const isJobSewa = appId === "jobsewa_mobile";
  const isMistriSewa = appId === "mistrisewa_mobile";

  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [statusTone, setStatusTone] = useState<"ok" | "err">("ok");

  const whatsappHref = buildPlatformWhatsAppUrl(
    isJobSewa
      ? "Hello Job Sewa, I have a query"
      : isMistriSewa
        ? "Namaste Mistri Sewa, I need help"
        : "Hello OnlineHome, I have a query",
  );

  const openUrl = async (url: string) => {
    try {
      await Linking.openURL(url);
    } catch {
      Alert.alert("Unable to open link", url);
    }
  };

  const handleSubscribe = async () => {
    const clean = email.trim().toLowerCase();
    if (!clean || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
      setStatusTone("err");
      setStatusMessage(dict.footer.newsletterError);
      return;
    }
    setSubmitting(true);
    setStatusMessage(null);
    try {
      const res = await api.support.subscribeNewsletter({ email: clean });
      setStatusTone("ok");
      setStatusMessage(
        res.data.alreadySubscribed
          ? dict.footer.newsletterAlready
          : dict.footer.newsletterSuccess,
      );
      if (!res.data.alreadySubscribed) {
        setEmail("");
      }
    } catch {
      setStatusTone("err");
      setStatusMessage("Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const legalLinks = [
    { label: dict.footer.aboutUs, path: "/about" },
    ...(!isJobSewa && !isMistriSewa ? [{ label: dict.footer.ourServices, path: "/our-services" }] : []),
    { label: dict.footer.faq, path: "/faq" },
    { label: dict.footer.privacyPolicy, path: "/privacy-policy" },
    { label: dict.footer.dataDeletion, path: "/data-deletion-policy" },
  ];

  const year = new Date().getFullYear();

  return (
    <View style={styles.container}>
      {/* Dominant WhatsApp Instant Support Banner */}
      <Pressable
        onPress={() => void openUrl(whatsappHref)}
        style={styles.waBanner}
      >
        <View style={styles.waBadgeRow}>
          <View style={styles.pulseDot} />
          <Text style={styles.waBadgeText}>{dict.footer.instantSupportBadge}</Text>
        </View>
        <Text style={styles.waHeadline}>{dict.footer.instantSupportHeadline}</Text>
        <View style={styles.waCtaButton}>
          <Text style={styles.waCtaText}>💬 {dict.footer.instantSupportCta}</Text>
        </View>
      </Pressable>

      {/* Signature Free Course in Youtube Highlight Card */}
      <Pressable
        onPress={() => void openUrl(PLATFORM_SUPPORT_CONFIG.youtubeCourseUrl)}
        style={styles.youtubeCard}
      >
        <View style={styles.ytBadge}>
          <Text style={styles.ytBadgeText}>▶ {dict.footer.freeCourseBadge}</Text>
        </View>
        <Text style={styles.ytTitle}>{dict.footer.freeCourseTitle}</Text>
        <Text style={styles.ytSubtitle}>{dict.footer.freeCourseSubtitle}</Text>
        <View style={styles.ytCtaBtn}>
          <Text style={styles.ytCtaText}>▶ {dict.footer.freeCourseCta} ↗</Text>
        </View>
      </Pressable>

      {/* No Upfront Form Charge Trust Badge — ALWAYS Nepali */}
      <View style={styles.trustPill}>
        <Text style={styles.trustText}>शुरुमा फर्म चार्ज नलाग्ने विकल्प पनि उपलब्ध छ</Text>
      </View>

      {/* Newsletter Box: Stay Updated with Latest Jobs & Properties */}
      <View style={styles.newsletterBox}>
        <Text style={styles.newsletterTitle}>{dict.footer.newsletterTitle}</Text>
        <View style={styles.newsletterRow}>
          <TextInput
            value={email}
            onChangeText={setEmail}
            placeholder={dict.footer.newsletterPlaceholder}
            placeholderTextColor="#94a3b8"
            keyboardType="email-address"
            autoCapitalize="none"
            style={styles.newsletterInput}
          />
          <Pressable
            onPress={() => void handleSubscribe()}
            disabled={submitting}
            style={styles.newsletterBtn}
          >
            {submitting ? (
              <ActivityIndicator size="small" color="#ffffff" />
            ) : (
              <Text style={styles.newsletterBtnText}>{dict.footer.newsletterSubscribe}</Text>
            )}
          </Pressable>
        </View>
        {statusMessage ? (
          <Text
            style={[
              styles.statusText,
              { color: statusTone === "ok" ? "#6ee7b7" : "#fca5a5" },
            ]}
          >
            {statusMessage}
          </Text>
        ) : null}
      </View>

      {/* Follow Us — Genuine Brand Links */}
      <View style={styles.sectionBlock}>
        <Text style={styles.sectionLabel}>{dict.footer.followUs}</Text>
        <View style={styles.socialRow}>
          <Pressable
            onPress={() => void openUrl(whatsappHref)}
            style={[styles.socialPill, { backgroundColor: "#25D366" }]}
          >
            <Text style={styles.socialPillText}>WhatsApp</Text>
          </Pressable>
          <Pressable
            onPress={() => void openUrl(PLATFORM_SUPPORT_CONFIG.facebookUrl)}
            style={[styles.socialPill, { backgroundColor: "#1877F2" }]}
          >
            <Text style={styles.socialPillText}>Facebook</Text>
          </Pressable>
          <Pressable
            onPress={() => void openUrl(PLATFORM_SUPPORT_CONFIG.instagramUrl)}
            style={[styles.socialPill, { backgroundColor: "#E1306C" }]}
          >
            <Text style={styles.socialPillText}>Instagram</Text>
          </Pressable>
          <Pressable
            onPress={() => void openUrl(PLATFORM_SUPPORT_CONFIG.youtubeCourseUrl)}
            style={[styles.socialPill, { backgroundColor: "#FF0000" }]}
          >
            <Text style={styles.socialPillText}>YouTube</Text>
          </Pressable>
          <Pressable
            onPress={() =>
              void openUrl(
                `mailto:${isJobSewa ? PLATFORM_SUPPORT_CONFIG.jobsewaEmail : PLATFORM_SUPPORT_CONFIG.email}`,
              )
            }
            style={[styles.socialPill, { backgroundColor: "#0d3056" }]}
          >
            <Text style={styles.socialPillText}>
              {isJobSewa ? PLATFORM_SUPPORT_CONFIG.jobsewaEmail : PLATFORM_SUPPORT_CONFIG.email}
            </Text>
          </Pressable>
        </View>
      </View>

      {/* Kalanki Office Tap-to-Navigate Map Card */}
      <Pressable
        onPress={() => void openUrl(PLATFORM_SUPPORT_CONFIG.mapNavigateUrl)}
        style={styles.mapCard}
      >
        <Text style={styles.sectionLabel}>
          📍 {isJobSewa
            ? dict.footer.findUsJobSewa
            : isMistriSewa
              ? "Find Us — Mistri Sewa (Kalanki Office)"
              : dict.footer.findUsOnlineHome}
        </Text>
        <Text style={styles.mapAddress}>{dict.footer.officeAddress}</Text>
        <View style={styles.mapBtn}>
          <Text style={styles.mapBtnText}>🧭 {dict.footer.tapMapNavigate} ↗</Text>
        </View>
      </Pressable>

      {/* Genuine OnlineHome Quick Links (Smart Hybrid in-app WebView) */}
      <View style={styles.linksWrap}>
        {legalLinks.map((item) => (
          <Pressable
            key={item.path}
            onPress={() => openWebTool({ path: item.path, title: item.label })}
            style={styles.linkChip}
          >
            <Text style={styles.linkChipText}>{item.label}</Text>
          </Pressable>
        ))}
      </View>

      {/* Bottom Copyright + Developer Pill — ALWAYS English (except OnlineHome tagline) */}
      <View style={styles.bottomBar}>
        {!isJobSewa && !isMistriSewa ? (
          <Text style={styles.brandTagline}>
            OnlineHome Nepal — बर्षौं बर्षको बलियो सम्बन्ध
          </Text>
        ) : isMistriSewa ? (
          <Text style={styles.brandTagline}>
            मिस्त्री सेवा (Mistri Sewa) — नेपालभरको भरपर्दो घर मर्मत सेवा
          </Text>
        ) : null}
        <Text style={styles.copyright}>
          © {year} {isJobSewa ? "Job Sewa" : isMistriSewa ? "Mistri Sewa · onlinehome.com.np" : "onlinehome.com.np"} · All rights reserved.
        </Text>
        <Pressable
          onPress={() => void openUrl(PLATFORM_SUPPORT_CONFIG.developerGithubUrl)}
          style={styles.devPill}
        >
          <Text style={styles.devPillText}>
            Created with ❤️ by{" "}
            <Text style={styles.devName}>Ashok Neupane</Text> ↗
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: 22,
    borderRadius: 24,
    backgroundColor: "#080d18",
    padding: 16,
    gap: 14,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
  },
  waBanner: {
    borderRadius: 18,
    backgroundColor: "rgba(37, 211, 102, 0.14)",
    borderWidth: 1,
    borderColor: "rgba(37, 211, 102, 0.4)",
    padding: 16,
    alignItems: "center",
    gap: 8,
  },
  waBadgeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(37, 211, 102, 0.22)",
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
  },
  pulseDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: "#25D366",
  },
  waBadgeText: {
    color: "#4ade80",
    fontSize: 11,
    fontWeight: "800",
  },
  waHeadline: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "900",
    textAlign: "center",
  },
  waCtaButton: {
    marginTop: 4,
    width: "100%",
    backgroundColor: "#046c2a",
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    alignItems: "center",
  },
  waCtaText: {
    color: "#ffffff",
    fontSize: 13,
    fontWeight: "900",
  },
  youtubeCard: {
    borderRadius: 18,
    backgroundColor: "rgba(239, 68, 68, 0.14)",
    borderWidth: 1,
    borderColor: "rgba(239, 68, 68, 0.42)",
    padding: 15,
    gap: 6,
  },
  ytBadge: {
    alignSelf: "flex-start",
    backgroundColor: "rgba(239, 68, 68, 0.26)",
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
  },
  ytBadgeText: {
    color: "#fca5a5",
    fontSize: 11,
    fontWeight: "800",
  },
  ytTitle: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "900",
  },
  ytSubtitle: {
    color: "#cbd5e1",
    fontSize: 12,
    lineHeight: 18,
  },
  ytCtaBtn: {
    marginTop: 6,
    backgroundColor: "#dc2626",
    borderRadius: 11,
    paddingVertical: 10,
    alignItems: "center",
  },
  ytCtaText: {
    color: "#ffffff",
    fontSize: 13,
    fontWeight: "800",
  },
  trustPill: {
    borderRadius: 14,
    backgroundColor: "rgba(20, 184, 166, 0.14)",
    borderWidth: 1,
    borderColor: "rgba(45, 212, 191, 0.35)",
    paddingVertical: 11,
    paddingHorizontal: 14,
    alignItems: "center",
  },
  trustText: {
    color: "#5eead4",
    fontSize: 13,
    fontWeight: "800",
    textAlign: "center",
  },
  newsletterBox: {
    borderRadius: 16,
    backgroundColor: "rgba(255,255,255,0.05)",
    borderWidth: 1,
    borderColor: "rgba(45, 212, 191, 0.25)",
    padding: 13,
    gap: 8,
  },
  newsletterTitle: {
    color: "#e2e8f0",
    fontSize: 13,
    fontWeight: "800",
  },
  newsletterRow: {
    flexDirection: "row",
    gap: 8,
  },
  newsletterInput: {
    flex: 1,
    backgroundColor: "rgba(255,255,255,0.08)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.16)",
    borderRadius: 10,
    paddingHorizontal: 11,
    paddingVertical: 9,
    color: "#ffffff",
    fontSize: 13,
  },
  newsletterBtn: {
    backgroundColor: "#0d9488",
    borderRadius: 10,
    paddingHorizontal: 14,
    justifyContent: "center",
    alignItems: "center",
  },
  newsletterBtnText: {
    color: "#ffffff",
    fontSize: 12,
    fontWeight: "800",
  },
  statusText: {
    fontSize: 12,
    fontWeight: "700",
  },
  sectionBlock: {
    gap: 8,
  },
  sectionLabel: {
    color: "#94a3b8",
    fontSize: 11,
    fontWeight: "800",
    textTransform: "uppercase",
    letterSpacing: 0.8,
  },
  socialRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  socialPill: {
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  socialPillText: {
    color: "#ffffff",
    fontSize: 12,
    fontWeight: "800",
  },
  mapCard: {
    borderRadius: 16,
    backgroundColor: "rgba(255,255,255,0.05)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.14)",
    padding: 13,
    gap: 6,
  },
  mapAddress: {
    color: "#e2e8f0",
    fontSize: 13,
    fontWeight: "700",
  },
  mapBtn: {
    marginTop: 4,
    alignSelf: "flex-start",
    backgroundColor: "#0d3056",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.22)",
    borderRadius: 999,
    paddingHorizontal: 13,
    paddingVertical: 7,
  },
  mapBtnText: {
    color: "#ffffff",
    fontSize: 12,
    fontWeight: "800",
  },
  linksWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  linkChip: {
    backgroundColor: "rgba(255,255,255,0.06)",
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
  },
  linkChipText: {
    color: "#cbd5e1",
    fontSize: 12,
    fontWeight: "700",
  },
  bottomBar: {
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.1)",
    paddingTop: 12,
    alignItems: "center",
    gap: 8,
  },
  brandTagline: {
    color: "#5eead4",
    fontSize: 12,
    fontWeight: "700",
    textAlign: "center",
  },
  copyright: {
    color: "#94a3b8",
    fontSize: 11,
    textAlign: "center",
  },
  devPill: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "rgba(250, 204, 21, 0.25)",
    backgroundColor: "rgba(250, 204, 21, 0.08)",
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  devPillText: {
    color: "#cbd5e1",
    fontSize: 11,
  },
  devName: {
    color: "#fde047",
    fontWeight: "800",
  },
});
