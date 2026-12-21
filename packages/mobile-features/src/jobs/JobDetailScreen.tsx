import React, { useState } from "react";
import {
  Alert,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { FontAwesome6, Ionicons } from "@expo/vector-icons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { formatNpr } from "@onlinehome/i18n";
import { buildPlatformWhatsAppUrl, PLATFORM_SUPPORT_CONFIG } from "@onlinehome/schemas";
import {
  Badge,
  Button,
  CachedImage,
  Card,
  ErrorState,
  Field,
  SkeletonBox,
  useTheme,
} from "@onlinehome/mobile-ui";
import { useMobileApp } from "../providers/MobileAppProvider";
import { markFreeEnquirySubmitted } from "./freeEnquiryState";

export function JobDetailScreen({
  jobId,
  onRequireLogin,
  onBack,
}: {
  jobId: number;
  onRequireLogin: () => void;
  onBack?: () => void;
}) {
  const { colors, fs, lh, ico } = useTheme();
  const { appId, api, publicData, authMe, dict, locale, session } = useMobileApp();
  const isJobSewa = appId === "jobsewa_mobile";
  const qc = useQueryClient();

  const [applicantName, setApplicantName] = useState(authMe?.fullName || "");
  const [applicantPhone, setApplicantPhone] = useState(authMe?.phone || "");
  const [applicantLocation, setApplicantLocation] = useState("");
  const [jobNeed, setJobNeed] = useState("");
  const [coverLetter, setCoverLetter] = useState("");
  const [resumeUrl, setResumeUrl] = useState("");
  const [resumeName, setResumeName] = useState("");
  const [uploadingCv, setUploadingCv] = useState(false);
  const [submittedFree, setSubmittedFree] = useState(false);

  const jobQuery = useQuery({
    queryKey: ["job", jobId, locale, Boolean(session), Boolean(authMe?.exactLocationApproved)],
    queryFn: async () => {
      if (session) {
        try {
          return await api.jobs.getById(jobId);
        } catch {
          // Fallback to public direct read if API is temporarily unreachable
        }
      }
      return publicData.getJobById(jobId);
    },
  });

  const applyMutation = useMutation({
    mutationFn: () => {
      const cleanName = (applicantName.trim() || authMe?.fullName || "").trim();
      const cleanPhone = applicantPhone.trim();
      if (cleanName.length < 2) {
        throw new Error(
          locale === "ne" ? "कृपया आफ्नो पूरा नाम लेख्नुहोस्।" : "Please enter your full name.",
        );
      }
      if (cleanPhone.replace(/\D/g, "").length < 7) {
        throw new Error(
          locale === "ne"
            ? "कृपया मान्य फोन / ह्वाट्सएप नम्बर लेख्नुहोस्।"
            : "Please enter a valid phone / WhatsApp number.",
        );
      }
      return api.jobs.apply(jobId, {
        applicantName: cleanName,
        applicantPhone: cleanPhone,
        applicantEmail: authMe?.email || "",
        applicantLocation: applicantLocation.trim(),
        jobNeed: jobNeed.trim(),
        coverLetter: coverLetter.trim(),
        resumeUrl,
        resumeName,
      });
    },
    onSuccess: () => {
      setSubmittedFree(true);
      void markFreeEnquirySubmitted(appId);
      void qc.invalidateQueries({ queryKey: ["job", jobId] });
      void qc.invalidateQueries({ queryKey: ["jobs"] });
    },
    onError: (err) => {
      Alert.alert("Error", err instanceof Error ? err.message : "Could not submit application.");
    },
  });

  const handlePickCv = async () => {
    if (!session) return onRequireLogin();
    let DocumentPicker: typeof import("expo-document-picker");
    try {
      DocumentPicker = await import("expo-document-picker");
    } catch {
      Alert.alert("Unavailable", "CV file picker is not available in this build.");
      return;
    }
    const picked = await DocumentPicker.getDocumentAsync({
      type: ["application/pdf", "image/*"],
      copyToCacheDirectory: true,
    });
    if (picked.canceled || !picked.assets?.[0]) return;
    const asset = picked.assets[0];
    setUploadingCv(true);
    try {
      const signed = await api.uploads.createSignedUrl({
        purpose: "job-cvs",
        fileName: asset.name || "cv.pdf",
        contentType: asset.mimeType || "application/pdf",
      });
      const fileBlob = await (await fetch(asset.uri)).blob();
      await fetch(signed.data.signedUrl, {
        method: "PUT",
        headers: { "Content-Type": asset.mimeType || "application/pdf" },
        body: fileBlob,
      });
      setResumeUrl(signed.data.publicUrl);
      setResumeName(asset.name || "cv.pdf");
      Alert.alert("CV Uploaded", asset.name || "CV attached.");
    } catch (err) {
      Alert.alert("Upload Failed", err instanceof Error ? err.message : "Could not upload CV.");
    } finally {
      setUploadingCv(false);
    }
  };

  if (jobQuery.isLoading) {
    return (
      <ScrollView
        style={{ flex: 1, backgroundColor: colors.background }}
        contentContainerStyle={styles.scroll}
      >
        <Card style={{ gap: 12 }}>
          <View style={{ flexDirection: "row", gap: 12, alignItems: "center" }}>
            <SkeletonBox width={58} height={58} radius={16} />
            <View style={{ flex: 1, gap: 8 }}>
              <SkeletonBox width="85%" height={20} />
              <SkeletonBox width="60%" height={16} />
            </View>
          </View>
          <SkeletonBox width="52%" height={30} radius={12} />
          <SkeletonBox width="100%" height={16} />
          <SkeletonBox width="95%" height={16} />
          <SkeletonBox width="80%" height={16} />
        </Card>
      </ScrollView>
    );
  }

  if (jobQuery.isError || !jobQuery.data?.data) {
    return (
      <ScrollView
        style={{ flex: 1, backgroundColor: colors.background }}
        contentContainerStyle={styles.scroll}
      >
        <ErrorState
          title={locale === "ne" ? "रोजगारी विवरण लोड हुन सकेन" : "Couldn't load job details"}
          message={
            jobQuery.error instanceof Error
              ? jobQuery.error.message
              : dict.errors.NOT_FOUND
          }
          retryLabel={dict.common.retry}
          onRetry={() => void jobQuery.refetch()}
        />
      </ScrollView>
    );
  }

  const job = jobQuery.data.data;
  const initials = job.companyName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || "")
    .join("");

  const salaryText =
    job.minSalary || job.maxSalary
      ? `${formatNpr(job.minSalary ?? job.maxSalary, locale)}${
          job.maxSalary && job.minSalary && job.maxSalary !== job.minSalary
            ? ` – ${formatNpr(job.maxSalary, locale)}`
            : ""
        } / ${job.salaryPeriod}`
      : formatNpr(null, locale);

  const shareUrl = `https://jobsewa.org/${job.id}`;

  const openShareUrl = async (url: string) => {
    try {
      await Linking.openURL(url);
    } catch {
      Alert.alert(
        locale === "ne" ? "लिङ्क खोल्न सकिएन" : "Unable to open link",
        url,
      );
    }
  };

  const handleShareFacebook = () => {
    void openShareUrl(
      `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`,
    );
  };

  const handleShareX = () => {
    const xText = `Hiring in Nepal: ${job.title} at ${job.companyName} (${job.location}) — ${salaryText}. Apply free on Job Sewa:`;
    void openShareUrl(
      `https://x.com/intent/post?text=${encodeURIComponent(xText)}&url=${encodeURIComponent(shareUrl)}`,
    );
  };

  const handleShareWhatsApp = () => {
    const waText = [
      `📢 *Hiring in Nepal: ${job.title}*`,
      `🏢 Company: ${job.companyName}`,
      `📍 Location: ${job.location}`,
      `💰 Salary: ${salaryText}`,
      ``,
      `👉 Apply in 15 seconds (No CV needed):`,
      shareUrl,
      ``,
      `Job Sewa — Nepal's Trusted Job & Career Portal`,
    ].join("\n");
    void openShareUrl(`https://wa.me/?text=${encodeURIComponent(waText)}`);
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={styles.scroll}
      showsVerticalScrollIndicator={false}
    >
      {onBack ? (
        <Button
          title={dict.common.back}
          variant="outline"
          size="sm"
          icon="arrow-back"
          onPress={onBack}
          style={{ marginBottom: 12, alignSelf: "flex-start" }}
        />
      ) : null}

      <Card style={{ marginBottom: 14 }}>
        <View style={styles.heroHeader}>
          {job.companyLogo ? (
            <CachedImage
              uri={job.companyLogo}
              style={styles.logo}
              placeholderIcon="briefcase-outline"
            />
          ) : (
            <View style={[styles.logoFallback, { backgroundColor: colors.primarySoft }]}>
              <Text style={[styles.logoText, { color: colors.primary }]}>{initials || "JS"}</Text>
            </View>
          )}
          <View style={{ flex: 1 }}>
            <Text
              style={[
                styles.title,
                { color: colors.text, fontSize: fs(21), lineHeight: lh(21, 1.25) },
              ]}
            >
              {job.title}
            </Text>
            <Text style={[styles.company, { color: colors.textMuted, fontSize: fs(15) }]}>
              {job.companyName}
            </Text>
            <View style={styles.locRow}>
              <Ionicons name="location" size={ico(16)} color={colors.primary} />
              <Text style={[styles.locText, { color: colors.textMuted, fontSize: fs(14) }]}>
                {job.location}
              </Text>
            </View>
          </View>
        </View>

        <View style={[styles.salaryBanner, { backgroundColor: colors.primarySoft }]}>
          <Ionicons name="cash-outline" size={ico(22)} color={colors.primary} />
          <Text style={[styles.salary, { color: colors.primary, fontSize: fs(17.5) }]}>
            {salaryText}
          </Text>
        </View>

        <View style={styles.row}>
          <Badge label={job.workType} tone="primary" icon="time-outline" />
          <Badge label={job.jobType} tone="accent" icon="briefcase-outline" />
          <Badge label={job.jobLevel} tone="neutral" icon="ribbon-outline" />
          {job.experience ? <Badge label={job.experience} tone="neutral" icon="sparkles-outline" /> : null}
          {job.minEducation && job.minEducation !== "none" ? (
            <Badge label={job.minEducation} tone="neutral" icon="school-outline" />
          ) : null}
        </View>

        <Text style={[styles.descHeading, { color: colors.text, fontSize: fs(16) }]}>
          {locale === "ne" ? "कामको विवरण" : "Job Description"}
        </Text>
        <Text
          style={[
            styles.desc,
            { color: colors.text, fontSize: fs(15), lineHeight: lh(15, 1.48) },
          ]}
        >
          {job.description.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim()}
        </Text>

        <View style={[styles.shareSection, { borderTopColor: colors.borderSubtle }]}>
          <Text style={[styles.shareHeading, { color: colors.textMuted, fontSize: fs(13) }]}>
            {locale === "ne" ? "यो रोजगारी सेयर गर्नुहोस्" : "Share this job"}
          </Text>
          <View style={styles.shareRow}>
            <Pressable
              onPress={handleShareFacebook}
              accessibilityRole="button"
              accessibilityLabel="Share on Facebook"
              style={({ pressed }) => [
                styles.shareBtn,
                styles.shareBtnFacebook,
                pressed && styles.shareBtnPressed,
              ]}
            >
              <FontAwesome6 name="facebook-f" brand size={ico(14)} color="#ffffff" />
              <Text style={[styles.shareBtnText, { fontSize: fs(13) }]}>
                Share on Facebook
              </Text>
            </Pressable>

            <Pressable
              onPress={handleShareX}
              accessibilityRole="button"
              accessibilityLabel="Share on X"
              style={({ pressed }) => [
                styles.shareBtn,
                styles.shareBtnX,
                pressed && styles.shareBtnPressed,
              ]}
            >
              <FontAwesome6 name="x-twitter" brand size={ico(14)} color="#ffffff" />
              <Text style={[styles.shareBtnText, { fontSize: fs(13) }]}>
                Share on X
              </Text>
            </Pressable>

            <Pressable
              onPress={handleShareWhatsApp}
              accessibilityRole="button"
              accessibilityLabel="Share on WhatsApp"
              style={({ pressed }) => [
                styles.shareBtn,
                styles.shareBtnWhatsApp,
                pressed && styles.shareBtnPressed,
              ]}
            >
              <Ionicons name="logo-whatsapp" size={ico(15)} color="#ffffff" />
              <Text style={[styles.shareBtnText, { fontSize: fs(13) }]}>
                Share on WhatsApp
              </Text>
            </Pressable>
          </View>
        </View>
      </Card>

      {/* Workplace Location Privacy / Exact Unlock Card */}
      <Card
        style={{
          marginBottom: 14,
          gap: 10,
          backgroundColor: job.isExactLocationUnlocked ? "#ecfdf5" : "#fffbeb",
          borderColor: job.isExactLocationUnlocked ? "#6ee7b7" : "#fde68a",
        }}
      >
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 8,
            flexWrap: "wrap",
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: 7, flex: 1 }}>
            <Ionicons
              name={job.isExactLocationUnlocked ? "shield-checkmark" : "lock-closed"}
              size={ico(19)}
              color={job.isExactLocationUnlocked ? "#047857" : "#b45309"}
            />
            <Text
              style={{
                color: job.isExactLocationUnlocked ? "#064e3b" : "#78350f",
                fontSize: fs(15),
                fontWeight: "900",
                flex: 1,
              }}
            >
              {job.isExactLocationUnlocked
                ? dict.location.exactUnlockedBadge
                : dict.location.approxPrivacyBadge}
            </Text>
          </View>
        </View>

        {job.isExactLocationUnlocked ? (
          <>
            <Text
              style={{
                color: "#065f46",
                fontSize: fs(14),
                lineHeight: lh(14, 1.4),
                fontWeight: "700",
              }}
            >
              {job.exactAddress || job.location}
            </Text>
            {job.coordinates ? (
              <Button
                title={locale === "ne" ? "Google Maps मा सही लोकेसन खोल्नुहोस्" : "Open Exact Pin in Maps"}
                icon="navigate-outline"
                size="sm"
                onPress={() =>
                  void Linking.openURL(
                    `https://www.google.com/maps?q=${encodeURIComponent(
                      `${job.coordinates!.lat},${job.coordinates!.lng}`,
                    )}`,
                  )
                }
              />
            ) : null}
          </>
        ) : (
          <>
            <Text
              style={{
                color: "#78350f",
                fontSize: fs(13.5),
                lineHeight: lh(13.5, 1.42),
                fontWeight: "600",
              }}
            >
              {dict.location.privacyOffsetBanner}
            </Text>
            <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
              {!session ? (
                <Button
                  title={dict.nav.login}
                  icon="log-in-outline"
                  variant="outline"
                  size="sm"
                  onPress={onRequireLogin}
                  style={{ flex: 1 }}
                />
              ) : null}
              <Button
                title={locale === "ne" ? "कलंकी अफिस सम्पर्क" : "Contact Kalanki Office"}
                icon="logo-whatsapp"
                size="sm"
                onPress={() =>
                  void Linking.openURL(
                    buildPlatformWhatsAppUrl(
                      `Namaste Job Sewa Kalanki Office, I would like exact workplace location access for "${job.title}" (${job.companyName}).${
                        authMe?.email ? ` Account: ${authMe.email}` : ""
                      }`,
                    ),
                  )
                }
                style={{ flex: 1 }}
              />
            </View>
          </>
        )}
      </Card>

      <Card>
        <View style={styles.applyHeader}>
          <View style={[styles.applyIconWrap, { backgroundColor: colors.primarySoft }]}>
            <Ionicons name="paper-plane" size={ico(21)} color={colors.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.sectionTitle, { color: colors.text, fontSize: fs(18) }]}>
              {dict.jobs.applyNow}
            </Text>
            <Text style={[styles.hint, { color: colors.textMuted, fontSize: fs(13.5) }]}>
              {dict.jobs.kalankiGuarantee}
            </Text>
          </View>
        </View>

        {submittedFree || job.hasApplied ? (
          <View
            style={{
              backgroundColor: "#ecfdf5",
              borderColor: "#a7f3d0",
              borderWidth: 1,
              borderRadius: 14,
              padding: 14,
              gap: 10,
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <Ionicons name="checkmark-circle" size={ico(22)} color="#059669" />
              <Text style={{ color: "#065f46", fontSize: fs(16), fontWeight: "900", flex: 1 }}>
                {dict.jobs.thankYouTitle}
              </Text>
            </View>
            <Text style={{ color: "#047857", fontSize: fs(13.5), lineHeight: lh(13.5, 1.42) }}>
              {dict.jobs.thankYouCallback}
            </Text>
            <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap", marginTop: 2 }}>
              <Button
                title={dict.jobs.callOffice}
                icon="call-outline"
                variant="outline"
                size="sm"
                onPress={() => void Linking.openURL(`tel:${PLATFORM_SUPPORT_CONFIG.primaryPhone}`)}
                style={{ flex: 1 }}
              />
              <Button
                title={dict.jobs.whatsappOffice}
                icon="logo-whatsapp"
                variant="primary"
                size="sm"
                onPress={() =>
                  void Linking.openURL(
                    buildPlatformWhatsAppUrl(
                      `Namaste Job Sewa, I just applied for "${job.title}". My phone is ${applicantPhone || authMe?.phone || ""}.`,
                    ),
                  )
                }
                style={{ flex: 1 }}
              />
            </View>
          </View>
        ) : (
          <>
            <Field
              label={`${dict.auth.fullName} *`}
              icon="person-outline"
              value={applicantName}
              onChangeText={setApplicantName}
              placeholder={locale === "ne" ? "जस्तै: आरव शर्मा" : "e.g. Aarav Sharma"}
            />
            <Field
              label={
                locale === "ne" ? "फोन / ह्वाट्सएप नम्बर *" : "Contact / WhatsApp Phone *"
              }
              icon="call-outline"
              value={applicantPhone}
              onChangeText={setApplicantPhone}
              keyboardType="phone-pad"
              placeholder="98XXXXXXXX"
            />
            <Field
              label={
                locale === "ne"
                  ? "चाहेको काम / अनुभव (ऐच्छिक)"
                  : "Your Job Need / Experience (Optional)"
              }
              icon="briefcase-outline"
              value={jobNeed}
              onChangeText={setJobNeed}
              placeholder={dict.jobs.jobNeedPlaceholder}
            />
            <Field
              label={dict.jobs.areaLabel}
              icon="location-outline"
              value={applicantLocation}
              onChangeText={setApplicantLocation}
              placeholder={dict.jobs.areaPlaceholder}
            />
            <Field
              label={
                locale === "ne" ? "थप विवरण / सीप (ऐच्छिक)" : "Short Note / Skills (Optional)"
              }
              icon="document-text-outline"
              value={coverLetter}
              onChangeText={setCoverLetter}
              multiline
              placeholder={
                locale === "ne"
                  ? "आफ्नो सीप, समय वा अनुभव लेख्नुहोस्..."
                  : "Tell us about your skills and availability..."
              }
            />
            {session ? (
              <Button
                title={resumeName ? `CV Attached: ${resumeName}` : "Attach CV (PDF / Image)"}
                variant="outline"
                icon="document-attach-outline"
                loading={uploadingCv}
                onPress={() => void handlePickCv()}
                style={{ marginBottom: 10 }}
              />
            ) : null}
            <Button
              title={dict.jobs.submitFreeForm}
              icon="send-outline"
              loading={applyMutation.isPending}
              onPress={() => applyMutation.mutate()}
            />
            {!session && !isJobSewa ? (
              <Button
                title={dict.jobs.orSignIn}
                variant="outline"
                size="sm"
                icon="log-in-outline"
                onPress={onRequireLogin}
                style={{ marginTop: 10 }}
              />
            ) : null}
          </>
        )}
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 16, paddingBottom: 120 },
  heroHeader: { flexDirection: "row", alignItems: "flex-start", gap: 13 },
  logo: { width: 58, height: 58, borderRadius: 15 },
  logoFallback: {
    width: 58,
    height: 58,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
  },
  logoText: { fontSize: 19, fontWeight: "900" },
  title: { fontWeight: "900", letterSpacing: -0.3 },
  company: { fontWeight: "700", marginTop: 2 },
  locRow: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 4 },
  locText: { fontWeight: "600", flex: 1 },
  salaryBanner: {
    marginTop: 14,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
  },
  salary: { fontWeight: "900", flex: 1 },
  row: { flexDirection: "row", flexWrap: "wrap", gap: 7, marginTop: 13 },
  descHeading: { fontWeight: "900", marginTop: 18, marginBottom: 6 },
  desc: {},
  shareSection: {
    marginTop: 18,
    paddingTop: 14,
    borderTopWidth: 1,
    gap: 10,
  },
  shareHeading: {
    fontWeight: "800",
  },
  shareRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  shareBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
  },
  shareBtnFacebook: {
    backgroundColor: "#1877F2",
  },
  shareBtnX: {
    backgroundColor: "#0f1419",
  },
  shareBtnWhatsApp: {
    backgroundColor: "#25D366",
  },
  shareBtnPressed: {
    opacity: 0.86,
    transform: [{ scale: 0.98 }],
  },
  shareBtnText: {
    color: "#ffffff",
    fontWeight: "800",
  },
  applyHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    marginBottom: 15,
  },
  applyIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  sectionTitle: { fontWeight: "900" },
  hint: { marginTop: 2 },
});
