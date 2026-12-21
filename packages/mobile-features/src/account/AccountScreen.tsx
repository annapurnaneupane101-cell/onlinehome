import React, { useEffect, useState } from "react";
import { Alert, Image, Linking, Pressable, ScrollView, StyleSheet, Switch, Text, View } from "react-native";
import Constants from "expo-constants";
import { Ionicons } from "@expo/vector-icons";
import { useMutation } from "@tanstack/react-query";
import {
  Badge,
  Button,
  Card,
  Field,
  LocaleToggle,
  SectionHeader,
  useTheme,
  type TextScaleKey,
} from "@onlinehome/mobile-ui";
import {
  buildPlatformWhatsAppUrl,
  isValidContactPhone,
  normalizeContactPhone,
  PLATFORM_SUPPORT_CONFIG,
} from "@onlinehome/schemas";
import { useMobileApp } from "../providers/MobileAppProvider";
import { LocationBar } from "../location/LocationBar";
import { resolveUserAvatarAndInitials } from "./AccountTabIcon";

export function AccountScreen({
  onRequireLogin,
  showGharbetiToggle = true,
}: {
  onRequireLogin: () => void;
  showGharbetiToggle?: boolean;
}) {
  const { colors, brandTitle, fs, lh, ico } = useTheme();
  const {
    appId,
    api,
    authMe,
    dict,
    locale,
    setLocale,
    textScale,
    setTextScale,
    openWebTool,
    hasCapability,
    session,
    signOut,
    refreshMe,
    confirmExitOnBack,
    setConfirmExitOnBack,
    openWalkthrough,
    openHelpModal,
    openFeedbackModal,
    rateApp,
  } = useMobileApp();
  const isJobSewa = appId === "jobsewa_mobile";
  const isMistriSewa = appId === "mistrisewa_mobile";

  const { avatarUrl, initials } = resolveUserAvatarAndInitials(session, authMe);
  const [avatarImgError, setAvatarImgError] = useState(false);
  const [editingPhone, setEditingPhone] = useState(false);
  const [phoneDraft, setPhoneDraft] = useState("");

  useEffect(() => {
    setAvatarImgError(false);
  }, [avatarUrl]);

  const updatePhoneMutation = useMutation({
    mutationFn: (phone: string) => api.auth.updateProfile({ phone }),
    onSuccess: async () => {
      await refreshMe();
      setEditingPhone(false);
      Alert.alert("Saved", dict.auth.phoneUpdated);
    },
    onError: (err) => {
      Alert.alert("Error", err instanceof Error ? err.message : "Could not update phone number.");
    },
  });

  const handleSavePhone = () => {
    if (!isValidContactPhone(phoneDraft)) {
      Alert.alert("Validation", dict.auth.phoneInvalid);
      return;
    }
    updatePhoneMutation.mutate(normalizeContactPhone(phoneDraft));
  };

  const enableCapMutation = useMutation({
    mutationFn: (cap: "employer" | "gharbeti") => api.auth.enableCapability(cap),
    onSuccess: async () => {
      await refreshMe();
      Alert.alert("Updated", "Account capability enabled.");
    },
  });

  const scaleOptions: Array<{ key: TextScaleKey; badge: string; labelEn: string; labelNe: string }> = [
    { key: "compact", badge: "A-", labelEn: "Compact", labelNe: "सानो" },
    { key: "normal", badge: "A", labelEn: "Normal", labelNe: "मध्यम" },
    { key: "large", badge: "A+", labelEn: "Large", labelNe: "ठूलो" },
  ];

  const isStaff = hasCapability("admin", "field_agent");
  const appVersion = Constants.expoConfig?.version ?? "";
  const supportEmail = isJobSewa
    ? PLATFORM_SUPPORT_CONFIG.jobsewaEmail
    : PLATFORM_SUPPORT_CONFIG.email;
  const whatsappHref = buildPlatformWhatsAppUrl(
    isJobSewa
      ? "Hello Job Sewa, I have a query"
      : isMistriSewa
        ? "Namaste Mistri Sewa, I need help"
        : "Hello OnlineHome, I have a query",
  );
  const openExternalUrl = async (url: string) => {
    try {
      await Linking.openURL(url);
    } catch {
      Alert.alert("Unable to open link", url);
    }
  };
  const currentYear = new Date().getFullYear();
  const brandCopyright = isJobSewa
    ? "Job Sewa"
    : isMistriSewa
      ? "Mistri Sewa · onlinehome.com.np"
      : "onlinehome.com.np";

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={styles.scroll}
      showsVerticalScrollIndicator={false}
    >
      <SectionHeader
        title={`${brandTitle} · ${dict.nav.account}`}
        icon="person-circle-outline"
        right={<LocaleToggle locale={locale} onChange={(l) => void setLocale(l)} />}
      />

      <LocationBar />

      {!session || !authMe ? (
        <Card style={{ gap: 14, marginBottom: 14 }}>
          <View style={styles.guestRow}>
            <View style={[styles.guestAvatar, { backgroundColor: colors.primarySoft }]}>
              <Ionicons name="person-outline" size={ico(28)} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.name, { color: colors.text, fontSize: fs(20) }]}>
                {dict.auth.welcomeBack}
              </Text>
              <Text
                style={{
                  color: colors.textMuted,
                  fontSize: fs(14),
                  lineHeight: lh(14),
                  marginTop: 2,
                }}
              >
                {dict.auth.subtitle}
              </Text>
            </View>
          </View>
          <Button
            title={dict.nav.login}
            icon="log-in-outline"
            onPress={onRequireLogin}
          />
        </Card>
      ) : (
        <View style={{ gap: 14, marginBottom: 14 }}>
          <Card>
            <View style={styles.profileTop}>
              {avatarUrl && !avatarImgError ? (
                <Image
                  source={{ uri: avatarUrl }}
                  onError={() => setAvatarImgError(true)}
                  resizeMode="cover"
                  style={[styles.avatarImg, { backgroundColor: colors.primarySoft }]}
                />
              ) : (
                <View style={[styles.avatarFallback, { backgroundColor: colors.primary }]}>
                  <Text style={[styles.avatarInitials, { color: "#ffffff" }]}>
                    {initials || "U"}
                  </Text>
                </View>
              )}
              <View style={{ flex: 1 }}>
                <Text style={[styles.name, { color: colors.text, fontSize: fs(20) }]}>
                  {authMe.fullName}
                </Text>
                <View style={styles.infoLine}>
                  <Ionicons name="mail-outline" size={ico(15)} color={colors.textMuted} />
                  <Text
                    style={{ color: colors.textMuted, fontSize: fs(14), flex: 1 }}
                    numberOfLines={1}
                  >
                    {authMe.email}
                  </Text>
                </View>
                {authMe.phone ? (
                  <View style={styles.infoLine}>
                    <Ionicons name="call-outline" size={ico(15)} color={colors.primary} />
                    <Text style={{ color: colors.primary, fontSize: fs(14), fontWeight: "700" }}>
                      {authMe.phone}
                    </Text>
                  </View>
                ) : null}
              </View>
            </View>

            <View style={{ marginTop: 12 }}>
              {editingPhone ? (
                <View style={{ gap: 8 }}>
                  <Field
                    label={dict.auth.contactPhoneRequired}
                    icon="call-outline"
                    value={phoneDraft}
                    onChangeText={setPhoneDraft}
                    keyboardType="phone-pad"
                    placeholder={dict.auth.phonePlaceholder}
                  />
                  <View style={{ flexDirection: "row", gap: 8 }}>
                    <Button
                      title={dict.auth.phoneSave}
                      icon="checkmark-outline"
                      size="sm"
                      loading={updatePhoneMutation.isPending}
                      onPress={handleSavePhone}
                      style={{ flex: 1 }}
                    />
                    <Button
                      title={locale === "ne" ? "रद्द" : "Cancel"}
                      variant="outline"
                      size="sm"
                      disabled={updatePhoneMutation.isPending}
                      onPress={() => setEditingPhone(false)}
                    />
                  </View>
                </View>
              ) : (
                <Button
                  title={authMe.phone ? dict.auth.editPhone : dict.auth.addPhone}
                  icon="call-outline"
                  variant="outline"
                  size="sm"
                  onPress={() => {
                    setPhoneDraft(authMe.phone || "");
                    setEditingPhone(true);
                  }}
                />
              )}
            </View>

            <View style={styles.capsRow}>
              {authMe.capabilities.map((cap) => (
                <Badge key={cap} label={cap} tone="primary" icon="checkmark-circle" />
              ))}
            </View>
          </Card>

          {!isMistriSewa ? (
          <Card style={{ gap: 10 }}>
            <View style={styles.cardHeadingRow}>
              <Ionicons name="layers-outline" size={ico(20)} color={colors.primary} />
              <Text style={[styles.subhead, { color: colors.text, fontSize: fs(16.5) }]}>
                {dict.auth.capabilities}
              </Text>
            </View>
            {!authMe.isEmployer && (
              <Button
                title={dict.auth.enableEmployer}
                icon="briefcase-outline"
                variant="outline"
                loading={enableCapMutation.isPending}
                onPress={() => enableCapMutation.mutate("employer")}
              />
            )}
            {showGharbetiToggle && !authMe.isGharbeti && (
              <Button
                title={dict.auth.enableGharbeti}
                icon="home-outline"
                variant="outline"
                loading={enableCapMutation.isPending}
                onPress={() => enableCapMutation.mutate("gharbeti")}
              />
            )}
            {authMe.isEmployer && (!showGharbetiToggle || authMe.isGharbeti) ? (
              <Text style={{ color: colors.textMuted, fontSize: fs(14) }}>
                {locale === "ne"
                  ? "सबै प्रमुख मोडहरू सक्रिय छन्।"
                  : "All self-service modes are active on your account."}
              </Text>
            ) : null}
          </Card>
          ) : null}

          {/* Role-Gated Admin & Field Agent Operations (Smart Hybrid WebView) */}
          {isStaff ? (
            <Card style={{ gap: 10, borderColor: "#fde68a", backgroundColor: "#fffbeb" }}>
              <View style={styles.cardHeadingRow}>
                <Ionicons name="shield-checkmark" size={ico(20)} color="#b45309" />
                <Text style={[styles.subhead, { color: "#92400e", fontSize: fs(16.5) }]}>
                  {locale === "ne" ? "एडमिन र एजेन्ट डेस्क" : "Admin & Field Agent Desk"}
                </Text>
              </View>
              <View style={{ flexDirection: "row", gap: 10 }}>
                {hasCapability("admin") ? (
                  <Button
                    title="Admin Desk"
                    icon="speedometer-outline"
                    size="sm"
                    onPress={() => openWebTool({ path: "/admin", title: "Admin Control Center" })}
                    style={{ flex: 1 }}
                  />
                ) : null}
                <Button
                  title="Agent Desk"
                  icon="people-outline"
                  variant="secondary"
                  size="sm"
                  onPress={() => openWebTool({ path: "/agent", title: "Field Agent Desk" })}
                  style={{ flex: 1 }}
                />
              </View>
            </Card>
          ) : null}

          <Button
            title={dict.nav.logout}
            icon="log-out-outline"
            variant="danger"
            onPress={() => void signOut()}
          />
        </View>
      )}

      {/* Display & Text Size Setting Card */}
      <Card style={{ marginBottom: 14, gap: 12 }}>
        <View style={styles.cardHeadingRow}>
          <Ionicons name="text-outline" size={ico(20)} color={colors.primary} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.subhead, { color: colors.text, fontSize: fs(16.5) }]}>
              {locale === "ne" ? "अक्षरको आकार (Text Size)" : "Display Text Size"}
            </Text>
            <Text style={{ color: colors.textMuted, fontSize: fs(13) }}>
              {locale === "ne"
                ? "आँखालाई सजिलो हुने आकार छान्नुहोस्"
                : "Adjust font clarity across screens & embedded tools"}
            </Text>
          </View>
        </View>
        <View style={styles.scaleRow}>
          {scaleOptions.map((opt) => {
            const active = textScale === opt.key;
            return (
              <Pressable
                key={opt.key}
                onPress={() => void setTextScale(opt.key)}
                style={[
                  styles.scaleCard,
                  {
                    borderColor: active ? colors.primary : colors.border,
                    backgroundColor: active ? colors.primarySoft : colors.background,
                  },
                ]}
              >
                <Text
                  allowFontScaling={false}
                  style={{
                    fontSize: 18,
                    fontWeight: "900",
                    color: active ? colors.primary : colors.text,
                  }}
                >
                  {opt.badge}
                </Text>
                <Text
                  allowFontScaling={false}
                  style={{
                    fontSize: 12.5,
                    fontWeight: "800",
                    color: active ? colors.primary : colors.textMuted,
                  }}
                >
                  {locale === "ne" ? opt.labelNe : opt.labelEn}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
            borderTopWidth: 1,
            borderTopColor: colors.borderSubtle,
            paddingTop: 12,
            marginTop: 2,
          }}
        >
          <View style={{ flex: 1 }}>
            <Text style={{ color: colors.text, fontSize: fs(14.5), fontWeight: "800" }}>
              {dict.exitConfirm.settingLabel}
            </Text>
            <Text style={{ color: colors.textMuted, fontSize: fs(12.5), marginTop: 2 }}>
              {dict.exitConfirm.settingDesc}
            </Text>
          </View>
          <Switch
            value={confirmExitOnBack}
            onValueChange={(next) => void setConfirmExitOnBack(next)}
            trackColor={{ false: colors.border, true: colors.primarySoft }}
            thumbColor={confirmExitOnBack ? colors.primary : "#cbd5e1"}
          />
        </View>
      </Card>

      {/* Help, Interactive Walkthrough, Rating & Feedback Card */}
      <Card style={{ marginBottom: 14, gap: 8 }}>
        <View style={[styles.cardHeadingRow, { marginBottom: 4 }]}>
          <Ionicons name="sparkles-outline" size={ico(20)} color={colors.primary} />
          <Text style={[styles.subhead, { color: colors.text, fontSize: fs(16.5) }]}>
            {dict.feedback.sectionTitle}
          </Text>
        </View>

        {[
          {
            icon: "play-circle-outline" as const,
            title: dict.onboarding.replayWalkthrough,
            subtitle: dict.onboarding.replaySubtitle,
            onPress: openWalkthrough,
          },
          {
            icon: "help-buoy-outline" as const,
            title: dict.onboarding.helpFaqTitle,
            subtitle: dict.onboarding.helpFaqSubtitle,
            onPress: openHelpModal,
          },
          {
            icon: "star-outline" as const,
            title: dict.feedback.rateTitle,
            subtitle: dict.feedback.rateSubtitle,
            onPress: () => void rateApp(),
          },
          {
            icon: "chatbox-ellipses-outline" as const,
            title: dict.feedback.feedbackTitle,
            subtitle: dict.feedback.feedbackSubtitle,
            onPress: openFeedbackModal,
          },
        ].map((item) => (
          <Pressable
            key={item.title}
            onPress={item.onPress}
            style={({ pressed }) => [
              styles.toolRow,
              {
                borderColor: colors.borderSubtle,
                backgroundColor: pressed ? colors.primarySoft : colors.background,
              },
            ]}
          >
            <View style={[styles.toolIconCircle, { backgroundColor: colors.primarySoft }]}>
              <Ionicons name={item.icon} size={ico(18)} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.text, fontSize: fs(14.5), fontWeight: "800" }}>
                {item.title}
              </Text>
              <Text style={{ color: colors.textMuted, fontSize: fs(12), marginTop: 1 }}>
                {item.subtitle}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={ico(18)} color={colors.textMuted} />
          </Pressable>
        ))}
      </Card>

      {/* OnlineHome-Only Quick Tools Card */}
      {!isJobSewa && !isMistriSewa ? (
        <Card style={{ marginBottom: 14, gap: 8 }}>
          <View style={[styles.cardHeadingRow, { marginBottom: 4 }]}>
            <Ionicons name="apps-outline" size={ico(20)} color={colors.primary} />
            <Text style={[styles.subhead, { color: colors.text, fontSize: fs(16.5) }]}>
              {locale === "ne" ? "उपयोगी उपकरणहरू" : "Tools & Features"}
            </Text>
          </View>
          {[
            {
              icon: "map-outline" as const,
              label: locale === "ne" ? "काठमाडौं नक्सा दृश्य (Map View)" : "Interactive Map View",
              path: "/all-properties",
              title: locale === "ne" ? "नक्सा दृश्य" : "Interactive Map View",
            },
            {
              icon: "calculator-outline" as const,
              label: locale === "ne" ? "किस्ता / EMI क्याल्कुलेटर" : "Kista / EMI Loan Calculator",
              path: "/kistacalculator",
              title: locale === "ne" ? "किस्ता क्याल्कुलेटर" : "Kista Loan Calculator",
            },
          ].map((item) => (
            <Pressable
              key={item.path}
              onPress={() => openWebTool({ path: item.path, title: item.title })}
              style={({ pressed }) => [
                styles.toolRow,
                {
                  backgroundColor: colors.background,
                  borderColor: colors.borderSubtle,
                  opacity: pressed ? 0.85 : 1,
                },
              ]}
            >
              <View style={[styles.toolIconCircle, { backgroundColor: colors.primarySoft }]}>
                <Ionicons name={item.icon} size={ico(19)} color={colors.primary} />
              </View>
              <Text style={{ flex: 1, color: colors.text, fontSize: fs(14.5), fontWeight: "700" }}>
                {item.label}
              </Text>
              <Ionicons name="chevron-forward" size={ico(18)} color={colors.textMuted} />
            </Pressable>
          ))}
        </Card>
      ) : null}

      {/* Support & Community Card (Facebook / X Style Native Menu) */}
      <Card style={{ marginBottom: 14, gap: 8 }}>
        <View style={[styles.cardHeadingRow, { marginBottom: 4 }]}>
          <Ionicons name="headset-outline" size={ico(20)} color={colors.primary} />
          <Text style={[styles.subhead, { color: colors.text, fontSize: fs(16.5) }]}>
            {locale === "ne" ? "सम्पर्क र सहयोग" : "Support & Community"}
          </Text>
        </View>

        {[
          {
            icon: "logo-whatsapp" as const,
            iconBg: "#dcfce7",
            iconColor: "#15803d",
            title: dict.footer.instantSupportCta,
            subtitle: PLATFORM_SUPPORT_CONFIG.primaryPhoneDisplay,
            onPress: () => void openExternalUrl(whatsappHref),
          },
          {
            icon: "call-outline" as const,
            iconBg: colors.primarySoft,
            iconColor: colors.primary,
            title: locale === "ne" ? "कलंकी अफिसमा फोन गर्नुहोस्" : "Call Kalanki Support Desk",
            subtitle: PLATFORM_SUPPORT_CONFIG.primaryPhoneDisplay,
            onPress: () => void openExternalUrl(`tel:${PLATFORM_SUPPORT_CONFIG.primaryPhone}`),
          },
          {
            icon: "location-outline" as const,
            iconBg: "#fef3c7",
            iconColor: "#b45309",
            title: locale === "ne" ? "कलंकी अफिस नक्सा" : "Find Us — Kalanki Office",
            subtitle: dict.footer.officeAddress,
            onPress: () => void openExternalUrl(PLATFORM_SUPPORT_CONFIG.mapNavigateUrl),
          },
          {
            icon: "mail-outline" as const,
            iconBg: colors.primarySoft,
            iconColor: colors.primary,
            title: locale === "ne" ? "इमेल सहयोग" : "Email Support",
            subtitle: supportEmail,
            onPress: () => void openExternalUrl(`mailto:${supportEmail}`),
          },
        ].map((item) => (
          <Pressable
            key={item.title}
            onPress={item.onPress}
            style={({ pressed }) => [
              styles.toolRow,
              {
                backgroundColor: colors.background,
                borderColor: colors.borderSubtle,
                opacity: pressed ? 0.85 : 1,
              },
            ]}
          >
            <View style={[styles.toolIconCircle, { backgroundColor: item.iconBg }]}>
              <Ionicons name={item.icon} size={ico(19)} color={item.iconColor} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.text, fontSize: fs(14.5), fontWeight: "700" }}>
                {item.title}
              </Text>
              <Text
                style={{ color: colors.textMuted, fontSize: fs(12), marginTop: 1 }}
                numberOfLines={1}
              >
                {item.subtitle}
              </Text>
            </View>
            <Ionicons name="open-outline" size={ico(17)} color={colors.textMuted} />
          </Pressable>
        ))}

        {/* Compact Social Row */}
        <View style={[styles.socialStrip, { borderTopColor: colors.borderSubtle }]}>
          <Text style={{ color: colors.textMuted, fontSize: fs(12), fontWeight: "700" }}>
            {dict.footer.followUs}
          </Text>
          <View style={styles.socialIconsRow}>
            {[
              {
                label: "WhatsApp",
                icon: "logo-whatsapp" as const,
                bg: "#25D366",
                url: whatsappHref,
              },
              {
                label: "Facebook",
                icon: "logo-facebook" as const,
                bg: "#1877F2",
                url: PLATFORM_SUPPORT_CONFIG.facebookUrl,
              },
              {
                label: "Instagram",
                icon: "logo-instagram" as const,
                bg: "#E1306C",
                url: PLATFORM_SUPPORT_CONFIG.instagramUrl,
              },
              {
                label: "YouTube",
                icon: "logo-youtube" as const,
                bg: "#FF0000",
                url: PLATFORM_SUPPORT_CONFIG.youtubeCourseUrl,
              },
            ].map((social) => (
              <Pressable
                key={social.label}
                accessibilityLabel={social.label}
                onPress={() => void openExternalUrl(social.url)}
                style={({ pressed }) => [
                  styles.socialCircle,
                  { backgroundColor: social.bg, opacity: pressed ? 0.82 : 1 },
                ]}
              >
                <Ionicons name={social.icon} size={18} color="#ffffff" />
              </Pressable>
            ))}
          </View>
        </View>
      </Card>

      {/* Privacy & Legal Card (Profile-Only, Zero Duplication) */}
      <Card style={{ gap: 8 }}>
        <View style={[styles.cardHeadingRow, { marginBottom: 4 }]}>
          <Ionicons name="shield-checkmark-outline" size={ico(20)} color={colors.primary} />
          <Text style={[styles.subhead, { color: colors.text, fontSize: fs(16.5) }]}>
            {locale === "ne" ? "गोपनीयता र कानुनी जानकारी" : "Privacy & Legal"}
          </Text>
        </View>

        {[
          {
            icon: "shield-checkmark-outline" as const,
            label: dict.footer.privacyPolicy,
            path: "/privacy-policy",
            title: dict.footer.privacyPolicy,
          },
          {
            icon: "trash-outline" as const,
            label:
              locale === "ne"
                ? "खाता र डाटा हटाउने अनुरोध (Account Deletion)"
                : "Request Account & Data Deletion",
            path: "/data-deletion-policy",
            title: dict.footer.dataDeletion,
          },
          {
            icon: "information-circle-outline" as const,
            label: dict.footer.aboutUs,
            path: "/about",
            title: dict.footer.aboutUs,
          },
          {
            icon: "help-circle-outline" as const,
            label: dict.footer.faq,
            path: "/faq",
            title: dict.footer.faq,
          },
          ...(!isJobSewa && !isMistriSewa
            ? [
                {
                  icon: "construct-outline" as const,
                  label: dict.footer.ourServices,
                  path: "/our-services",
                  title: dict.footer.ourServices,
                },
              ]
            : []),
        ].map((item) => (
          <Pressable
            key={item.path}
            onPress={() => openWebTool({ path: item.path, title: item.title })}
            style={({ pressed }) => [
              styles.toolRow,
              {
                backgroundColor: colors.background,
                borderColor: colors.borderSubtle,
                opacity: pressed ? 0.85 : 1,
              },
            ]}
          >
            <View style={[styles.toolIconCircle, { backgroundColor: colors.primarySoft }]}>
              <Ionicons name={item.icon} size={ico(19)} color={colors.primary} />
            </View>
            <Text style={{ flex: 1, color: colors.text, fontSize: fs(14.5), fontWeight: "700" }}>
              {item.label}
            </Text>
            <Ionicons name="chevron-forward" size={ico(18)} color={colors.textMuted} />
          </Pressable>
        ))}
      </Card>

      {/* Minimal Facebook / X Style Profile Footer */}
      <View style={styles.minimalFooter}>
        <Text style={[styles.minimalFooterText, { color: colors.textMuted }]}>
          © {currentYear} {brandCopyright}
          {appVersion ? ` · v${appVersion}` : ""} · All rights reserved.
        </Text>
        <Pressable
          onPress={() => void openExternalUrl(PLATFORM_SUPPORT_CONFIG.developerGithubUrl)}
          hitSlop={6}
        >
          <Text style={[styles.minimalFooterSub, { color: colors.textMuted }]}>
            Created with ❤️ by{" "}
            <Text style={{ color: colors.primary, fontWeight: "800" }}>Ashok Neupane</Text>
          </Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 16, paddingBottom: 120 },
  guestRow: { flexDirection: "row", alignItems: "center", gap: 14 },
  guestAvatar: {
    width: 58,
    height: 58,
    borderRadius: 29,
    alignItems: "center",
    justifyContent: "center",
  },
  profileTop: { flexDirection: "row", alignItems: "center", gap: 14 },
  avatarImg: { width: 62, height: 62, borderRadius: 31 },
  avatarFallback: {
    width: 62,
    height: 62,
    borderRadius: 31,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarInitials: { fontSize: 22, fontWeight: "900" },
  name: { fontWeight: "900" },
  infoLine: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 3 },
  cardHeadingRow: { flexDirection: "row", alignItems: "center", gap: 9 },
  subhead: { fontWeight: "900" },
  capsRow: { flexDirection: "row", flexWrap: "wrap", gap: 7, marginTop: 12 },
  payRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 11,
    borderTopWidth: 1,
  },
  payIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  scaleRow: { flexDirection: "row", gap: 10 },
  scaleCard: {
    flex: 1,
    borderWidth: 1.5,
    borderRadius: 14,
    paddingVertical: 11,
    alignItems: "center",
    gap: 3,
  },
  toolRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 11,
  },
  toolIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  socialStrip: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderTopWidth: 1,
    paddingTop: 12,
    marginTop: 4,
  },
  socialIconsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  socialCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
  },
  minimalFooter: {
    marginTop: 20,
    paddingVertical: 10,
    alignItems: "center",
    gap: 4,
  },
  minimalFooterText: {
    fontSize: 12,
    fontWeight: "600",
    textAlign: "center",
  },
  minimalFooterSub: {
    fontSize: 11.5,
    fontWeight: "600",
    textAlign: "center",
  },
});
