import React, { useEffect, useRef, useState } from "react";
import {
  Alert,
  Linking,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  buildPlatformWhatsAppUrl,
  NEPAL_QUICK_AREAS,
  type MistriNearbyRequestDto,
} from "@onlinehome/schemas";
import {
  Badge,
  Button,
  CachedImage,
  Card,
  Chip,
  Field,
  getCategoryIcon,
  SkeletonBox,
  useTheme,
} from "@onlinehome/mobile-ui";
import { useMobileApp } from "../providers/MobileAppProvider";
import { FreeOsmMapView, openFreeGoogleMapsDirections } from "./FreeOsmMapView";

const ETA_PRESETS = [15, 30, 45, 60] as const;

export function MistriPartnerScreen({
  onRequireLogin,
}: {
  onRequireLogin: () => void;
}) {
  const { colors, fs, lh, ico } = useTheme();
  const {
    api,
    publicData,
    authMe,
    dict,
    locale,
    session,
    userLocation,
    detectingLocation,
    requestExactLocation,
  } = useMobileApp();
  const qc = useQueryClient();
  const isNe = locale === "ne";

  // Ultra-simple 2-minute Registration State (NO ID photo required!)
  const [fullName, setFullName] = useState(authMe?.fullName || "");
  const [phone, setPhone] = useState(authMe?.phone || "");
  const [experienceYears, setExperienceYears] = useState(3);
  const [selectedSkillIds, setSelectedSkillIds] = useState<number[]>([]);
  const [serviceArea, setServiceArea] = useState(
    userLocation?.fullAddress || "Kalanki, Kathmandu",
  );
  const [city, setCity] = useState(userLocation?.city || "Kathmandu");
  const [baseCoords, setBaseCoords] = useState<{ lat: number; lng: number } | null>(
    userLocation ? { lat: userLocation.latitude, lng: userLocation.longitude } : null,
  );
  const pendingGpsRef = useRef(false);

  // Send Offer Modal State
  const [offerTarget, setOfferTarget] = useState<MistriNearbyRequestDto | null>(null);
  const [etaMinutes, setEtaMinutes] = useState<number>(30);
  const [inspectOnSite, setInspectOnSite] = useState(true);
  const [estTotal, setEstTotal] = useState("");
  const [offerMessage, setOfferMessage] = useState("");

  // Optional final amount on completion (internal record, zero commission copy!)
  const [finalAmountInput, setFinalAmountInput] = useState("");

  useEffect(() => {
    if (authMe?.fullName && !fullName.trim()) setFullName(authMe.fullName);
    if (authMe?.phone && !phone.trim()) setPhone(authMe.phone);
  }, [authMe?.fullName, authMe?.phone, fullName, phone]);

  useEffect(() => {
    if (pendingGpsRef.current && userLocation) {
      pendingGpsRef.current = false;
      setBaseCoords({ lat: userLocation.latitude, lng: userLocation.longitude });
      if (userLocation.fullAddress) setServiceArea(userLocation.fullAddress);
      if (userLocation.city) setCity(userLocation.city);
    }
  }, [userLocation]);

  const categoriesQuery = useQuery({
    queryKey: ["mistri-categories", locale],
    queryFn: () => publicData.listServiceCategories(),
  });

  const profileQuery = useQuery({
    queryKey: ["mistri-profile", locale],
    queryFn: () => api.mistri.profile(),
    enabled: Boolean(session),
    refetchInterval: 20_000,
  });

  const profile = profileQuery.data?.data ?? null;
  const isApproved = profile?.approvalStatus === "APPROVED";
  const isOnline = Boolean(profile?.isOnline && isApproved);

  const nearbyRequestsQuery = useQuery({
    queryKey: ["mistri-nearby-requests", locale],
    queryFn: () => api.mistri.nearbyRequests(),
    enabled: Boolean(session && isApproved),
    refetchInterval: isOnline ? 8_000 : 30_000,
  });

  const myJobsQuery = useQuery({
    queryKey: ["mistri-active-jobs", locale],
    queryFn: () => api.mistri.myJobs(),
    enabled: Boolean(session && isApproved),
    refetchInterval: 10_000,
  });

  const activeJobs = (myJobsQuery.data?.data ?? []).filter((j) =>
    ["ASSIGNED", "EN_ROUTE", "ARRIVED", "IN_PROGRESS"].includes(j.status),
  );

  // Foreground-only live GPS ping every 15s while Mistri is EN_ROUTE on an active job!
  const activeEnRouteJob = activeJobs.find((j) => j.status === "EN_ROUTE") ?? null;
  useEffect(() => {
    if (!activeEnRouteJob || Platform.OS === "web") return;
    let cancelled = false;

    const sendPing = async () => {
      try {
        const Location = await import("expo-location");
        const perm = await Location.getForegroundPermissionsAsync();
        if (perm.status !== "granted" || cancelled) return;
        const pos = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
        if (cancelled) return;
        await api.mistri.updateJobProgress(activeEnRouteJob.id, {
          status: "EN_ROUTE",
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
        });
      } catch {
        // Silent foreground ping
      }
    };

    void sendPing();
    const timer = setInterval(() => void sendPing(), 15_000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [activeEnRouteJob?.id, api]);

  const registerMutation = useMutation({
    mutationFn: () => {
      if (fullName.trim().length < 2) {
        throw new Error(isNe ? "कृपया आफ्नो नाम लेख्नुहोस्।" : "Please enter your name.");
      }
      if (phone.replace(/\D/g, "").length < 7) {
        throw new Error(
          isNe ? "कृपया मान्य मोबाइल नम्बर लेख्नुहोस्।" : "Please enter your mobile number.",
        );
      }
      if (selectedSkillIds.length === 0) {
        throw new Error(
          isNe ? "कृपया कम्तीमा १ वटा काम छान्नुहोस्।" : "Please tap at least 1 trade skill.",
        );
      }
      return api.mistri.register({
        fullName: fullName.trim(),
        phone: phone.trim(),
        categoryIds: selectedSkillIds,
        city,
        serviceArea: serviceArea.trim(),
        latitude: baseCoords?.lat ?? userLocation?.latitude ?? 27.6933,
        longitude: baseCoords?.lng ?? userLocation?.longitude ?? 85.2816,
        serviceRadiusKm: 15,
        experienceYears,
      });
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["mistri-profile"] });
      Alert.alert(
        isNe ? "दर्ता सफल भयो!" : "Registered Successfully!",
        isNe
          ? "कलंकी अफिसले स्वीकृत गर्नेबित्तिकै तपाईं अनलाइन गएर काम लिन सक्नुहुन्छ।"
          : "Once Kalanki Office approves your profile, tap Go Online to accept nearby jobs!",
      );
    },
    onError: (err) => {
      Alert.alert("Error", err instanceof Error ? err.message : "Could not submit registration.");
    },
  });

  const toggleOnlineMutation = useMutation({
    mutationFn: async (nextOnline: boolean) => {
      let lat = userLocation?.latitude ?? profile?.currentLat ?? 27.6933;
      let lng = userLocation?.longitude ?? profile?.currentLng ?? 85.2816;
      if (nextOnline && Platform.OS !== "web") {
        try {
          const Location = await import("expo-location");
          const perm = await Location.requestForegroundPermissionsAsync();
          if (perm.status === "granted") {
            const pos = await Location.getCurrentPositionAsync({
              accuracy: Location.Accuracy.Balanced,
            });
            lat = pos.coords.latitude;
            lng = pos.coords.longitude;
          }
        } catch {
          // Use saved fallback coordinates
        }
      }
      return api.mistri.updateStatus({
        isOnline: nextOnline,
        latitude: lat,
        longitude: lng,
      });
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["mistri-profile"] });
      void qc.invalidateQueries({ queryKey: ["mistri-nearby-requests"] });
    },
    onError: (err) => {
      Alert.alert("Notice", err instanceof Error ? err.message : "Could not update status.");
    },
  });

  const sendOfferMutation = useMutation({
    mutationFn: () => {
      if (!offerTarget) throw new Error("No request selected");
      const parsedTotal = Number(estTotal.replace(/,/g, "").trim());
      return api.mistri.sendOffer(offerTarget.id, {
        inspectOnSite,
        estimatedTotalNpr: !inspectOnSite && parsedTotal > 0 ? parsedTotal : null,
        etaMinutes,
        message: offerMessage.trim(),
        latitude: userLocation?.latitude ?? profile?.currentLat ?? null,
        longitude: userLocation?.longitude ?? profile?.currentLng ?? null,
      });
    },
    onSuccess: () => {
      setOfferTarget(null);
      setEstTotal("");
      setOfferMessage("");
      void qc.invalidateQueries({ queryKey: ["mistri-nearby-requests"] });
      Alert.alert(
        isNe ? "अफर पठाइयो!" : "Offer Sent!",
        isNe
          ? "घरधनीले तपाईंलाई छान्नेबित्तिकै घरको सही लोकेसन र फोन नम्बर खुल्छ।"
          : "As soon as the homeowner confirms you, the exact house pin & phone will unlock!",
      );
    },
    onError: (err) => {
      Alert.alert("Error", err instanceof Error ? err.message : "Could not send offer.");
    },
  });

  const progressMutation = useMutation({
    mutationFn: ({
      bookingId,
      status,
      finalQuoteNpr,
    }: {
      bookingId: string;
      status: "EN_ROUTE" | "ARRIVED" | "IN_PROGRESS" | "COMPLETED";
      finalQuoteNpr?: number | null;
    }) =>
      api.mistri.updateJobProgress(bookingId, {
        status,
        latitude: userLocation?.latitude ?? profile?.currentLat ?? null,
        longitude: userLocation?.longitude ?? profile?.currentLng ?? null,
        ...(finalQuoteNpr !== undefined ? { finalQuoteNpr } : {}),
      }),
    onSuccess: (_data, vars) => {
      setFinalAmountInput("");
      void qc.invalidateQueries({ queryKey: ["mistri-active-jobs"] });
      void qc.invalidateQueries({ queryKey: ["mistri-profile"] });
      if (vars.status === "COMPLETED") {
        Alert.alert(
          isNe ? "बधाई छ! काम सकियो!" : "Great Job — Marked Completed!",
          isNe ? "ग्राहकलाई रेटिङ दिन सूचना पठाइयो।" : "Homeowner has been notified to rate your work.",
        );
      }
    },
    onError: (err) => {
      Alert.alert("Error", err instanceof Error ? err.message : "Could not update job.");
    },
  });

  if (!session) {
    return (
      <View style={[styles.centerWrap, { backgroundColor: colors.background }]}>
        <Card style={{ width: "100%", gap: 14, alignItems: "center", paddingVertical: 26 }}>
          <View style={[styles.bigCircle, { backgroundColor: "#eff6ff" }]}>
            <Ionicons name="hammer" size={ico(34)} color="#0f2744" />
          </View>
          <Text style={{ color: colors.text, fontSize: fs(20), fontWeight: "900", textAlign: "center" }}>
            {dict.mistri.registerTitle}
          </Text>
          <Text
            style={{
              color: colors.textMuted,
              fontSize: fs(14),
              textAlign: "center",
              lineHeight: lh(14, 1.45),
            }}
          >
            {dict.mistri.registerSub}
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

  if (profileQuery.isLoading) {
    return (
      <ScrollView
        style={{ flex: 1, backgroundColor: colors.background }}
        contentContainerStyle={styles.scroll}
      >
        <SkeletonBox height={120} radius={18} />
        <View style={{ height: 12 }} />
        <SkeletonBox height={220} radius={18} />
      </ScrollView>
    );
  }

  // STATE 2: NOT REGISTERED YET -> ULTRA-SIMPLE 2-MINUTE ICON REGISTRATION (NO ID PHOTO)
  if (!profile) {
    const allCats = (categoriesQuery.data?.data ?? []).filter(
      (c) => c.slug !== "emergency-sos",
    );
    const toggleSkill = (id: number) => {
      setSelectedSkillIds((prev) =>
        prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
      );
    };

    return (
      <ScrollView
        style={{ flex: 1, backgroundColor: colors.background }}
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
      >
        <Card style={{ gap: 14 }}>
          <View style={{ alignItems: "center", gap: 6 }}>
            <View style={[styles.bigCircle, { backgroundColor: colors.primarySoft }]}>
              <Ionicons name="construct" size={ico(30)} color={colors.primary} />
            </View>
            <Text style={{ color: colors.text, fontSize: fs(20), fontWeight: "900", textAlign: "center" }}>
              {dict.mistri.registerTitle}
            </Text>
            <Text
              style={{
                color: colors.textMuted,
                fontSize: fs(13.5),
                textAlign: "center",
                lineHeight: lh(13.5, 1.45),
              }}
            >
              {dict.mistri.registerSub}
            </Text>
          </View>

          <Field
            label={isNe ? "तपाईंको पूरा नाम *" : "Your Full Name *"}
            icon="person-outline"
            value={fullName}
            onChangeText={setFullName}
            placeholder={isNe ? "जस्तै: राम बहादुर थापा" : "e.g., Ram Bahadur Thapa"}
          />

          <Field
            label={isNe ? "मोबाइल / ह्वाट्सएप नम्बर *" : "Mobile / WhatsApp Number *"}
            icon="call-outline"
            keyboardType="phone-pad"
            value={phone}
            onChangeText={setPhone}
            placeholder="98XXXXXXXX"
          />

          <View style={{ gap: 8 }}>
            <Text style={{ color: colors.text, fontSize: fs(15), fontWeight: "900" }}>
              {dict.mistri.selectYourSkills}
            </Text>
            <View style={styles.skillGrid}>
              {allCats.map((cat) => {
                const active = selectedSkillIds.includes(cat.id);
                return (
                  <Pressable
                    key={cat.id}
                    onPress={() => toggleSkill(cat.id)}
                    style={[
                      styles.skillTile,
                      {
                        backgroundColor: active ? colors.primarySoft : colors.surfaceMuted,
                        borderColor: active ? colors.primary : colors.border,
                      },
                    ]}
                  >
                    <Ionicons
                      name={getCategoryIcon(cat.iconName).icon}
                      size={ico(22)}
                      color={active ? colors.primary : colors.textMuted}
                    />
                    <Text
                      style={{
                        color: active ? colors.primary : colors.text,
                        fontSize: fs(13),
                        fontWeight: "900",
                        textAlign: "center",
                      }}
                      numberOfLines={2}
                    >
                      {cat.name}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={{ gap: 6 }}>
            <Text style={{ color: colors.text, fontSize: fs(14), fontWeight: "900" }}>
              {isNe ? "अनुभव (वर्ष)" : "Experience (Years)"}
            </Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
              {[1, 3, 5, 10].map((yr) => (
                <Chip
                  key={yr}
                  label={isNe ? `${yr}+ वर्ष` : `${yr}+ yrs`}
                  active={experienceYears === yr}
                  onPress={() => setExperienceYears(yr)}
                />
              ))}
            </View>
          </View>

          <View style={{ gap: 8 }}>
            <Text style={{ color: colors.text, fontSize: fs(14), fontWeight: "900" }}>
              {isNe ? "तपाईंको काम गर्ने क्षेत्र" : "Your Service Area / City"}
            </Text>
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
                pendingGpsRef.current = true;
                const ok = await requestExactLocation();
                if (!ok) pendingGpsRef.current = false;
              }}
            />
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {NEPAL_QUICK_AREAS.slice(0, 8).map((area) => (
                <Chip
                  key={area.labelEn}
                  label={isNe ? area.labelNe : area.labelEn}
                  active={serviceArea === area.labelEn}
                  onPress={() => {
                    setServiceArea(area.labelEn);
                    setCity(area.city);
                    setBaseCoords({ lat: area.latitude, lng: area.longitude });
                  }}
                />
              ))}
            </ScrollView>
            <Field
              icon="location-outline"
              value={serviceArea}
              onChangeText={setServiceArea}
            />
          </View>

          <Button
            title={dict.mistri.submitRegistration}
            icon="checkmark-circle"
            loading={registerMutation.isPending}
            onPress={() => registerMutation.mutate()}
          />
        </Card>
      </ScrollView>
    );
  }

  // STATE 3: WAITING FOR KALANKI ADMIN APPROVAL
  if (!isApproved) {
    return (
      <ScrollView
        style={{ flex: 1, backgroundColor: colors.background }}
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl
            refreshing={profileQuery.isRefetching}
            onRefresh={() => void profileQuery.refetch()}
          />
        }
      >
        <Card style={{ gap: 14, alignItems: "center", paddingVertical: 26 }}>
          <View style={[styles.bigCircle, { backgroundColor: "#fef3c7" }]}>
            <Ionicons name="time" size={ico(34)} color="#b45309" />
          </View>
          <Text style={{ color: colors.text, fontSize: fs(19.5), fontWeight: "900", textAlign: "center" }}>
            {dict.mistri.pendingApprovalTitle}
          </Text>
          <Text
            style={{
              color: colors.textMuted,
              fontSize: fs(14),
              textAlign: "center",
              lineHeight: lh(14, 1.48),
            }}
          >
            {dict.mistri.pendingApprovalSub}
          </Text>
          <Badge
            label={`${profile.fullName} · ${profile.phone || ""}`}
            tone="warning"
            icon="person-outline"
          />
          <Button
            title={dict.mistri.callForFastApproval}
            icon="logo-whatsapp"
            onPress={() =>
              void Linking.openURL(
                buildPlatformWhatsAppUrl(
                  `Namaste Kalanki Office, I registered as a Mistri on Mistri Sewa.\nName: ${profile.fullName}\nPhone: ${profile.phone}\nArea: ${profile.serviceArea || profile.city || "Nepal"}\nPlease approve my account.`,
                ),
              )
            }
            style={{ width: "100%" }}
          />
          <Button
            title={isNe ? "अवस्था रिफ्रेस गर्नुहोस्" : "Refresh Approval Status"}
            icon="refresh"
            variant="outline"
            size="sm"
            onPress={() => void profileQuery.refetch()}
          />
        </Card>
      </ScrollView>
    );
  }

  // STATE 4: APPROVED MISTRI UBER DASHBOARD
  const nearbyRequests = nearbyRequestsQuery.data?.data ?? [];

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl
            refreshing={nearbyRequestsQuery.isRefetching || myJobsQuery.isRefetching}
            onRefresh={() => {
              void profileQuery.refetch();
              void nearbyRequestsQuery.refetch();
              void myJobsQuery.refetch();
            }}
          />
        }
      >
        {/* MASSIVE UBER ONLINE / OFFLINE SWITCH CARD */}
        <Card
          style={{
            marginBottom: 14,
            backgroundColor: isOnline ? "#065f46" : "#1e293b",
            borderColor: isOnline ? "#059669" : "#334155",
            gap: 12,
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: "#ffffff", fontSize: fs(18), fontWeight: "900" }}>
                {isOnline ? `🟢 ${dict.mistri.youAreOnline}` : `⚫ ${dict.mistri.youAreOffline}`}
              </Text>
              <Text style={{ color: "#e2e8f0", fontSize: fs(13), fontWeight: "600", marginTop: 2 }}>
                {profile.fullName} · ★{" "}
                {profile.avgRating > 0 ? profile.avgRating.toFixed(1) : "5.0"} ·{" "}
                {profile.completedJobsCount} {isNe ? "काम सम्पन्न" : "jobs done"}
              </Text>
            </View>
          </View>

          <Pressable
            disabled={toggleOnlineMutation.isPending}
            onPress={() => toggleOnlineMutation.mutate(!isOnline)}
            style={({ pressed }) => [
              styles.onlineBigBtn,
              {
                backgroundColor: isOnline ? "#ffffff" : "#10b981",
                opacity: pressed || toggleOnlineMutation.isPending ? 0.85 : 1,
              },
            ]}
          >
            <Ionicons
              name={isOnline ? "power" : "radio"}
              size={ico(22)}
              color={isOnline ? "#065f46" : "#ffffff"}
            />
            <Text
              style={{
                color: isOnline ? "#065f46" : "#ffffff",
                fontSize: fs(16),
                fontWeight: "900",
              }}
            >
              {isOnline ? dict.mistri.goOffline : dict.mistri.goOnline}
            </Text>
          </Pressable>
        </Card>

        {/* ACTIVE CONFIRMED JOBS (EXACT HOUSE PIN + FREE GOOGLE MAPS NAV + 1-TAP PROGRESS) */}
        {activeJobs.length > 0 ? (
          <View style={{ marginBottom: 16, gap: 12 }}>
            <Text style={{ color: colors.text, fontSize: fs(17.5), fontWeight: "900" }}>
              🛠️ {dict.mistri.myActiveJobs} ({activeJobs.length})
            </Text>
            {activeJobs.map((job) => (
              <Card
                key={job.id}
                style={{ gap: 10, borderColor: "#059669", borderWidth: 1.5 }}
              >
                <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                  <Badge label={`${job.bookingCode} · ${job.categoryName}`} tone="success" />
                  <Badge label={job.status} tone="primary" />
                </View>

                <Text style={{ color: colors.text, fontSize: fs(16.5), fontWeight: "900" }}>
                  {job.contactName} · {job.contactPhone}
                </Text>
                <Text style={{ color: colors.textMuted, fontSize: fs(14), fontWeight: "700" }}>
                  📍 {job.address}
                  {job.landmark ? ` (${job.landmark})` : ""}
                </Text>
                <Text style={{ color: colors.text, fontSize: fs(14) }}>
                  {job.issueDescription}
                </Text>

                {job.latitude !== null && job.longitude !== null ? (
                  <FreeOsmMapView
                    centerLat={job.latitude}
                    centerLng={job.longitude}
                    zoom={16}
                    height={170}
                    markers={[
                      {
                        id: job.id,
                        lat: job.latitude,
                        lng: job.longitude,
                        label: job.contactName,
                        sublabel: job.address,
                        kind: "customer",
                      },
                    ]}
                  />
                ) : null}

                {/* 1-Tap Free Google Maps Turn-by-Turn Navigation + Call Customer */}
                <View style={{ flexDirection: "row", gap: 8 }}>
                  {job.latitude !== null && job.longitude !== null ? (
                    <Button
                      title={dict.mistri.navigateGoogleMaps}
                      icon="navigate"
                      size="sm"
                      onPress={() =>
                        void openFreeGoogleMapsDirections(job.latitude!, job.longitude!)
                      }
                      style={{ flex: 1.3 }}
                    />
                  ) : null}
                  <Button
                    title={isNe ? "कल गर्नुहोस्" : "Call"}
                    icon="call"
                    variant="outline"
                    size="sm"
                    onPress={() => void Linking.openURL(`tel:${job.contactPhone}`)}
                    style={{ flex: 0.9 }}
                  />
                </View>

                {/* Giant Single-Tap Status Progression */}
                {job.status === "ASSIGNED" ? (
                  <Button
                    title={dict.mistri.markEnRoute}
                    icon="bicycle"
                    loading={progressMutation.isPending}
                    onPress={() =>
                      progressMutation.mutate({ bookingId: job.id, status: "EN_ROUTE" })
                    }
                  />
                ) : null}
                {job.status === "EN_ROUTE" ? (
                  <Button
                    title={dict.mistri.markArrived}
                    icon="location"
                    loading={progressMutation.isPending}
                    onPress={() =>
                      progressMutation.mutate({ bookingId: job.id, status: "ARRIVED" })
                    }
                  />
                ) : null}
                {job.status === "ARRIVED" ? (
                  <Button
                    title={dict.mistri.markStarted}
                    icon="construct"
                    loading={progressMutation.isPending}
                    onPress={() =>
                      progressMutation.mutate({ bookingId: job.id, status: "IN_PROGRESS" })
                    }
                  />
                ) : null}
                {job.status === "IN_PROGRESS" ? (
                  <View style={{ gap: 8 }}>
                    <Field
                      label={
                        isNe
                          ? "अन्तिम बिल रकम रु. (ऐच्छिक)"
                          : "Final Repair Amount NPR (Optional)"
                      }
                      icon="cash-outline"
                      keyboardType="numeric"
                      value={finalAmountInput}
                      onChangeText={setFinalAmountInput}
                      placeholder="e.g., 1500"
                    />
                    <Button
                      title={dict.mistri.markCompleted}
                      icon="checkmark-done-circle"
                      loading={progressMutation.isPending}
                      onPress={() => {
                        const amt = Number(finalAmountInput.replace(/,/g, "").trim());
                        progressMutation.mutate({
                          bookingId: job.id,
                          status: "COMPLETED",
                          finalQuoteNpr: amt > 0 ? amt : null,
                        });
                      }}
                    />
                  </View>
                ) : null}
              </Card>
            ))}
          </View>
        ) : null}

        {/* LIVE NEARBY REPAIR REQUESTS RADAR */}
        <Text style={{ color: colors.text, fontSize: fs(17.5), fontWeight: "900", marginBottom: 10 }}>
          📡 {dict.mistri.nearbyJobsTitle} ({nearbyRequests.length})
        </Text>

        {nearbyRequests.length === 0 ? (
          <Card style={{ alignItems: "center", paddingVertical: 26, gap: 8 }}>
            <Ionicons name="radio-outline" size={ico(34)} color={colors.textMuted} />
            <Text
              style={{
                color: colors.textMuted,
                fontSize: fs(14),
                textAlign: "center",
                lineHeight: lh(14, 1.45),
              }}
            >
              {dict.mistri.noNearbyJobs}
            </Text>
          </Card>
        ) : (
          <View style={{ gap: 12 }}>
            {nearbyRequests.map((req) => (
              <Card
                key={req.id}
                style={{
                  gap: 9,
                  borderColor: req.urgency === "EMERGENCY" ? "#dc2626" : colors.border,
                  borderWidth: req.urgency === "EMERGENCY" ? 1.5 : 1,
                }}
              >
                <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                  <Badge
                    label={
                      req.urgency === "EMERGENCY"
                        ? `🚨 ${req.categoryName}`
                        : req.categoryName
                    }
                    tone={req.urgency === "EMERGENCY" ? "warning" : "primary"}
                  />
                  {req.distanceKm !== null ? (
                    <Badge label={`${req.distanceKm} km`} tone="neutral" icon="navigate-outline" />
                  ) : null}
                </View>

                <Text style={{ color: colors.text, fontSize: fs(16), fontWeight: "900" }}>
                  {req.issueTitle}
                </Text>
                <Text style={{ color: colors.textMuted, fontSize: fs(13.5), lineHeight: lh(13.5, 1.4) }}>
                  {req.issueDescription}
                </Text>
                <Text style={{ color: colors.primary, fontSize: fs(13), fontWeight: "800" }}>
                  📍 ~{req.areaLabel} ({isNe ? "~१५० मि. अनुमानित" : "~150m approx."})
                </Text>

                {req.issuePhotos.length > 0 ? (
                  <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                    <View style={{ flexDirection: "row", gap: 8 }}>
                      {req.issuePhotos.map((uri) => (
                        <CachedImage
                          key={uri}
                          uri={uri}
                          style={{ width: 84, height: 84, borderRadius: 12 }}
                        />
                      ))}
                    </View>
                  </ScrollView>
                ) : null}

                {req.myOffer ? (
                  <View style={styles.sentOfferPill}>
                    <Ionicons name="checkmark-circle" size={ico(18)} color="#047857" />
                    <Text style={{ color: "#065f46", fontSize: fs(13), fontWeight: "800", flex: 1 }}>
                      {dict.mistri.offerSent} ({req.myOffer.etaMinutes} {isNe ? "मि." : "min"})
                    </Text>
                  </View>
                ) : (
                  <Button
                    title={dict.mistri.sendOffer}
                    icon="hand-left-outline"
                    onPress={() => {
                      setOfferTarget(req);
                      setEtaMinutes(30);
                      setInspectOnSite(true);
                    }}
                  />
                )}
              </Card>
            ))}
          </View>
        )}
      </ScrollView>

      {/* ULTRA-SIMPLE MISTRI SEND OFFER MODAL */}
      <Modal
        visible={Boolean(offerTarget)}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setOfferTarget(null)}
      >
        <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
          <View
            style={[
              styles.modalBar,
              { backgroundColor: colors.surface, borderBottomColor: colors.border },
            ]}
          >
            <Text style={{ color: colors.text, fontSize: fs(16.5), fontWeight: "900", flex: 1 }}>
              {dict.mistri.sendOffer}
            </Text>
            <Pressable
              onPress={() => setOfferTarget(null)}
              hitSlop={10}
              style={[styles.closeCircle, { backgroundColor: colors.surfaceMuted }]}
            >
              <Ionicons name="close" size={ico(20)} color={colors.text} />
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={{ padding: 16, gap: 14 }}>
            {offerTarget ? (
              <Card style={{ gap: 6 }}>
                <Text style={{ color: colors.text, fontSize: fs(16), fontWeight: "900" }}>
                  {offerTarget.issueTitle}
                </Text>
                <Text style={{ color: colors.textMuted, fontSize: fs(13.5) }}>
                  📍 {offerTarget.areaLabel}
                </Text>
              </Card>
            ) : null}

            <Card style={{ gap: 10 }}>
              <Text style={{ color: colors.text, fontSize: fs(15), fontWeight: "900" }}>
                {isNe ? "कति मिनेटमा पुग्न सक्नुहुन्छ?" : "How fast can you reach?"}
              </Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                {ETA_PRESETS.map((m) => (
                  <Chip
                    key={m}
                    label={isNe ? `${m} मिनेट` : `${m} min`}
                    active={etaMinutes === m}
                    onPress={() => setEtaMinutes(m)}
                  />
                ))}
              </View>
            </Card>

            <Card style={{ gap: 10 }}>
              <Text style={{ color: colors.text, fontSize: fs(15), fontWeight: "900" }}>
                {isNe ? "अनुमानित खर्च" : "Repair Estimate"}
              </Text>
              <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
                <Chip
                  label={isNe ? "साइटमा हेरेर भन्छु" : "Inspect on site"}
                  active={inspectOnSite}
                  onPress={() => setInspectOnSite(true)}
                />
                <Chip
                  label={isNe ? "अनुमानित रकम लेख्ने" : "Enter estimate Rs."}
                  active={!inspectOnSite}
                  onPress={() => setInspectOnSite(false)}
                />
              </View>
              {!inspectOnSite ? (
                <Field
                  label={isNe ? "अनुमानित खर्च (रु.)" : "Estimated Total (NPR)"}
                  icon="cash-outline"
                  keyboardType="numeric"
                  value={estTotal}
                  onChangeText={setEstTotal}
                  placeholder="e.g., 1000"
                />
              ) : null}
              <Field
                label={isNe ? "छोटो सन्देश (ऐच्छिक)" : "Short Message (Optional)"}
                icon="chatbox-ellipses-outline"
                value={offerMessage}
                onChangeText={setOfferMessage}
                placeholder={isNe ? "जस्तै: म औजारसहित तुरुन्त आउँछु" : "e.g., I have tools ready"}
              />
            </Card>

            <Button
              title={isNe ? "अफर पठाउनुहोस्" : "Send Offer Now"}
              icon="paper-plane"
              loading={sendOfferMutation.isPending}
              onPress={() => sendOfferMutation.mutate()}
            />
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 14, paddingBottom: 120 },
  centerWrap: { flex: 1, justifyContent: "center", padding: 18 },
  bigCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    alignItems: "center",
    justifyContent: "center",
  },
  skillGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    gap: 8,
  },
  skillTile: {
    width: "48.3%",
    borderRadius: 14,
    borderWidth: 1.5,
    paddingVertical: 12,
    paddingHorizontal: 8,
    alignItems: "center",
    gap: 6,
  },
  onlineBigBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: 14,
    paddingVertical: 14,
  },
  sentOfferPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#ecfdf5",
    borderColor: "#a7f3d0",
    borderWidth: 1,
    borderRadius: 12,
    padding: 10,
  },
  modalBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  closeCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
  },
});
