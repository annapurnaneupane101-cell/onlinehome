import React, { useEffect, useRef, useState } from "react";
import { Alert, Linking, ScrollView, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  buildPlatformWhatsAppUrl,
  NEPAL_QUICK_AREAS,
  PLATFORM_SUPPORT_CONFIG,
} from "@onlinehome/schemas";
import {
  Badge,
  Button,
  Card,
  Chip,
  EmptyState,
  Field,
  useTheme,
} from "@onlinehome/mobile-ui";
import { useMobileApp } from "../providers/MobileAppProvider";

export function JobActivityScreen({
  initialTab = "applied",
  onRequireLogin,
  onSelectJob,
}: {
  initialTab?: "applied" | "saved" | "employer";
  onRequireLogin: () => void;
  onSelectJob: (jobId: number) => void;
}) {
  const { colors, fs, lh, ico } = useTheme();
  const {
    api,
    authMe,
    dict,
    locale,
    session,
    refreshMe,
    userLocation,
    detectingLocation,
    requestExactLocation,
  } = useMobileApp();
  const qc = useQueryClient();

  const [tab, setTab] = useState<"applied" | "saved" | "employer">(initialTab);

  // Quick Post Free Job Form (Employer tab)
  const [title, setTitle] = useState("");
  const [companyName, setCompanyName] = useState(authMe?.fullName || "");
  const [location, setLocation] = useState("Kathmandu, Nepal");
  const [businessCoords, setBusinessCoords] = useState<{
    lat: number;
    lng: number;
  } | null>(
    userLocation
      ? { lat: userLocation.latitude, lng: userLocation.longitude }
      : null,
  );
  const [description, setDescription] = useState("");
  const pendingGpsPinRef = useRef(false);

  useEffect(() => {
    if (!pendingGpsPinRef.current || !userLocation) return;
    pendingGpsPinRef.current = false;
    setBusinessCoords({
      lat: userLocation.latitude,
      lng: userLocation.longitude,
    });
    if (!location.trim() || location === "Kathmandu, Nepal") {
      setLocation(userLocation.fullAddress || userLocation.areaName);
    }
  }, [userLocation, location]);

  const appliedQuery = useQuery({
    queryKey: ["jobs-applied", locale],
    queryFn: () => api.jobs.myApplications(),
    enabled: Boolean(session) && tab === "applied",
  });

  const savedQuery = useQuery({
    queryKey: ["jobs-saved", locale],
    queryFn: () => api.jobs.saved(),
    enabled: Boolean(session) && tab === "saved",
  });

  const employerJobsQuery = useQuery({
    queryKey: ["employer-jobs", locale],
    queryFn: () => api.jobs.employerJobs(),
    enabled: Boolean(session && authMe?.isEmployer) && tab === "employer",
  });

  const employerAppsQuery = useQuery({
    queryKey: ["employer-apps", locale],
    queryFn: () => api.jobs.employerApplications(),
    enabled: Boolean(session && authMe?.isEmployer) && tab === "employer",
  });

  const createJobMutation = useMutation({
    mutationFn: async () => {
      if (!authMe?.isEmployer) {
        await api.auth.enableCapability("employer");
        await refreshMe();
      }
      return api.jobs.create({
        title,
        companyName,
        location,
        exactAddress: location,
        coordinates: businessCoords,
        description,
        salaryCurrency: "NPR",
        salaryPeriod: "monthly",
        jobType: "on-site",
        workType: "full-time",
        jobLevel: "mid level",
        minEducation: "none",
      });
    },
    onSuccess: () => {
      Alert.alert("Vacancy Posted Free!", "Your job is now live on Job Sewa & OnlineHome.");
      setTitle("");
      setDescription("");
      void qc.invalidateQueries({ queryKey: ["employer-jobs"] });
      void qc.invalidateQueries({ queryKey: ["jobs"] });
    },
    onError: (err) => {
      Alert.alert("Error", err instanceof Error ? err.message : "Could not post job.");
    },
  });

  if (!session) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <Card style={{ width: "100%", gap: 14, alignItems: "center", paddingVertical: 24 }}>
          <View style={[styles.lockCircle, { backgroundColor: colors.primarySoft }]}>
            <Ionicons name="briefcase-outline" size={ico(30)} color={colors.primary} />
          </View>
          <Text style={[styles.heading, { color: colors.text, fontSize: fs(19), textAlign: "center" }]}>
            {dict.auth.welcomeBack}
          </Text>
          <Text
            style={{
              color: colors.textMuted,
              fontSize: fs(14.5),
              lineHeight: lh(14.5),
              textAlign: "center",
            }}
          >
            {dict.auth.subtitle}
          </Text>
          <Button
            title={dict.nav.login}
            icon="log-in-outline"
            onPress={onRequireLogin}
            style={{ width: "100%" }}
          />
        </Card>
      </View>
    );
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={styles.scroll}
      showsVerticalScrollIndicator={false}
    >
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ marginBottom: 14 }}
      >
        <Chip
          label={dict.jobs.myApplications}
          icon="paper-plane-outline"
          active={tab === "applied"}
          onPress={() => setTab("applied")}
        />
        <Chip
          label={dict.jobs.savedJobs}
          icon="bookmark-outline"
          active={tab === "saved"}
          onPress={() => setTab("saved")}
        />
        <Chip
          label={dict.jobs.employerDashboard}
          icon="briefcase-outline"
          active={tab === "employer"}
          onPress={() => setTab("employer")}
        />
      </ScrollView>

      {tab === "applied" &&
        ((appliedQuery.data?.data ?? []).length === 0 ? (
          <EmptyState
            icon="paper-plane-outline"
            title="No applications yet"
            subtitle="Browse open vacancies and apply free."
          />
        ) : (
          (appliedQuery.data?.data ?? []).map((app) => (
            <Card key={app.id} style={{ marginBottom: 12 }}>
              <Text style={[styles.heading, { color: colors.text, fontSize: fs(17) }]}>
                {app.jobTitle}
              </Text>
              <Text style={{ color: colors.textMuted, fontSize: fs(14), marginTop: 2 }}>
                {app.companyName}
              </Text>
              <View style={styles.badgeRow}>
                <Badge label={app.status} tone="primary" icon="checkmark-circle" />
                {app.trainingStage ? <Badge label={app.trainingStage} tone="accent" /> : null}
                <Badge
                  label={
                    locale === "ne" ? "कलंकी अफिस सहयोग सक्रिय" : "Kalanki Support Active"
                  }
                  tone="success"
                  icon="shield-checkmark"
                />
              </View>
            </Card>
          ))
        ))}

      {tab === "saved" &&
        ((savedQuery.data?.data ?? []).length === 0 ? (
          <EmptyState icon="bookmark-outline" title="No saved jobs" />
        ) : (
          (savedQuery.data?.data ?? []).map((job) => (
            <Card key={job.id} style={{ marginBottom: 12, gap: 6 }}>
              <Text style={[styles.heading, { color: colors.text, fontSize: fs(17) }]}>
                {job.title}
              </Text>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
                <Ionicons name="location-outline" size={ico(15)} color={colors.textMuted} />
                <Text style={{ color: colors.textMuted, fontSize: fs(14), flex: 1 }}>
                  {job.companyName} · {job.location}
                </Text>
              </View>
              <Button
                title="View & Apply"
                icon="arrow-forward-outline"
                variant="outline"
                size="sm"
                onPress={() => onSelectJob(job.id)}
                style={{ marginTop: 4 }}
              />
            </Card>
          ))
        ))}

      {tab === "employer" && (
        <View style={{ gap: 14 }}>
          <Card>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 4 }}>
              <Ionicons name="add-circle" size={ico(22)} color={colors.primary} />
              <Text style={[styles.heading, { color: colors.text, fontSize: fs(18) }]}>
                Post Job
              </Text>
            </View>
            <Text style={{ color: colors.textMuted, fontSize: fs(12.5), marginBottom: 12 }}>
              Fill in English only — Nepali translation is automatically saved in the database.
            </Text>
            <Field
              label="Job Title *"
              icon="briefcase-outline"
              value={title}
              onChangeText={setTitle}
              placeholder="e.g. Junior Accountant"
            />
            <Field
              label="Company Name"
              icon="business-outline"
              value={companyName}
              onChangeText={setCompanyName}
              placeholder="e.g. Himalayan Coffee House"
            />
            <Field
              label="Location"
              icon="location-outline"
              value={location}
              onChangeText={setLocation}
              placeholder="e.g. Kalanki, Kathmandu"
            />
            <View style={{ marginBottom: 12, gap: 8 }}>
              <Button
                title={
                  detectingLocation
                    ? dict.location.detecting
                    : dict.location.useCurrentGpsPin
                }
                icon="locate"
                variant="outline"
                size="sm"
                loading={detectingLocation}
                onPress={async () => {
                  pendingGpsPinRef.current = true;
                  const ok = await requestExactLocation();
                  if (!ok) {
                    pendingGpsPinRef.current = false;
                  }
                }}
              />
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {NEPAL_QUICK_AREAS.slice(0, 8).map((area) => (
                  <Chip
                    key={area.labelEn}
                    label={locale === "ne" ? area.labelNe : area.labelEn}
                    active={location === area.labelEn}
                    onPress={() => {
                      setLocation(area.labelEn);
                      setBusinessCoords({ lat: area.latitude, lng: area.longitude });
                    }}
                  />
                ))}
              </ScrollView>
              {businessCoords ? (
                <Text style={{ color: "#047857", fontSize: fs(12), fontWeight: "700" }}>
                  ✓ Exact business pin ready ({businessCoords.lat.toFixed(4)},{" "}
                  {businessCoords.lng.toFixed(4)}) · Stored privately, ~150m offset publicly
                </Text>
              ) : null}
            </View>
            <Field
              label="Description (min 20 chars) *"
              icon="document-text-outline"
              value={description}
              onChangeText={setDescription}
              multiline
              placeholder="Role duties, timing, salary & requirements..."
            />
            <Button
              title="Post Job"
              icon="checkmark-circle-outline"
              loading={createJobMutation.isPending}
              onPress={() => createJobMutation.mutate()}
            />
          </Card>

          {(employerJobsQuery.data?.data ?? []).map((job) => (
            <Card key={job.id} style={{ gap: 8 }}>
              <Text style={[styles.heading, { color: colors.text, fontSize: fs(17) }]}>
                {job.title}
              </Text>
              <Text style={{ color: colors.textMuted, fontSize: fs(13.5) }}>
                Applicants: {job.applicationsCount ?? 0}
              </Text>
              {!job.unlock.isUnlocked ? (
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
                    variant="secondary"
                    size="sm"
                    onPress={() =>
                      void Linking.openURL(
                        buildPlatformWhatsAppUrl(
                          `Namaste Job Sewa, I posted "${job.title}" and would like candidate coordination.`,
                        ),
                      )
                    }
                    style={{ flex: 1 }}
                  />
                </View>
              ) : (
                <Badge
                  label="Direct Contacts Active"
                  tone="success"
                  icon="checkmark-circle"
                />
              )}
            </Card>
          ))}

          {(employerAppsQuery.data?.data ?? []).map((app) => (
            <Card key={app.id} style={{ gap: 5 }}>
              <Text style={[styles.heading, { color: colors.text, fontSize: fs(16.5) }]}>
                {app.applicantName}
              </Text>
              <Text style={{ color: colors.textMuted, fontSize: fs(13.5) }}>
                For: {app.jobTitle}
              </Text>
              <Text
                style={{
                  color: colors.text,
                  fontSize: fs(14),
                  lineHeight: lh(14),
                  marginTop: 4,
                }}
              >
                {app.isContactUnlocked
                  ? `Phone: ${app.applicantPhone || "-"} · Email: ${app.applicantEmail || "-"}`
                  : "Contact coordinated by our Kalanki office — call or WhatsApp 9851331644 for screened candidates."}
              </Text>
            </Card>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: "center", padding: 20 },
  lockCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: "center",
    justifyContent: "center",
  },
  scroll: { padding: 16, paddingBottom: 120 },
  heading: { fontWeight: "900" },
  badgeRow: { flexDirection: "row", flexWrap: "wrap", gap: 7, marginTop: 9 },
});
