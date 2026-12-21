import React, { useEffect, useState } from "react";
import {
  Alert,
  FlatList,
  Linking,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { formatNpr } from "@onlinehome/i18n";
import {
  Badge,
  Button,
  CachedImage,
  Card,
  Chip,
  EmptyState,
  ErrorState,
  Field,
  JobCardSkeleton,
  SearchBar,
  useDebouncedValue,
  useTheme,
  ViewModeToggle,
} from "@onlinehome/mobile-ui";
import {
  buildPlatformWhatsAppUrl,
  PLATFORM_SUPPORT_CONFIG,
  type JobDto,
} from "@onlinehome/schemas";
import { useMobileApp } from "../providers/MobileAppProvider";
import { LocationBar } from "../location/LocationBar";
import {
  getFreeEnquirySubmittedAt,
  markFreeEnquirySubmitted,
  subscribeFreeEnquirySubmitted,
} from "./freeEnquiryState";

const WORK_TYPES: ReadonlyArray<{ key: string; label: string }> = [
  { key: "all", label: "All" },
  { key: "full-time", label: "Full Time" },
  { key: "part-time", label: "Part Time" },
  { key: "contract", label: "Contract" },
  { key: "freelance", label: "Freelance" },
];

const JOB_SEARCH_WORDS_EN = [
  "Skills",
  "Job Title",
  "Organization",
  "Kathmandu",
  "Barista",
  "Accountant",
] as const;

const AVATAR_PALETTE = [
  { bg: "#e0f2fe", fg: "#0369a1" },
  { bg: "#dcfce7", fg: "#15803d" },
  { bg: "#fef3c7", fg: "#b45309" },
  { bg: "#ede9fe", fg: "#6d28d9" },
  { bg: "#fce7f3", fg: "#be185d" },
];

function CompanyAvatar({
  name,
  logo,
  size = 50,
}: {
  name: string;
  logo?: string | null;
  size?: number;
}) {
  if (logo) {
    return (
      <CachedImage
        uri={logo}
        style={{ width: size, height: size, borderRadius: 14 }}
        placeholderIcon="briefcase-outline"
      />
    );
  }
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || "")
    .join("");
  const tone = AVATAR_PALETTE[name.length % AVATAR_PALETTE.length];
  return (
    <View
      style={[
        styles.avatarFallback,
        { backgroundColor: tone.bg, width: size, height: size, borderRadius: 14 },
      ]}
    >
      <Text style={[styles.avatarText, { color: tone.fg, fontSize: size >= 48 ? 17 : 15 }]}>
        {initials || "JS"}
      </Text>
    </View>
  );
}

export function JobsBrowseScreen({
  onSelectJob,
  onRequireLogin,
}: {
  onSelectJob: (jobId: number) => void;
  onRequireLogin: () => void;
}) {
  const { colors, fs, lh, ico } = useTheme();
  const { appId, api, publicData, authMe, dict, locale, session, requireAuth } = useMobileApp();
  const isJobSewa = appId === "jobsewa_mobile";
  const qc = useQueryClient();

  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search, 350);
  const [workType, setWorkType] = useState<string>("all");
  const [viewMode, setViewMode] = useState<"card" | "compact">("card");

  // Free Job Need Callback Form state
  const [enquiryChecked, setEnquiryChecked] = useState(false);
  const [enquiryHidden, setEnquiryHidden] = useState(false);
  const [formExpanded, setFormExpanded] = useState(false);
  const [leadName, setLeadName] = useState(authMe?.fullName || "");
  const [leadPhone, setLeadPhone] = useState(authMe?.phone || "");
  const [leadJobNeed, setLeadJobNeed] = useState("");
  const [leadArea, setLeadArea] = useState("");
  const [leadSaved, setLeadSaved] = useState(false);

  useEffect(() => {
    let active = true;
    void getFreeEnquirySubmittedAt(appId).then((submittedAt) => {
      if (!active) return;
      setEnquiryHidden(submittedAt !== null);
      setEnquiryChecked(true);
    });
    const unsubscribe = subscribeFreeEnquirySubmitted((submittedAppId) => {
      if (submittedAppId === appId) {
        setEnquiryHidden(true);
      }
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, [appId]);

  useEffect(() => {
    if (!leadSaved) return;
    const timer = setTimeout(() => {
      setLeadSaved(false);
    }, 6000);
    return () => clearTimeout(timer);
  }, [leadSaved]);

  const jobNeedMutation = useMutation({
    mutationFn: () => {
      const cleanName = (leadName.trim() || authMe?.fullName || "").trim();
      const cleanPhone = leadPhone.trim();
      const cleanNeed = leadJobNeed.trim();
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
      if (cleanNeed.length < 2) {
        throw new Error(
          locale === "ne"
            ? "कृपया तपाईंलाई चाहिने काम लेख्नुहोस्।"
            : "Please tell us what job you are looking for.",
        );
      }
      const message = [
        `Job Need: ${cleanNeed}`,
        leadArea.trim() ? `Preferred Area: ${leadArea.trim()}` : "",
      ]
        .filter(Boolean)
        .join(" | ");
      return api.support.submitWhatsAppLead({
        name: cleanName,
        phoneNumber: cleanPhone,
        source: "job_need_free_form",
        jobTitle: cleanNeed.slice(0, 180),
        message,
      });
    },
    onSuccess: () => {
      setFormExpanded(false);
      setLeadSaved(true);
      setEnquiryHidden(true);
      void markFreeEnquirySubmitted(appId);
    },
    onError: (err) => {
      Alert.alert(
        "Error",
        err instanceof Error ? err.message : "Could not save your details. Please try again.",
      );
    },
  });

  const jobsQuery = useQuery({
    queryKey: ["jobs", locale, debouncedSearch, workType],
    queryFn: () =>
      publicData.listJobs({
        search: debouncedSearch.trim() || undefined,
        workType: workType === "all" ? undefined : workType,
        limit: 30,
      }),
  });

  const saveMutation = useMutation({
    mutationFn: (jobId: number) => api.jobs.toggleSave(jobId),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["jobs"] }),
  });

  const items: JobDto[] = jobsQuery.data?.data ?? [];
  const totalCount = jobsQuery.data?.total ?? items.length;

  const formatSalary = (item: JobDto) =>
    item.minSalary || item.maxSalary
      ? `${formatNpr(item.minSalary ?? item.maxSalary, locale)}${
          item.maxSalary && item.minSalary && item.maxSalary !== item.minSalary
            ? ` – ${formatNpr(item.maxSalary, locale)}`
            : ""
        } / ${item.salaryPeriod}`
      : formatNpr(null, locale);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View
        style={[
          styles.headerBlock,
          { backgroundColor: colors.surface, borderBottomColor: colors.borderSubtle },
        ]}
      >
        <LocationBar compact />

        {/* Prominent Job Sewa Blue Framed Search Card — ALWAYS English */}
        <View style={styles.jobHeroSearchBox}>
          <SearchBar
            value={search}
            onChangeText={setSearch}
            placeholder="Search accountant, barista, driver, developer..."
            animatedPrefix="Search By"
            animatedWords={JOB_SEARCH_WORDS_EN}
            accentColor="#1d63dc"
            prominent
            onSubmitEditing={() => void jobsQuery.refetch()}
          />
          <Pressable
            onPress={() => void jobsQuery.refetch()}
            style={({ pressed }) => [
              styles.jobSearchCtaBtn,
              pressed && { opacity: 0.9, transform: [{ scale: 0.99 }] },
            ]}
          >
            <Ionicons name="search" size={ico(18)} color="#ffffff" />
            <Text style={[styles.jobSearchCtaText, { fontSize: fs(15) }]}>
              Search Jobs
            </Text>
          </Pressable>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsScroll}
        >
          {WORK_TYPES.map((wt) => (
            <Chip
              key={wt.key}
              label={wt.label}
              icon={wt.key === "all" ? "apps-outline" : "time-outline"}
              active={workType === wt.key}
              onPress={() => setWorkType(wt.key)}
            />
          ))}
        </ScrollView>

        <View style={styles.metaBar}>
          <View style={styles.trustPill}>
            <Ionicons name="shield-checkmark" size={ico(16)} color={colors.primary} />
            <Text
              style={[styles.trustText, { color: colors.textMuted, fontSize: fs(12.5) }]}
              numberOfLines={1}
            >
              {!jobsQuery.isLoading && !jobsQuery.isError
                ? `${totalCount} ${locale === "ne" ? "खुला रोजगारी" : "open jobs"} · ${dict.jobs.freeSupportShort}`
                : dict.jobs.freeSupportShort}
            </Text>
          </View>
          <ViewModeToggle mode={viewMode} onChange={setViewMode} />
        </View>
      </View>

      {jobsQuery.isLoading ? (
        <ScrollView contentContainerStyle={styles.list}>
          <JobCardSkeleton />
          <JobCardSkeleton />
          <JobCardSkeleton />
          <JobCardSkeleton />
        </ScrollView>
      ) : jobsQuery.isError ? (
        <ScrollView contentContainerStyle={styles.list}>
          <ErrorState
            title={locale === "ne" ? "रोजगारी लोड हुन सकेन" : "Couldn't load jobs"}
            message={
              jobsQuery.error instanceof Error
                ? jobsQuery.error.message
                : dict.errors.INTERNAL_ERROR
            }
            retryLabel={dict.common.retry}
            onRetry={() => void jobsQuery.refetch()}
          />
        </ScrollView>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={jobsQuery.isRefetching}
              tintColor={colors.primary}
              onRefresh={() => void jobsQuery.refetch()}
            />
          }
          ListEmptyComponent={
            <EmptyState
              icon="briefcase-outline"
              title={dict.jobs.empty}
              subtitle={
                search || workType !== "all"
                  ? locale === "ne"
                    ? "फिल्टर हटाएर फेरि खोज्नुहोस्।"
                    : "Try clearing your filters to see all open vacancies."
                  : undefined
              }
              actionLabel={
                search || workType !== "all"
                  ? locale === "ne"
                    ? "फिल्टर हटाउनुहोस्"
                    : "Clear Filters"
                  : undefined
              }
              onAction={
                search || workType !== "all"
                  ? () => {
                      setSearch("");
                      setWorkType("all");
                    }
                  : undefined
              }
            />
          }
          ListHeaderComponent={
            leadSaved ? (
              <Card
                style={{
                  marginBottom: 14,
                  backgroundColor: "#f0fdf4",
                  borderColor: "#bbf7d0",
                  borderWidth: 1,
                  gap: 10,
                }}
              >
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                  <Ionicons name="checkmark-circle" size={ico(22)} color="#059669" />
                  <Text style={{ color: "#065f46", fontSize: fs(15.5), fontWeight: "900", flex: 1 }}>
                    {dict.jobs.thankYouTitle}
                  </Text>
                  <Pressable
                    hitSlop={10}
                    accessibilityRole="button"
                    accessibilityLabel="Dismiss"
                    onPress={() => setLeadSaved(false)}
                  >
                    <Ionicons name="close" size={ico(20)} color="#065f46" />
                  </Pressable>
                </View>
                <Text style={{ color: "#047857", fontSize: fs(13.5), lineHeight: lh(13.5, 1.42) }}>
                  {dict.jobs.thankYouCallback}
                </Text>
                <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
                  <Button
                    title={dict.jobs.callOffice}
                    icon="call-outline"
                    variant="outline"
                    size="sm"
                    onPress={() =>
                      void Linking.openURL(`tel:${PLATFORM_SUPPORT_CONFIG.primaryPhone}`)
                    }
                    style={{ flex: 1 }}
                  />
                  <Button
                    title={dict.jobs.whatsappOffice}
                    icon="logo-whatsapp"
                    size="sm"
                    onPress={() =>
                      void Linking.openURL(
                        buildPlatformWhatsAppUrl(
                          `Namaste Job Sewa, I submitted my job need (${leadJobNeed}). My phone is ${leadPhone}.`,
                        ),
                      )
                    }
                    style={{ flex: 1 }}
                  />
                </View>
              </Card>
            ) : enquiryChecked && !enquiryHidden ? (
              <Card
                style={{
                  marginBottom: 14,
                  backgroundColor: "#f0fdf4",
                  borderColor: "#bbf7d0",
                  borderWidth: 1,
                  gap: 10,
                }}
              >
                <Pressable
                  onPress={() => setFormExpanded((prev) => !prev)}
                  style={{ flexDirection: "row", alignItems: "center", gap: 11 }}
                >
                  <View
                    style={{
                      width: 42,
                      height: 42,
                      borderRadius: 12,
                      backgroundColor: "#059669",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Ionicons name="call-outline" size={ico(20)} color="#ffffff" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text
                      style={{
                        color: "#065f46",
                        fontSize: fs(15.5),
                        lineHeight: lh(15.5, 1.25),
                        fontWeight: "900",
                      }}
                    >
                      {dict.jobs.jobNeedTitle}
                    </Text>
                    {dict.jobs.jobNeedSubtitle ? (
                      <Text
                        style={{
                          color: "#047857",
                          fontSize: fs(12.8),
                          lineHeight: lh(12.8, 1.35),
                          marginTop: 2,
                          fontWeight: "600",
                        }}
                      >
                        {dict.jobs.jobNeedSubtitle}
                      </Text>
                    ) : null}
                  </View>
                  <Ionicons
                    name={formExpanded ? "chevron-up" : "chevron-down"}
                    size={ico(20)}
                    color="#065f46"
                  />
                </Pressable>

                {!formExpanded ? (
                  isJobSewa ? (
                    <View style={{ alignItems: "center", width: "100%" }}>
                      <Button
                        title={dict.jobs.submitFreeForm}
                        icon="create-outline"
                        size="sm"
                        onPress={() => setFormExpanded(true)}
                        style={{
                          alignSelf: "center",
                          minWidth: 220,
                          maxWidth: "100%",
                          paddingHorizontal: 24,
                        }}
                      />
                    </View>
                  ) : (
                    <View style={{ flexDirection: "row", gap: 8 }}>
                      <Button
                        title={dict.jobs.submitFreeForm}
                        icon="create-outline"
                        size="sm"
                        onPress={() => setFormExpanded(true)}
                        style={{ flex: 1 }}
                      />
                      {!session ? (
                        <Button
                          title={dict.nav.login}
                          icon="log-in-outline"
                          variant="outline"
                          size="sm"
                          onPress={onRequireLogin}
                        />
                      ) : null}
                    </View>
                  )
                ) : (
                  <View style={{ paddingTop: 4 }}>
                    <Field
                      label={`${dict.auth.fullName} *`}
                      icon="person-outline"
                      value={leadName}
                      onChangeText={setLeadName}
                      placeholder={locale === "ne" ? "जस्तै: आरव शर्मा" : "e.g. Aarav Sharma"}
                    />
                    <Field
                      label={
                        locale === "ne" ? "फोन / ह्वाट्सएप नम्बर *" : "Phone / WhatsApp Number *"
                      }
                      icon="call-outline"
                      value={leadPhone}
                      onChangeText={setLeadPhone}
                      keyboardType="phone-pad"
                      placeholder="98XXXXXXXX"
                    />
                    <Field
                      label={dict.jobs.jobNeedLabel}
                      icon="briefcase-outline"
                      value={leadJobNeed}
                      onChangeText={setLeadJobNeed}
                      placeholder={dict.jobs.jobNeedPlaceholder}
                    />
                    <Field
                      label={dict.jobs.areaLabel}
                      icon="location-outline"
                      value={leadArea}
                      onChangeText={setLeadArea}
                      placeholder={dict.jobs.areaPlaceholder}
                    />
                    <Button
                      title={dict.jobs.submitFreeForm}
                      icon="send-outline"
                      loading={jobNeedMutation.isPending}
                      onPress={() => jobNeedMutation.mutate()}
                    />
                    {!session && !isJobSewa ? (
                      <Button
                        title={dict.jobs.orSignIn}
                        icon="log-in-outline"
                        variant="outline"
                        size="sm"
                        onPress={onRequireLogin}
                        style={{ marginTop: 8 }}
                      />
                    ) : null}
                  </View>
                )}
              </Card>
            ) : undefined
          }
          ListFooterComponent={<View style={{ height: 24 }} />}
          renderItem={({ item }) =>
            viewMode === "compact" ? (
              <Pressable
                onPress={() => onSelectJob(item.id)}
                style={({ pressed }) => [
                  { marginBottom: 10 },
                  pressed && { opacity: 0.92 },
                ]}
              >
                <Card style={{ padding: 12 }}>
                  <View style={styles.compactRow}>
                    <CompanyAvatar name={item.companyName} logo={item.companyLogo} size={44} />
                    <View style={{ flex: 1, marginLeft: 11, gap: 2 }}>
                      <Text
                        style={{
                          color: colors.text,
                          fontSize: fs(15.5),
                          lineHeight: lh(15.5, 1.25),
                          fontWeight: "900",
                        }}
                        numberOfLines={1}
                      >
                        {item.title}
                      </Text>
                      <Text
                        style={{ color: colors.textMuted, fontSize: fs(13), fontWeight: "700" }}
                        numberOfLines={1}
                      >
                        {item.companyName} · {item.location}
                      </Text>
                      <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginTop: 2 }}>
                        <Text
                          style={{ color: colors.primary, fontSize: fs(13.5), fontWeight: "900" }}
                          numberOfLines={1}
                        >
                          {formatSalary(item)}
                        </Text>
                        <Text style={{ color: colors.textMuted, fontSize: fs(12), fontWeight: "700" }}>
                          · {item.workType}
                        </Text>
                      </View>
                    </View>
                    <Pressable
                      hitSlop={10}
                      onPress={() => requireAuth(() => saveMutation.mutate(item.id))}
                      style={[
                        styles.bookmarkBtn,
                        {
                          backgroundColor: item.isSaved
                            ? colors.primarySoft
                            : colors.surfaceMuted,
                        },
                      ]}
                    >
                      <Ionicons
                        name={item.isSaved ? "bookmark" : "bookmark-outline"}
                        size={ico(19)}
                        color={item.isSaved ? colors.primary : colors.textMuted}
                      />
                    </Pressable>
                  </View>
                </Card>
              </Pressable>
            ) : (
              <Pressable
                onPress={() => onSelectJob(item.id)}
                style={({ pressed }) => [
                  { marginBottom: 13 },
                  pressed && { opacity: 0.92, transform: [{ scale: 0.99 }] },
                ]}
              >
                <Card>
                  <View style={styles.cardTop}>
                    <CompanyAvatar name={item.companyName} logo={item.companyLogo} size={52} />
                    <View style={{ flex: 1, marginLeft: 12, paddingRight: 6 }}>
                      <Text
                        style={[
                          styles.jobTitle,
                          { color: colors.text, fontSize: fs(17.5), lineHeight: lh(17.5, 1.28) },
                        ]}
                        numberOfLines={2}
                      >
                        {item.title}
                      </Text>
                      <Text
                        style={[styles.company, { color: colors.textMuted, fontSize: fs(14.5) }]}
                        numberOfLines={1}
                      >
                        {item.companyName}
                      </Text>
                      <View style={styles.locRow}>
                        <Ionicons name="location" size={ico(15)} color={colors.primary} />
                        <Text
                          style={[styles.locText, { color: colors.textMuted, fontSize: fs(13.5) }]}
                          numberOfLines={1}
                        >
                          {item.location}
                        </Text>
                      </View>
                    </View>
                    <Pressable
                      hitSlop={10}
                      onPress={() => {
                        requireAuth(() => saveMutation.mutate(item.id));
                      }}
                      style={[
                        styles.bookmarkBtn,
                        {
                          backgroundColor: item.isSaved
                            ? colors.primarySoft
                            : colors.surfaceMuted,
                        },
                      ]}
                    >
                      <Ionicons
                        name={item.isSaved ? "bookmark" : "bookmark-outline"}
                        size={ico(21)}
                        color={item.isSaved ? colors.primary : colors.textMuted}
                      />
                    </Pressable>
                  </View>

                  <View style={styles.metaRow}>
                    <Badge label={item.workType} tone="primary" icon="time-outline" />
                    <Badge label={item.jobType} tone="accent" icon="briefcase-outline" />
                    {item.jobLevel ? (
                      <Badge label={item.jobLevel} tone="neutral" icon="ribbon-outline" />
                    ) : null}
                    {item.experience ? (
                      <Badge label={item.experience} tone="neutral" icon="sparkles-outline" />
                    ) : null}
                    {item.hasApplied ? (
                      <Badge label={dict.jobs.applied} tone="success" icon="checkmark-circle" />
                    ) : null}
                  </View>

                  <View style={[styles.cardFooter, { borderTopColor: colors.borderSubtle }]}>
                    <View style={styles.salaryRow}>
                      <Ionicons name="cash-outline" size={ico(18)} color={colors.primary} />
                      <Text
                        style={[styles.salary, { color: colors.primary, fontSize: fs(15.5) }]}
                        numberOfLines={1}
                      >
                        {formatSalary(item)}
                      </Text>
                    </View>
                    <View style={styles.applyHint}>
                      <Text
                        style={[styles.applyHintText, { color: colors.primary, fontSize: fs(14) }]}
                      >
                        {dict.jobs.applyNow}
                      </Text>
                      <Ionicons name="chevron-forward" size={ico(16)} color={colors.primary} />
                    </View>
                  </View>
                </Card>
              </Pressable>
            )
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  headerBlock: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 10,
    borderBottomWidth: 1,
    gap: 10,
  },
  chipsScroll: {
    paddingVertical: 2,
  },
  metaBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  trustPill: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  trustText: {
    flex: 1,
    fontWeight: "700",
  },
  list: {
    padding: 16,
    paddingBottom: 120,
  },
  compactRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  cardTop: {
    flexDirection: "row",
    alignItems: "flex-start",
  },
  avatarFallback: {
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    fontWeight: "900",
  },
  jobTitle: {
    fontWeight: "900",
    letterSpacing: -0.2,
  },
  company: {
    fontWeight: "700",
    marginTop: 2,
  },
  locRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 4,
  },
  locText: {
    flex: 1,
    fontWeight: "600",
  },
  bookmarkBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  metaRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 7,
    marginTop: 12,
  },
  cardFooter: {
    marginTop: 13,
    paddingTop: 12,
    borderTopWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  salaryRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flex: 1,
  },
  salary: {
    fontWeight: "900",
    flex: 1,
  },
  applyHint: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },
  applyHintText: {
    fontWeight: "800",
  },
  jobHeroSearchBox: {
    backgroundColor: "#eef5ff",
    borderWidth: 1.5,
    borderColor: "#bfdbfe",
    borderRadius: 18,
    padding: 8,
    gap: 8,
  },
  jobSearchCtaBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#1d63dc",
    borderRadius: 12,
    minHeight: 44,
    paddingVertical: 10,
    shadowColor: "#1d63dc",
    shadowOpacity: 0.28,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  jobSearchCtaText: {
    color: "#ffffff",
    fontWeight: "900",
    letterSpacing: 0.2,
  },
});
