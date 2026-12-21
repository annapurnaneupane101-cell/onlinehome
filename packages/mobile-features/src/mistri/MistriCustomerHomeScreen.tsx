import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  Linking,
  Modal,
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
  PLATFORM_SUPPORT_CONFIG,
  type BookingUrgency,
  type ServiceCategoryDto,
} from "@onlinehome/schemas";
import {
  Badge,
  Button,
  Card,
  Chip,
  Field,
  getCategoryIcon,
  SkeletonBox,
  useTheme,
} from "@onlinehome/mobile-ui";
import { useMobileApp } from "../providers/MobileAppProvider";
import { LocationBar } from "../location/LocationBar";
import { PhotoPickerField } from "../uploads/PhotoPickerField";
import {
  FreeOsmMapView,
  openFreeGoogleMapsDirections,
  type OsmMapMarker,
} from "./FreeOsmMapView";

const ACTIVE_STATUSES = [
  "REQUESTED",
  "SEARCHING",
  "OFFERS_RECEIVED",
  "CONFIRMED",
  "ASSIGNED",
  "EN_ROUTE",
  "ARRIVED",
  "IN_PROGRESS",
];

function getQuickIssues(slug: string, isNe: boolean): string[] {
  switch (slug) {
    case "emergency-sos":
      return isNe
        ? ["पाइप फुट्यो / पानी चुहियो", "बिजुली सर्ट भयो", "ढोका/ताल्चा भाँचियो"]
        : ["Burst pipe / heavy leak", "Electrical short circuit", "Broken lock / door"];
    case "plumbing":
      return isNe
        ? ["धारा / पाइप चुहियो", "पानी मोटर बिग्रियो", "कमोड / सिङ्क जाम भयो"]
        : ["Leaking tap / pipe", "Water motor not working", "Blocked drain / commode"];
    case "electrical":
      return isNe
        ? ["बत्ती / एमसीबी ट्रिप भयो", "इन्भर्टर चल्दैन", "पङ्खा / स्विच जडान"]
        : ["MCB tripping / no power", "Inverter issue", "Fan / switch repair"];
    case "ac-appliance":
      return isNe
        ? ["फ्रिज चिसो हुँदैन", "वासिङ मेसिन चल्दैन", "एसी / गिजर मर्मत"]
        : ["Fridge not cooling", "Washing machine broken", "AC / Geyser repair"];
    case "painting":
      return isNe
        ? ["कोठा पेन्टिङ", "भित्ता ओस / पुट्टी", "घर बाहिरी रङरोगन"]
        : ["Room painting", "Damp wall & putty", "Exterior painting"];
    case "carpentry":
      return isNe
        ? ["ढोका / झ्याल लक मर्मत", "दराज / खाट भाँचियो", "किचन क्याबिनेट मर्मत"]
        : ["Door / window lock fix", "Bed / cupboard repair", "Kitchen cabinet fix"];
    default:
      return isNe
        ? ["तुरुन्त मर्मत चाहियो", "चेकजाँच र मर्मत", "नयाँ जडान"]
        : ["Urgent repair needed", "Inspection & fix", "New installation"];
  }
}

export function MistriCustomerHomeScreen({
  onSwitchToMistri,
}: {
  onSwitchToMistri?: () => void;
}) {
  const { colors, fs, lh, ico } = useTheme();
  const {
    api,
    publicData,
    authMe,
    dict,
    locale,
    session,
    requireAuth,
    userLocation,
    detectingLocation,
    requestExactLocation,
  } = useMobileApp();
  const qc = useQueryClient();
  const isNe = locale === "ne";

  // Request Modal State
  const [selectedCategory, setSelectedCategory] = useState<ServiceCategoryDto | null>(null);
  const [requestModalOpen, setRequestModalOpen] = useState(false);
  const [urgency, setUrgency] = useState<BookingUrgency>("NOW");
  const [issueDescription, setIssueDescription] = useState("");
  const [address, setAddress] = useState(userLocation?.fullAddress || "");
  const [landmark, setLandmark] = useState("");
  const [contactName, setContactName] = useState(authMe?.fullName || "");
  const [contactPhone, setContactPhone] = useState(authMe?.phone || "");
  const [issuePhotos, setIssuePhotos] = useState<string[]>([]);
  const [pinCoords, setPinCoords] = useState<{ lat: number; lng: number } | null>(
    userLocation ? { lat: userLocation.latitude, lng: userLocation.longitude } : null,
  );
  const pendingGpsRef = useRef(false);

  // Star Rating State for just-completed job
  const [reviewStars, setReviewStars] = useState(5);
  const [reviewComment, setReviewComment] = useState("");

  useEffect(() => {
    if (userLocation) {
      if (pendingGpsRef.current || !pinCoords) {
        setPinCoords({ lat: userLocation.latitude, lng: userLocation.longitude });
        pendingGpsRef.current = false;
      }
      if (!address.trim() && userLocation.fullAddress) {
        setAddress(userLocation.fullAddress);
      }
    }
  }, [userLocation, address, pinCoords]);

  useEffect(() => {
    if (authMe?.fullName && !contactName.trim()) setContactName(authMe.fullName);
    if (authMe?.phone && !contactPhone.trim()) setContactPhone(authMe.phone);
  }, [authMe?.fullName, authMe?.phone, contactName, contactPhone]);

  const categoriesQuery = useQuery({
    queryKey: ["mistri-categories", locale],
    queryFn: () => publicData.listServiceCategories(),
  });

  const nearbyMistrisQuery = useQuery({
    queryKey: [
      "mistri-nearby-online",
      userLocation?.latitude?.toFixed(3),
      userLocation?.longitude?.toFixed(3),
      locale,
    ],
    queryFn: () =>
      api.maintenance.nearbyMistris({
        lat: userLocation?.latitude ?? 27.6933,
        lng: userLocation?.longitude ?? 85.2816,
        radiusKm: 25,
      }),
    refetchInterval: 20_000,
  });

  const myBookingsQuery = useQuery({
    queryKey: ["maintenance-my-bookings", locale],
    queryFn: () => api.maintenance.myBookings(),
    enabled: Boolean(session),
    refetchInterval: (q) => {
      const list = q.state.data?.data ?? [];
      const hasLive = list.some((b) => ACTIVE_STATUSES.includes(b.status));
      return hasLive ? 6_000 : 30_000;
    },
  });

  const categories = categoriesQuery.data?.data ?? [];
  const emergencyCat = useMemo(
    () => categories.find((c) => c.slug === "emergency-sos") ?? categories[0] ?? null,
    [categories],
  );
  const standardCategories = useMemo(
    () => categories.filter((c) => c.slug !== "emergency-sos"),
    [categories],
  );
  const nearbyMistris = nearbyMistrisQuery.data?.data ?? [];
  const myBookings = myBookingsQuery.data?.data ?? [];

  const activeBooking = useMemo(
    () => myBookings.find((b) => ACTIVE_STATUSES.includes(b.status)) ?? null,
    [myBookings],
  );
  const unreviewedCompleted = useMemo(
    () => myBookings.find((b) => b.status === "COMPLETED" && !b.review && b.assignedProvider) ?? null,
    [myBookings],
  );

  const createBookingMutation = useMutation({
    mutationFn: () => {
      if (!selectedCategory) throw new Error("Select a trade");
      const cleanAddr = address.trim() || userLocation?.fullAddress || "Kathmandu, Nepal";
      const cleanName = contactName.trim() || authMe?.fullName || "Customer";
      const cleanPhone = contactPhone.trim() || authMe?.phone || "";
      if (cleanPhone.replace(/\D/g, "").length < 7) {
        throw new Error(
          isNe ? "कृपया मान्य मोबाइल नम्बर लेख्नुहोस्।" : "Please enter a valid mobile number.",
        );
      }
      if (issueDescription.trim().length < 3) {
        throw new Error(
          isNe ? "कृपया के बिग्रियो छोटकरीमा लेख्नुहोस्।" : "Please briefly describe what broke.",
        );
      }
      return api.maintenance.createBooking({
        categoryId: selectedCategory.id,
        urgency,
        addressEn: cleanAddr,
        landmark: landmark.trim(),
        latitude: pinCoords?.lat ?? userLocation?.latitude ?? 27.6933,
        longitude: pinCoords?.lng ?? userLocation?.longitude ?? 85.2816,
        contactName: cleanName,
        contactPhone: cleanPhone,
        issueTitleEn: `${selectedCategory.nameEn}: ${issueDescription.trim().slice(0, 80)}`,
        issueDescriptionEn: issueDescription.trim(),
        issuePhotos,
        paymentPreference: "PAY_ON_VISIT",
      });
    },
    onSuccess: () => {
      setRequestModalOpen(false);
      setIssueDescription("");
      setIssuePhotos([]);
      setLandmark("");
      void qc.invalidateQueries({ queryKey: ["maintenance-my-bookings"] });
    },
    onError: (err) => {
      Alert.alert(
        isNe ? "अनुरोध पठाउन सकिएन" : "Request Error",
        err instanceof Error ? err.message : "Please check details and try again.",
      );
    },
  });

  const acceptOfferMutation = useMutation({
    mutationFn: ({ bookingId, offerId }: { bookingId: string; offerId: string }) =>
      api.maintenance.acceptOffer(bookingId, offerId),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["maintenance-my-bookings"] });
      Alert.alert(
        isNe ? "मिस्त्री पक्का भयो!" : "Mistri Confirmed!",
        isNe
          ? "तपाईंको घरको सही लोकेसन मिस्त्रीलाई पठाइयो। अब लाइभ नक्सामा हेर्नुहोस् वा सिधै कल गर्नुहोस्!"
          : "Exact pin & phone are now shared with your confirmed Mistri. Track live arrival on the map!",
      );
    },
    onError: (err) => {
      Alert.alert("Error", err instanceof Error ? err.message : "Could not confirm Mistri.");
    },
  });

  const cancelMutation = useMutation({
    mutationFn: (bookingId: string) =>
      api.maintenance.cancelBooking(bookingId, "Cancelled by homeowner"),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["maintenance-my-bookings"] });
    },
  });

  const reviewMutation = useMutation({
    mutationFn: (bookingId: string) =>
      api.maintenance.submitReview(bookingId, {
        rating: reviewStars,
        commentEn: reviewComment.trim(),
      }),
    onSuccess: () => {
      setReviewComment("");
      setReviewStars(5);
      void qc.invalidateQueries({ queryKey: ["maintenance-my-bookings"] });
      Alert.alert(
        isNe ? "धन्यवाद!" : "Thank You!",
        isNe ? "तपाईंको रेटिङ सेभ भयो।" : "Your rating has been saved.",
      );
    },
  });

  const openCategorySheet = (cat: ServiceCategoryDto, defaultUrgency: BookingUrgency = "NOW") => {
    setSelectedCategory(cat);
    setUrgency(defaultUrgency);
    setRequestModalOpen(true);
  };

  // Radar markers on the free OpenStreetMap
  const radarMarkers: OsmMapMarker[] = useMemo(() => {
    const list: OsmMapMarker[] = [];
    if (userLocation) {
      list.push({
        id: "me",
        lat: userLocation.latitude,
        lng: userLocation.longitude,
        label: isNe ? "मेरो घर" : "You",
        kind: "customer",
      });
    }
    for (const m of nearbyMistris) {
      list.push({
        id: m.id,
        lat: m.latitude,
        lng: m.longitude,
        label: m.fullName.split(" ")[0] || "Mistri",
        sublabel: `${m.categoryNames.slice(0, 2).join(", ")}${m.distanceKm ? ` · ${m.distanceKm} km` : ""}`,
        kind: "mistri",
      });
    }
    return list;
  }, [userLocation, nearbyMistris, isNe]);

  // Live Uber Tracking markers when a booking is active
  const trackingMarkers: OsmMapMarker[] = useMemo(() => {
    if (!activeBooking) return [];
    const list: OsmMapMarker[] = [];
    if (activeBooking.latitude !== null && activeBooking.longitude !== null) {
      list.push({
        id: "home",
        lat: activeBooking.latitude,
        lng: activeBooking.longitude,
        label: isNe ? "मेरो घर" : "Your Home",
        sublabel: activeBooking.address,
        kind: "customer",
      });
    }
    if (activeBooking.providerLiveLat !== null && activeBooking.providerLiveLng !== null) {
      list.push({
        id: "mistri-live",
        lat: activeBooking.providerLiveLat,
        lng: activeBooking.providerLiveLng,
        label: activeBooking.assignedProvider?.fullName.split(" ")[0] || "Mistri",
        sublabel:
          activeBooking.providerEtaMinutes !== null
            ? `~${activeBooking.providerEtaMinutes} ${dict.mistri.arrivingIn}`
            : undefined,
        kind: "mistri-live",
      });
    }
    return list;
  }, [activeBooking, isNe, dict.mistri.arrivingIn]);

  const trackingRoute = useMemo<Array<[number, number]> | null>(() => {
    if (
      activeBooking &&
      activeBooking.latitude !== null &&
      activeBooking.longitude !== null &&
      activeBooking.providerLiveLat !== null &&
      activeBooking.providerLiveLng !== null
    ) {
      return [
        [activeBooking.providerLiveLat, activeBooking.providerLiveLng],
        [activeBooking.latitude, activeBooking.longitude],
      ];
    }
    return null;
  }, [activeBooking]);

  const statusHeadline = (status: string) => {
    switch (status) {
      case "SEARCHING":
      case "REQUESTED":
        return dict.mistri.searchingMistris;
      case "OFFERS_RECEIVED":
        return dict.mistri.offersReceivedTitle;
      case "ASSIGNED":
      case "EN_ROUTE":
        return dict.mistri.mistriOnTheWay;
      case "ARRIVED":
        return dict.mistri.mistriArrived;
      case "IN_PROGRESS":
        return dict.mistri.workInProgress;
      case "COMPLETED":
        return dict.mistri.jobCompleted;
      default:
        return status;
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={categoriesQuery.isRefetching || myBookingsQuery.isRefetching}
            tintColor={colors.primary}
            onRefresh={() => {
              void categoriesQuery.refetch();
              void nearbyMistrisQuery.refetch();
              if (session) void myBookingsQuery.refetch();
            }}
          />
        }
      >
        <LocationBar compact />

        {/* LIVE UBER ACTIVE REQUEST / TRACKING PANEL */}
        {activeBooking ? (
          <Card
            style={{
              marginBottom: 14,
              gap: 12,
              borderColor: colors.primary,
              borderWidth: 1.5,
            }}
          >
            <View style={styles.liveTopRow}>
              <View style={{ flex: 1 }}>
                <Badge
                  label={`${activeBooking.bookingCode} · ${activeBooking.categoryName}`}
                  tone={activeBooking.urgency === "EMERGENCY" ? "warning" : "primary"}
                  icon="radio-outline"
                />
                <Text
                  style={{
                    color: colors.text,
                    fontSize: fs(18.5),
                    fontWeight: "900",
                    marginTop: 6,
                  }}
                >
                  {statusHeadline(activeBooking.status)}
                </Text>
              </View>
              {activeBooking.providerEtaMinutes !== null &&
              activeBooking.assignedProvider ? (
                <View style={styles.etaBadge}>
                  <Text style={styles.etaNum}>{activeBooking.providerEtaMinutes}</Text>
                  <Text style={styles.etaUnit}>{isNe ? "मि." : "min"}</Text>
                </View>
              ) : null}
            </View>

            {/* Free OSM Live Tracking Map */}
            {activeBooking.latitude !== null && activeBooking.longitude !== null ? (
              <FreeOsmMapView
                centerLat={activeBooking.latitude}
                centerLng={activeBooking.longitude}
                zoom={15}
                height={200}
                markers={trackingMarkers}
                routeLine={trackingRoute}
              />
            ) : null}

            {/* Searching state + 3-Min Kalanki Safety Net */}
            {["SEARCHING", "REQUESTED"].includes(activeBooking.status) ? (
              <View style={styles.searchingBox}>
                <Text
                  style={{
                    color: "#7c2d12",
                    fontSize: fs(13.5),
                    lineHeight: lh(13.5, 1.45),
                    fontWeight: "600",
                  }}
                >
                  {dict.mistri.searchingSub}
                </Text>
                {activeBooking.kalankiFallbackAlertedAt ? (
                  <View style={styles.fallbackPill}>
                    <Ionicons name="shield-checkmark" size={ico(16)} color="#047857" />
                    <Text style={{ color: "#065f46", fontSize: fs(12.5), fontWeight: "800", flex: 1 }}>
                      {isNe
                        ? "कलंकी अफिसलाई सूचना गइसक्यो — छिट्टै मिस्त्री खटाइँदैछ!"
                        : "Kalanki Dispatch Desk alerted — assigning a verified Mistri now!"}
                    </Text>
                  </View>
                ) : null}
                <View style={{ flexDirection: "row", gap: 8 }}>
                  <Button
                    title={isNe ? "कलंकी अफिस कल" : "Call Kalanki Desk"}
                    icon="call-outline"
                    variant="outline"
                    size="sm"
                    onPress={() =>
                      void Linking.openURL(`tel:${PLATFORM_SUPPORT_CONFIG.primaryPhone}`)
                    }
                    style={{ flex: 1 }}
                  />
                  <Button
                    title={dict.common.cancel}
                    variant="outline"
                    size="sm"
                    loading={cancelMutation.isPending}
                    onPress={() =>
                      Alert.alert(
                        isNe ? "अनुरोध रद्द गर्ने?" : "Cancel Request?",
                        isNe ? "के तपाईं यो अनुरोध रद्द गर्न चाहनुहुन्छ?" : "Cancel this repair request?",
                        [
                          { text: isNe ? "होइन" : "No", style: "cancel" },
                          {
                            text: isNe ? "रद्द गर्नुहोस्" : "Cancel",
                            style: "destructive",
                            onPress: () => cancelMutation.mutate(activeBooking.id),
                          },
                        ],
                      )
                    }
                  />
                </View>
              </View>
            ) : null}

            {/* Incoming inDrive/Uber Mistri Offers */}
            {activeBooking.status === "OFFERS_RECEIVED" && activeBooking.offers.length > 0 ? (
              <View style={{ gap: 10 }}>
                {activeBooking.offers
                  .filter((o) => o.status === "PENDING")
                  .map((offer) => (
                    <View
                      key={offer.id}
                      style={[
                        styles.offerCard,
                        { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
                      ]}
                    >
                      <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                        <View style={[styles.avatarCircle, { backgroundColor: colors.primarySoft }]}>
                          <Ionicons name="construct" size={ico(20)} color={colors.primary} />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={{ color: colors.text, fontSize: fs(16), fontWeight: "900" }}>
                            {offer.providerName}
                          </Text>
                          <Text style={{ color: colors.textMuted, fontSize: fs(12.5), fontWeight: "700" }}>
                            ★ {offer.providerAvgRating > 0 ? offer.providerAvgRating.toFixed(1) : "5.0"} ·{" "}
                            {offer.providerExperienceYears} {isNe ? "वर्ष अनुभव" : "yrs exp"}
                            {offer.distanceKm !== null ? ` · ${offer.distanceKm} km` : ""}
                          </Text>
                        </View>
                        <View style={styles.offerEtaPill}>
                          <Text style={{ color: "#065f46", fontSize: fs(13), fontWeight: "900" }}>
                            {offer.etaMinutes} {isNe ? "मि." : "min"}
                          </Text>
                        </View>
                      </View>

                      <Text style={{ color: colors.text, fontSize: fs(13.5), fontWeight: "700" }}>
                        {offer.inspectOnSite
                          ? `🔍 ${dict.mistri.inspectOnSite}`
                          : `💰 ${
                              offer.estimatedTotalNpr
                                ? `${dict.mistri.estTotal}: Rs. ${offer.estimatedTotalNpr.toLocaleString()}`
                                : offer.estimatedVisitNpr
                                  ? `${dict.mistri.estVisit}: Rs. ${offer.estimatedVisitNpr.toLocaleString()}`
                                  : dict.mistri.inspectOnSite
                            }`}
                      </Text>

                      {offer.message ? (
                        <Text style={{ color: colors.textMuted, fontSize: fs(13) }}>
                          “{offer.message}”
                        </Text>
                      ) : null}

                      <Button
                        title={dict.mistri.confirmMistri}
                        icon="checkmark-circle"
                        loading={acceptOfferMutation.isPending}
                        onPress={() =>
                          acceptOfferMutation.mutate({
                            bookingId: activeBooking.id,
                            offerId: offer.id,
                          })
                        }
                      />
                    </View>
                  ))}
              </View>
            ) : null}

            {/* Confirmed Mistri Card (Call + WhatsApp + Free Maps) */}
            {activeBooking.assignedProvider ? (
              <View style={styles.confirmedMistriBox}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                  <View style={[styles.avatarCircle, { backgroundColor: "#dcfce7" }]}>
                    <Ionicons name="person" size={ico(22)} color="#047857" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: "#064e3b", fontSize: fs(16.5), fontWeight: "900" }}>
                      {activeBooking.assignedProvider.fullName}
                    </Text>
                    <Text style={{ color: "#047857", fontSize: fs(13), fontWeight: "700" }}>
                      ★{" "}
                      {activeBooking.assignedProvider.avgRating > 0
                        ? activeBooking.assignedProvider.avgRating.toFixed(1)
                        : "5.0"}{" "}
                      · {activeBooking.assignedProvider.experienceYears}{" "}
                      {isNe ? "वर्ष अनुभव" : "yrs exp"} · {activeBooking.assignedProvider.phone}
                    </Text>
                  </View>
                </View>

                <View style={{ flexDirection: "row", gap: 8 }}>
                  <Button
                    title={dict.mistri.callMistri}
                    icon="call"
                    size="sm"
                    onPress={() =>
                      void Linking.openURL(`tel:${activeBooking.assignedProvider!.phone}`)
                    }
                    style={{ flex: 1 }}
                  />
                  <Button
                    title={dict.mistri.whatsappMistri}
                    icon="logo-whatsapp"
                    variant="outline"
                    size="sm"
                    onPress={() =>
                      void Linking.openURL(
                        `https://wa.me/977${activeBooking.assignedProvider!.phone
                          .replace(/\D/g, "")
                          .slice(-10)}?text=${encodeURIComponent(
                          `Namaste ${activeBooking.assignedProvider!.fullName}, Mistri Sewa booking ${activeBooking.bookingCode}`,
                        )}`,
                      )
                    }
                    style={{ flex: 1 }}
                  />
                </View>
              </View>
            ) : null}
          </Card>
        ) : null}

        {/* POST-COMPLETION 1-TAP STAR RATING */}
        {!activeBooking && unreviewedCompleted ? (
          <Card style={{ marginBottom: 14, gap: 10, borderColor: "#f59e0b", borderWidth: 1.5 }}>
            <Text style={{ color: colors.text, fontSize: fs(17), fontWeight: "900" }}>
              ⭐ {dict.mistri.rateMistri}: {unreviewedCompleted.assignedProvider?.fullName}
            </Text>
            <View style={{ flexDirection: "row", gap: 10, justifyContent: "center" }}>
              {[1, 2, 3, 4, 5].map((star) => (
                <Pressable key={star} onPress={() => setReviewStars(star)} hitSlop={8}>
                  <Ionicons
                    name={star <= reviewStars ? "star" : "star-outline"}
                    size={ico(34)}
                    color="#f59e0b"
                  />
                </Pressable>
              ))}
            </View>
            <Field
              value={reviewComment}
              onChangeText={setReviewComment}
              placeholder={
                isNe ? "मिस्त्रीको काम कस्तो लाग्यो? (ऐच्छिक)" : "How was the repair? (Optional)"
              }
            />
            <Button
              title={isNe ? "रेटिङ पठाउनुहोस्" : "Submit Rating"}
              icon="checkmark-circle-outline"
              loading={reviewMutation.isPending}
              onPress={() => reviewMutation.mutate(unreviewedCompleted.id)}
            />
          </Card>
        ) : null}

        {/* FREE OSM LIVE RADAR MAP OF NEARBY ONLINE MISTRIS */}
        {!activeBooking ? (
          <Card style={{ marginBottom: 14, gap: 10 }}>
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6, flex: 1 }}>
                <Ionicons name="radio" size={ico(18)} color="#059669" />
                <Text style={{ color: colors.text, fontSize: fs(15.5), fontWeight: "900" }}>
                  {dict.mistri.nearbyOnlineMistris}
                </Text>
              </View>
              <Badge
                label={`${nearbyMistris.length} ${isNe ? "अनलाइन" : "Online"}`}
                tone="success"
              />
            </View>

            <FreeOsmMapView
              centerLat={userLocation?.latitude ?? 27.6933}
              centerLng={userLocation?.longitude ?? 85.2816}
              zoom={13}
              height={195}
              markers={radarMarkers}
            />

            {nearbyMistris.length === 0 ? (
              <Text style={{ color: colors.textMuted, fontSize: fs(12.5), fontWeight: "600" }}>
                {dict.mistri.noNearbyOnline}
              </Text>
            ) : null}
          </Card>
        ) : null}

        {/* PULSING EMERGENCY SOS CARD */}
        {emergencyCat ? (
          <Pressable
            onPress={() => openCategorySheet(emergencyCat, "EMERGENCY")}
            style={({ pressed }) => [
              styles.sosBanner,
              { opacity: pressed ? 0.92 : 1 },
            ]}
          >
            <View style={styles.sosIconCircle}>
              <Ionicons name="flash" size={ico(26)} color="#ffffff" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: "#ffffff", fontSize: fs(17.5), fontWeight: "900" }}>
                🚨 {dict.mistri.emergencySos}
              </Text>
              <Text
                style={{
                  color: "#fee2e2",
                  fontSize: fs(12.5),
                  fontWeight: "600",
                  marginTop: 2,
                  lineHeight: lh(12.5, 1.35),
                }}
              >
                {dict.mistri.emergencySub}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={ico(22)} color="#ffffff" />
          </Pressable>
        ) : null}

        {/* BIG VISUAL NEPAL TRADE GRID (ULTRA-SIMPLE FOR EVERY HOMEOWNER) */}
        <Text
          style={{
            color: colors.text,
            fontSize: fs(18),
            fontWeight: "900",
            marginBottom: 10,
            marginTop: 4,
          }}
        >
          {dict.mistri.chooseProblem}
        </Text>

        {categoriesQuery.isLoading ? (
          <View style={styles.catGrid}>
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <SkeletonBox key={n} width="48%" height={106} radius={16} />
            ))}
          </View>
        ) : (
          <View style={styles.catGrid}>
            {standardCategories.map((cat) => {
                const iconSpec = getCategoryIcon(cat.iconName);
                return (
              <Pressable
                key={cat.id}
                onPress={() => openCategorySheet(cat, "NOW")}
                style={({ pressed }) => [
                  styles.catTile,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    opacity: pressed ? 0.88 : 1,
                  },
                ]}
              >
                <View style={[styles.catIconWrap, { backgroundColor: iconSpec.bg || colors.primarySoft }]}>
                  <Ionicons
                    name={iconSpec.icon}
                    size={ico(26)}
                    color={iconSpec.tint || colors.primary}
                  />
                </View>
                <Text
                  style={{
                    color: colors.text,
                    fontSize: fs(14.5),
                    fontWeight: "900",
                    textAlign: "center",
                    lineHeight: lh(14.5, 1.25),
                  }}
                  numberOfLines={2}
                >
                  {cat.name}
                </Text>
              </Pressable>
                );
            })}
          </View>
        )}

        {/* MISTRI MODE INVITE BANNER AT BOTTOM */}
        {onSwitchToMistri ? (
          <Pressable
            onPress={onSwitchToMistri}
            style={({ pressed }) => [
              styles.mistriJoinBanner,
              { opacity: pressed ? 0.9 : 1 },
            ]}
          >
            <Ionicons name="hammer" size={ico(24)} color="#fef3c7" />
            <View style={{ flex: 1 }}>
              <Text style={{ color: "#ffffff", fontSize: fs(15.5), fontWeight: "900" }}>
                {isNe ? "के तपाईं मिस्त्री हुनुहुन्छ?" : "Are you a skilled Mistri?"}
              </Text>
              <Text style={{ color: "#cbd5e1", fontSize: fs(12.5), fontWeight: "600", marginTop: 2 }}>
                {isNe
                  ? "मिस्त्री मोडमा जानुहोस् र आफ्नो क्षेत्रको मर्मत काम लिनुहोस्"
                  : "Switch to Mistri Mode & receive nearby repair jobs free"}
              </Text>
            </View>
            <Ionicons name="arrow-forward-circle" size={ico(26)} color="#fb923c" />
          </Pressable>
        ) : null}
      </ScrollView>

      {/* 1-STEP UBER REPAIR REQUEST MODAL */}
      <Modal
        visible={requestModalOpen}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setRequestModalOpen(false)}
      >
        <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
          <View
            style={[
              styles.modalBar,
              { backgroundColor: colors.surface, borderBottomColor: colors.border },
            ]}
          >
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flex: 1 }}>
              {selectedCategory ? (
                <Ionicons
                  name={getCategoryIcon(selectedCategory.iconName).icon}
                  size={ico(22)}
                  color={colors.primary}
                />
              ) : null}
              <Text style={{ color: colors.text, fontSize: fs(16.5), fontWeight: "900", flex: 1 }}>
                {selectedCategory?.name || dict.mistri.requestMistriFree}
              </Text>
            </View>
            <Pressable
              onPress={() => setRequestModalOpen(false)}
              hitSlop={10}
              style={[styles.closeCircle, { backgroundColor: colors.surfaceMuted }]}
            >
              <Ionicons name="close" size={ico(20)} color={colors.text} />
            </Pressable>
          </View>

          <ScrollView
            contentContainerStyle={{ padding: 16, paddingBottom: 44, gap: 14 }}
            keyboardShouldPersistTaps="handled"
          >
            {/* Urgency Picker */}
            <Card style={{ gap: 8 }}>
              <Text style={{ color: colors.text, fontSize: fs(14.5), fontWeight: "900" }}>
                {dict.mistri.whenNeeded}
              </Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
                <Chip
                  label={dict.mistri.urgencyEmergency}
                  icon="flash"
                  active={urgency === "EMERGENCY"}
                  onPress={() => setUrgency("EMERGENCY")}
                />
                <Chip
                  label={dict.mistri.urgencyNow}
                  icon="time-outline"
                  active={urgency === "NOW"}
                  onPress={() => setUrgency("NOW")}
                />
                <Chip
                  label={dict.mistri.urgencyScheduled}
                  icon="calendar-outline"
                  active={urgency === "SCHEDULED"}
                  onPress={() => setUrgency("SCHEDULED")}
                />
              </View>
            </Card>

            {/* Quick Problem Chips + Description */}
            <Card style={{ gap: 10 }}>
              <Text style={{ color: colors.text, fontSize: fs(14.5), fontWeight: "900" }}>
                {dict.mistri.problemHint}
              </Text>
              {selectedCategory ? (
                <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
                  {getQuickIssues(selectedCategory.slug, isNe).map((txt) => (
                    <Chip
                      key={txt}
                      label={txt}
                      active={issueDescription === txt}
                      onPress={() => setIssueDescription(txt)}
                    />
                  ))}
                </View>
              ) : null}
              <Field
                value={issueDescription}
                onChangeText={setIssueDescription}
                multiline
                placeholder={dict.mistri.problemHint}
              />
              <PhotoPickerField
                purpose="maintenance-photos"
                urls={issuePhotos}
                onChange={setIssuePhotos}
                maxPhotos={3}
                label={dict.mistri.photoOptional}
              />
            </Card>

            {/* Exact House Pin on 100% Free OpenStreetMap */}
            <Card style={{ gap: 10 }}>
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                <Text style={{ color: colors.text, fontSize: fs(14.5), fontWeight: "900", flex: 1 }}>
                  {dict.mistri.pinYourHouse}
                </Text>
                <Button
                  title={detectingLocation ? "..." : "GPS"}
                  icon="locate"
                  size="sm"
                  variant="outline"
                  loading={detectingLocation}
                  onPress={async () => {
                    pendingGpsRef.current = true;
                    const ok = await requestExactLocation();
                    if (!ok) pendingGpsRef.current = false;
                  }}
                />
              </View>

              <FreeOsmMapView
                centerLat={pinCoords?.lat ?? userLocation?.latitude ?? 27.6933}
                centerLng={pinCoords?.lng ?? userLocation?.longitude ?? 85.2816}
                zoom={15}
                height={190}
                selectable
                markers={[
                  {
                    id: "house-pin",
                    lat: pinCoords?.lat ?? userLocation?.latitude ?? 27.6933,
                    lng: pinCoords?.lng ?? userLocation?.longitude ?? 85.2816,
                    label: isNe ? "मेरो घर" : "House Pin",
                    kind: "customer",
                  },
                ]}
                onPickLocation={(coords) => setPinCoords(coords)}
              />

              <Text style={{ color: "#047857", fontSize: fs(12), fontWeight: "700" }}>
                🔒 {dict.mistri.exactPinAfterConfirm}
              </Text>

              <Field
                label={isNe ? "टोल / ठेगाना *" : "Tole / Address *"}
                icon="location-outline"
                value={address}
                onChangeText={setAddress}
                placeholder={isNe ? "जस्तै: कलंकी चोक, काठमाडौं" : "e.g., Kalanki Chowk, Kathmandu"}
              />
              <Field
                label={isNe ? "नजिकको चिनारी (ऐच्छिक)" : "Nearby Landmark (Optional)"}
                icon="flag-outline"
                value={landmark}
                onChangeText={setLandmark}
                placeholder={isNe ? "जस्तै: नापी कार्यालय अगाडि" : "e.g., Near Bhatbhateni"}
              />
              <Field
                label={isNe ? "तपाईंको नाम *" : "Your Name *"}
                icon="person-outline"
                value={contactName}
                onChangeText={setContactName}
              />
              <Field
                label={isNe ? "मोबाइल नम्बर *" : "Mobile Number *"}
                icon="call-outline"
                keyboardType="phone-pad"
                value={contactPhone}
                onChangeText={setContactPhone}
                placeholder="98XXXXXXXX"
              />
            </Card>

            <Button
              title={dict.mistri.requestMistriFree}
              icon="paper-plane"
              loading={createBookingMutation.isPending}
              onPress={() => {
                if (!requireAuth(() => createBookingMutation.mutate())) return;
                createBookingMutation.mutate();
              }}
            />

            <Button
              title={isNe ? "वा कलंकी अफिसमा सिधै ह्वाट्सएप गर्नुहोस्" : "Or WhatsApp Kalanki Office Directly"}
              icon="logo-whatsapp"
              variant="outline"
              size="sm"
              onPress={() =>
                void Linking.openURL(
                  buildPlatformWhatsAppUrl(
                    `Namaste Mistri Sewa, I need ${selectedCategory?.nameEn || "home repair"} at ${address || "Kathmandu"}: ${issueDescription}`,
                  ),
                )
              }
            />
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 14, paddingBottom: 120 },
  liveTopRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 10,
  },
  etaBadge: {
    backgroundColor: "#047857",
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 8,
    alignItems: "center",
    minWidth: 56,
  },
  etaNum: { color: "#ffffff", fontSize: 19, fontWeight: "900" },
  etaUnit: { color: "#d1fae5", fontSize: 11, fontWeight: "800" },
  searchingBox: {
    backgroundColor: "#fff7ed",
    borderColor: "#fed7aa",
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
    gap: 10,
  },
  fallbackPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#ecfdf5",
    borderColor: "#a7f3d0",
    borderWidth: 1,
    borderRadius: 10,
    padding: 8,
  },
  offerCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    gap: 8,
  },
  avatarCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  offerEtaPill: {
    backgroundColor: "#d1fae5",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  confirmedMistriBox: {
    backgroundColor: "#ecfdf5",
    borderColor: "#6ee7b7",
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
    gap: 10,
  },
  sosBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: "#dc2626",
    borderRadius: 18,
    padding: 15,
    marginBottom: 14,
    shadowColor: "#dc2626",
    shadowOpacity: 0.25,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 5,
  },
  sosIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "rgba(255,255,255,0.22)",
    alignItems: "center",
    justifyContent: "center",
  },
  catGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    gap: 10,
  },
  catTile: {
    width: "48.3%",
    borderRadius: 18,
    borderWidth: 1.2,
    paddingVertical: 16,
    paddingHorizontal: 10,
    alignItems: "center",
    justifyContent: "center",
    gap: 9,
  },
  catIconWrap: {
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  mistriJoinBanner: {
    marginTop: 18,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: "#0f2744",
    borderRadius: 18,
    padding: 15,
  },
  modalBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    gap: 8,
  },
  closeCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
  },
});
