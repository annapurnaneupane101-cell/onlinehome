import React, { useEffect, useState } from "react";
import {
  Alert,
  Linking,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  BookingStatusStepper,
  Button,
  Card,
  Chip,
  EmptyState,
  ErrorState,
  Field,
  getCategoryIcon,
  SectionHeader,
  SkeletonBox,
  useTheme,
} from "@onlinehome/mobile-ui";
import { LocationBar, useMobileApp } from "@onlinehome/mobile-features";
import { PhotoPickerField } from "@onlinehome/mobile-features/uploads";
import type { PreferredSlot } from "@onlinehome/schemas";

const SLOTS: PreferredSlot[] = [
  "MORNING_8_11",
  "MIDDAY_11_14",
  "AFTERNOON_14_17",
  "EVENING_17_20",
];

function getFutureDateIso(daysAhead: number): string {
  return new Date(Date.now() + daysAhead * 86_400_000).toISOString().slice(0, 10);
}

export default function ServicesTabScreen() {
  const params = useLocalSearchParams<{ categoryId?: string }>();
  const { colors, fs, lh, ico } = useTheme();
  const {
    api,
    publicData,
    authMe,
    dict,
    locale,
    session,
    requireAuth,
    openAuthModal,
    userLocation,
  } = useMobileApp();
  const qc = useQueryClient();

  const [tab, setTab] = useState<"book" | "bookings">("book");
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(null);
  const [addressEn, setAddressEn] = useState(userLocation?.fullAddress || "");
  const [contactName, setContactName] = useState(authMe?.fullName || "");
  const [contactPhone, setContactPhone] = useState(authMe?.phone || "");

  useEffect(() => {
    if (userLocation?.fullAddress && !addressEn.trim()) {
      setAddressEn(userLocation.fullAddress);
    }
  }, [userLocation?.fullAddress, addressEn]);

  useEffect(() => {
    if (authMe?.phone && !contactPhone.trim()) {
      setContactPhone(authMe.phone);
    }
  }, [authMe?.phone, contactPhone]);
  const [issueTitleEn, setIssueTitleEn] = useState("");
  const [issueDescriptionEn, setIssueDescriptionEn] = useState("");
  const [issuePhotos, setIssuePhotos] = useState<string[]>([]);
  const [preferredDate, setPreferredDate] = useState(() => getFutureDateIso(1));
  const [preferredSlot, setPreferredSlot] = useState<PreferredSlot>("MORNING_8_11");

  useEffect(() => {
    if (params.categoryId) {
      const parsed = Number(params.categoryId);
      if (Number.isInteger(parsed) && parsed > 0) {
        setSelectedCategoryId(parsed);
        setTab("book");
      }
    }
  }, [params.categoryId]);

  const categoriesQuery = useQuery({
    queryKey: ["maintenance-categories", locale],
    queryFn: () => publicData.listServiceCategories(),
  });

  const bookingsQuery = useQuery({
    queryKey: ["maintenance-my-bookings", locale],
    queryFn: () => api.maintenance.myBookings(),
    enabled: Boolean(session),
  });

  const categories = categoriesQuery.data?.data ?? [];
  const activeCategoryId = selectedCategoryId ?? categories[0]?.id ?? null;
  const activeCategory = categories.find((c) => c.id === activeCategoryId) ?? null;
  const myBookings = bookingsQuery.data?.data ?? [];

  const bookMutation = useMutation({
    mutationFn: () => {
      if (!activeCategoryId) throw new Error("Select a category");
      return api.maintenance.createBooking({
        categoryId: activeCategoryId,
        addressEn,
        latitude: userLocation?.latitude ?? null,
        longitude: userLocation?.longitude ?? null,
        contactName: contactName || authMe?.fullName || "Customer",
        contactPhone,
        issueTitleEn,
        issueDescriptionEn,
        issuePhotos,
        preferredDate,
        preferredSlot,
        paymentPreference: "PAY_ON_VISIT",
      });
    },
    onSuccess: (res) => {
      void qc.invalidateQueries({ queryKey: ["maintenance-my-bookings"] });
      setIssueTitleEn("");
      setIssueDescriptionEn("");
      setIssuePhotos([]);
      Alert.alert(
        locale === "ne" ? "अनुरोध दर्ता भयो" : "Request Confirmed",
        locale === "ne"
          ? `कोड: ${res.data.bookingCode} — हाम्रो कलंकी टोलीले छिट्टै कल गर्नेछ।`
          : `Code: ${res.data.bookingCode} — Our Kalanki team will call you shortly.`,
      );
      setTab("bookings");
    },
    onError: (err) => {
      Alert.alert(
        "Booking Failed",
        err instanceof Error ? err.message : "Check fields and retry.",
      );
    },
  });

  const quickDates = [
    { label: locale === "ne" ? "भोलि" : "Tomorrow", iso: getFutureDateIso(1) },
    { label: locale === "ne" ? "पर्सी" : "+2 Days", iso: getFutureDateIso(2) },
    { label: locale === "ne" ? "३ दिनपछि" : "+3 Days", iso: getFutureDateIso(3) },
  ];

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={styles.scroll}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={categoriesQuery.isRefetching || bookingsQuery.isRefetching}
          tintColor={colors.primary}
          onRefresh={() => {
            void categoriesQuery.refetch();
            if (session) void bookingsQuery.refetch();
          }}
        />
      }
    >
      {/* Exact Location Bar (auto-fills Mistri Sewa dispatch address & GPS) */}
      <LocationBar compact />

      {/* Segmented Switcher */}
      <View
        style={[
          styles.segmented,
          { backgroundColor: colors.surfaceMuted, borderColor: colors.borderSubtle },
        ]}
      >
        <Pressable
          onPress={() => setTab("book")}
          style={[
            styles.segBtn,
            tab === "book" && [styles.segBtnActive, { backgroundColor: colors.surface }],
          ]}
        >
          <Ionicons
            name="construct"
            size={ico(18)}
            color={tab === "book" ? colors.primary : colors.textMuted}
          />
          <Text
            style={[
              styles.segText,
              { color: tab === "book" ? colors.primary : colors.textMuted, fontSize: fs(14) },
            ]}
            numberOfLines={1}
          >
            {locale === "ne" ? "सेवा बुक" : "Book Service"}
          </Text>
        </Pressable>

        <Pressable
          onPress={() => setTab("bookings")}
          style={[
            styles.segBtn,
            tab === "bookings" && [styles.segBtnActive, { backgroundColor: colors.surface }],
          ]}
        >
          <Ionicons
            name="receipt-outline"
            size={ico(18)}
            color={tab === "bookings" ? colors.primary : colors.textMuted}
          />
          <Text
            style={[
              styles.segText,
              { color: tab === "bookings" ? colors.primary : colors.textMuted, fontSize: fs(14) },
            ]}
            numberOfLines={1}
          >
            {dict.maintenance.myBookings}
            {myBookings.length > 0 ? ` (${myBookings.length})` : ""}
          </Text>
        </Pressable>
      </View>

      {tab === "book" ? (
        <View style={{ gap: 14 }}>
          <SectionHeader
            title={dict.maintenance.title}
            icon="construct"
            subtitle={dict.maintenance.subtitle}
          />

          {categoriesQuery.isLoading ? (
            <View style={styles.catGrid}>
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <SkeletonBox key={n} width="48%" height={118} radius={16} />
              ))}
            </View>
          ) : categoriesQuery.isError ? (
            <ErrorState
              title={locale === "ne" ? "सेवा सूची लोड हुन सकेन" : "Couldn't load categories"}
              message={
                categoriesQuery.error instanceof Error
                  ? categoriesQuery.error.message
                  : dict.errors.INTERNAL_ERROR
              }
              retryLabel={dict.common.retry}
              onRetry={() => void categoriesQuery.refetch()}
            />
          ) : (
            <View style={styles.catGrid}>
              {categories.map((cat) => {
                const selected = activeCategoryId === cat.id;
                const ic = getCategoryIcon(cat.iconName || cat.slug);
                return (
                  <Pressable
                    key={cat.id}
                    onPress={() => setSelectedCategoryId(cat.id)}
                    style={({ pressed }) => [
                      styles.catCard,
                      {
                        borderColor: selected ? colors.primary : colors.borderSubtle,
                        backgroundColor: selected ? colors.primarySoft : colors.surface,
                      },
                      pressed && { transform: [{ scale: 0.97 }] },
                    ]}
                  >
                    <View style={styles.catCardTop}>
                      <View style={[styles.catIconCircle, { backgroundColor: ic.bg }]}>
                        <Ionicons name={ic.icon} size={ico(25)} color={ic.tint} />
                      </View>
                      {selected ? (
                        <Ionicons name="checkmark-circle" size={ico(22)} color={colors.primary} />
                      ) : null}
                    </View>
                    <Text
                      style={[
                        styles.catTitle,
                        { color: colors.text, fontSize: fs(15), lineHeight: lh(15, 1.25) },
                      ]}
                      numberOfLines={2}
                    >
                      {cat.name}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          )}

          <Card>
            <View style={styles.formHeader}>
              <Ionicons name="clipboard-outline" size={ico(21)} color={colors.primary} />
              <Text style={[styles.formHeading, { color: colors.text, fontSize: fs(16.5) }]}>
                {activeCategory ? `${activeCategory.name} · ` : ""}
                {dict.maintenance.bookingDetails}
              </Text>
            </View>

            <Field
              label="Address *"
              icon="location-outline"
              value={addressEn}
              onChangeText={setAddressEn}
              placeholder="Street, Tole, City (e.g. Kalanki, Kathmandu)"
            />
            <Field
              label="Contact Name *"
              icon="person-outline"
              value={contactName}
              onChangeText={setContactName}
            />
            <Field
              label="Contact Phone *"
              icon="call-outline"
              value={contactPhone}
              onChangeText={setContactPhone}
              keyboardType="phone-pad"
              placeholder="98XXXXXXXX"
            />
            <Field
              label="Issue Summary *"
              icon="build-outline"
              value={issueTitleEn}
              onChangeText={setIssueTitleEn}
              placeholder="Kitchen sink pipe leaking"
            />
            <Field
              label="Detailed Description *"
              icon="document-text-outline"
              value={issueDescriptionEn}
              onChangeText={setIssueDescriptionEn}
              multiline
              placeholder="Explain the issue so the technician brings the right tools..."
            />

            <PhotoPickerField
              label={locale === "ne" ? "समस्याका फोटोहरू (ऐच्छिक)" : "Issue Photos (Optional)"}
              purpose="maintenance-photos"
              urls={issuePhotos}
              onChange={setIssuePhotos}
              maxPhotos={5}
            />

            <Text style={[styles.subLabel, { color: colors.text, fontSize: fs(14.5) }]}>
              {dict.maintenance.schedule}
            </Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={{ marginBottom: 10 }}
            >
              {quickDates.map((d) => (
                <Chip
                  key={d.iso}
                  label={`${d.label} (${d.iso.slice(5)})`}
                  icon="calendar-outline"
                  active={preferredDate === d.iso}
                  onPress={() => setPreferredDate(d.iso)}
                />
              ))}
            </ScrollView>
            <Field
              label="Preferred Date (YYYY-MM-DD) *"
              icon="calendar-outline"
              value={preferredDate}
              onChangeText={setPreferredDate}
            />

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={{ marginBottom: 14 }}
            >
              {SLOTS.map((slot) => (
                <Chip
                  key={slot}
                  label={dict.maintenance.slots[slot]}
                  icon="time-outline"
                  active={preferredSlot === slot}
                  onPress={() => setPreferredSlot(slot)}
                />
              ))}
            </ScrollView>

            <Button
              title={dict.maintenance.submitBooking}
              icon="checkmark-circle-outline"
              loading={bookMutation.isPending}
              onPress={() => requireAuth(() => bookMutation.mutate())}
            />
          </Card>
        </View>
      ) : !session ? (
        <Card style={{ gap: 14, alignItems: "center", paddingVertical: 26 }}>
          <Ionicons name="lock-closed-outline" size={ico(34)} color={colors.primary} />
          <Text style={{ color: colors.text, fontSize: fs(17), fontWeight: "900" }}>
            {dict.auth.welcomeBack}
          </Text>
          <Button
            title={dict.nav.login}
            icon="log-in-outline"
            onPress={() => openAuthModal()}
            style={{ width: "100%" }}
          />
        </Card>
      ) : bookingsQuery.isLoading ? (
        <View style={{ gap: 12 }}>
          <SkeletonBox height={150} radius={18} />
          <SkeletonBox height={150} radius={18} />
        </View>
      ) : bookingsQuery.isError ? (
        <ErrorState
          title={locale === "ne" ? "बुकिङ लोड हुन सकेन" : "Couldn't load bookings"}
          message={
            bookingsQuery.error instanceof Error
              ? bookingsQuery.error.message
              : dict.errors.INTERNAL_ERROR
          }
          retryLabel={dict.common.retry}
          onRetry={() => void bookingsQuery.refetch()}
        />
      ) : myBookings.length === 0 ? (
        <EmptyState
          icon="construct-outline"
          title={dict.maintenance.noBookings}
          actionLabel={locale === "ne" ? "सेवा बुक गर्नुहोस्" : "Book a Technician"}
          onAction={() => setTab("book")}
        />
      ) : (
        myBookings.map((b) => (
          <Card key={b.id} style={{ marginBottom: 13, gap: 9 }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <Text style={{ fontWeight: "900", color: colors.primary, fontSize: fs(13.5) }}>
                {b.bookingCode}
              </Text>
              <Text style={{ fontSize: fs(13), color: colors.textMuted, fontWeight: "700" }}>
                {b.preferredDate}
              </Text>
            </View>

            <Text style={{ fontSize: fs(18), fontWeight: "900", color: colors.text }}>
              {b.categoryName}
            </Text>
            <Text style={{ fontSize: fs(14.5), color: colors.text, fontWeight: "600" }}>
              {b.issueTitle}
            </Text>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
              <Ionicons name="location" size={ico(16)} color={colors.primary} />
              <Text style={{ fontSize: fs(13.5), color: colors.textMuted, flex: 1 }}>
                {b.address}
              </Text>
            </View>

            <BookingStatusStepper status={b.status} labels={dict.maintenance.status} />

            {b.assignedProvider ? (
              <Button
                title={`Call Tech: ${b.assignedProvider.fullName} (${b.assignedProvider.phone})`}
                icon="call-outline"
                variant="secondary"
                size="sm"
                onPress={() => void Linking.openURL(`tel:${b.assignedProvider!.phone}`)}
              />
            ) : null}
          </Card>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 16, paddingBottom: 120 },
  segmented: {
    flexDirection: "row",
    borderRadius: 14,
    padding: 4,
    borderWidth: 1,
    marginBottom: 16,
    gap: 4,
  },
  segBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    minHeight: 44,
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: 11,
  },
  segBtnActive: {
    shadowColor: "#0f172a",
    shadowOpacity: 0.06,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  segText: { fontWeight: "800" },
  catGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    gap: 10,
  },
  catCard: {
    width: "48.3%",
    borderWidth: 1.5,
    borderRadius: 18,
    padding: 14,
    gap: 7,
    shadowColor: "#0f172a",
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  catCardTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  catIconCircle: {
    width: 46,
    height: 46,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
  },
  catTitle: { fontWeight: "900" },
  formHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    marginBottom: 14,
  },
  formHeading: { fontWeight: "900", flex: 1 },
  subLabel: { fontWeight: "800", marginBottom: 8, marginTop: 4 },
  payOption: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    borderWidth: 1.5,
    borderRadius: 14,
    padding: 14,
  },
});
