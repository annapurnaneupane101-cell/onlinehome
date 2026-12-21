import React, { useState } from "react";
import {
  Dimensions,
  FlatList,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQuery } from "@tanstack/react-query";
import { formatNpr } from "@onlinehome/i18n";
import { buildPlatformWhatsAppUrl } from "@onlinehome/schemas";
import {
  Badge,
  Button,
  CachedImage,
  Card,
  ErrorState,
  SkeletonBox,
  useTheme,
} from "@onlinehome/mobile-ui";
import { useMobileApp } from "@onlinehome/mobile-features";

const SCREEN_WIDTH = Dimensions.get("window").width;

export default function PropertyDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors, fs, lh, ico } = useTheme();
  const { api, authMe, session, publicData, openWebTool, openAuthModal, dict, locale } =
    useMobileApp();
  const [activeSlide, setActiveSlide] = useState(0);

  const query = useQuery({
    queryKey: [
      "property",
      id,
      locale,
      Boolean(session),
      Boolean(authMe?.exactLocationApproved),
    ],
    queryFn: async () => {
      if (session) {
        try {
          return await api.properties.getById(String(id));
        } catch {
          // Fallback to direct public read if API unreachable
        }
      }
      return publicData.getPropertyById(String(id));
    },
    enabled: Boolean(id),
  });

  if (query.isLoading) {
    return (
      <ScrollView
        style={{ flex: 1, backgroundColor: colors.background }}
        contentContainerStyle={{ paddingBottom: 40 }}
      >
        <SkeletonBox height={280} radius={0} />
        <View style={{ padding: 16, gap: 12 }}>
          <SkeletonBox width="48%" height={26} />
          <SkeletonBox width="90%" height={22} />
          <SkeletonBox width="65%" height={16} />
          <SkeletonBox width="100%" height={120} radius={16} />
        </View>
      </ScrollView>
    );
  }

  if (query.isError || !query.data?.data) {
    return (
      <ScrollView
        style={{ flex: 1, backgroundColor: colors.background }}
        contentContainerStyle={{ padding: 16 }}
      >
        <ErrorState
          title={locale === "ne" ? "प्रोपर्टी विवरण लोड हुन सकेन" : "Couldn't load property"}
          message={
            query.error instanceof Error ? query.error.message : dict.errors.NOT_FOUND
          }
          retryLabel={dict.common.retry}
          onRetry={() => void query.refetch()}
        />
      </ScrollView>
    );
  }

  const item = query.data.data;
  const photos = item.images.length > 0 ? item.images : [null];
  const isSale = item.action.toLowerCase().includes("sell") || item.action.toLowerCase().includes("sale");

  const handleGalleryScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const idx = Math.round(e.nativeEvent.contentOffset.x / SCREEN_WIDTH);
    if (idx !== activeSlide) setActiveSlide(idx);
  };

  const specs: Array<{
    icon: React.ComponentProps<typeof Ionicons>["name"];
    label: string;
    value: string;
  }> = [];
  if (item.rooms) {
    specs.push({
      icon: "bed-outline",
      label: dict.properties.rooms,
      value: String(item.rooms),
    });
  }
  if (item.bathrooms) {
    specs.push({
      icon: "water-outline",
      label: dict.properties.bathrooms,
      value: item.bathrooms,
    });
  }
  if (item.parking) {
    specs.push({
      icon: "car-outline",
      label: dict.properties.parking,
      value: item.parking,
    });
  }
  if (item.area) {
    specs.push({
      icon: "resize-outline",
      label: locale === "ne" ? "क्षेत्रफल" : "Area",
      value: item.area,
    });
  }
  if (item.petsAllowed) {
    specs.push({
      icon: "paw-outline",
      label: locale === "ne" ? "पाल्तु जनावर" : "Pets",
      value: item.petsAllowed,
    });
  }
  if (item.khaliHuneDate) {
    specs.push({
      icon: "calendar-outline",
      label: locale === "ne" ? "खाली मिति" : "Available",
      value: item.khaliHuneDate,
    });
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: 130 + insets.bottom }}
        showsVerticalScrollIndicator={false}
      >
        {/* Full-Width Swipeable Photo Gallery */}
        <View style={styles.galleryWrap}>
          <FlatList
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            data={photos}
            keyExtractor={(uri, idx) => `${uri ?? "empty"}-${idx}`}
            onMomentumScrollEnd={handleGalleryScroll}
            renderItem={({ item: uri }) => (
              <CachedImage
                uri={uri}
                style={{ width: SCREEN_WIDTH, height: 284 }}
                placeholderIcon="business-outline"
              />
            )}
          />
          <View style={styles.galleryTopBadges}>
            <Badge label={`${item.action} · ${item.propertyType}`} tone="dark" />
            {item.isFeatured ? (
              <Badge
                label={locale === "ne" ? "विशेष" : "Featured"}
                tone="warning"
                icon="star"
              />
            ) : null}
          </View>
          {item.images.length > 1 ? (
            <View style={styles.counterPill}>
              <Ionicons name="images-outline" size={14} color="#ffffff" />
              <Text style={styles.counterText}>
                {activeSlide + 1} / {item.images.length}
              </Text>
            </View>
          ) : null}
        </View>

        <View style={styles.content}>
          <Card style={{ gap: 11, marginBottom: 14 }}>
            <Text
              style={[
                styles.title,
                { color: colors.text, fontSize: fs(22), lineHeight: lh(22, 1.25) },
              ]}
            >
              {item.title}
            </Text>

            <View style={styles.locRow}>
              <Ionicons name="location" size={ico(18)} color={colors.primary} />
              <Text
                style={[
                  styles.address,
                  { color: colors.textMuted, fontSize: fs(15), lineHeight: lh(15, 1.3) },
                ]}
              >
                {item.address}
              </Text>
            </View>

            <View style={styles.priceBanner}>
              <Text style={[styles.priceBig, { color: colors.primary, fontSize: fs(25) }]}>
                {formatNpr(item.price, locale)}
              </Text>
              {!isSale ? (
                <Text style={{ color: colors.textMuted, fontSize: fs(14), fontWeight: "700" }}>
                  {dict.properties.perMonth}
                </Text>
              ) : null}
            </View>

            {specs.length > 0 ? (
              <View style={styles.specsGrid}>
                {specs.map((s) => (
                  <View
                    key={s.label}
                    style={[
                      styles.specBox,
                      {
                        backgroundColor: colors.background,
                        borderColor: colors.borderSubtle,
                      },
                    ]}
                  >
                    <Ionicons name={s.icon} size={ico(20)} color={colors.primary} />
                    <Text style={[styles.specLabel, { color: colors.textMuted, fontSize: fs(12) }]}>
                      {s.label}
                    </Text>
                    <Text
                      style={[styles.specVal, { color: colors.text, fontSize: fs(14) }]}
                      numberOfLines={1}
                    >
                      {s.value}
                    </Text>
                  </View>
                ))}
              </View>
            ) : null}

            {item.waterTypes.length > 0 ? (
              <View style={styles.waterRow}>
                {item.waterTypes.map((wt) => (
                  <Badge key={wt} label={wt} tone="accent" icon="water-outline" />
                ))}
              </View>
            ) : null}
          </Card>

          {/* Kista / EMI Calculator Smart Hybrid Shortcut for For-Sale properties */}
          {isSale ? (
            <Pressable
              onPress={() =>
                openWebTool({
                  path: "/kistacalculator",
                  title: locale === "ne" ? "किस्ता क्याल्कुलेटर" : "Kista / EMI Loan Calculator",
                })
              }
              style={({ pressed }) => [
                { marginBottom: 14 },
                pressed && { opacity: 0.9 },
              ]}
            >
              <Card style={[styles.calcCard, { backgroundColor: "#eff6ff", borderColor: "#bfdbfe" }]}>
                <View style={styles.calcIconWrap}>
                  <Ionicons name="calculator" size={ico(24)} color="#1d4ed8" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: "#1e3a8a", fontSize: fs(16), fontWeight: "900" }}>
                    {locale === "ne" ? "मासिक किस्ता (EMI) गणना गर्नुहोस्" : "Calculate Monthly Kista / EMI"}
                  </Text>
                  <Text style={{ color: "#3b82f6", fontSize: fs(13), fontWeight: "600", marginTop: 2 }}>
                    {locale === "ne"
                      ? "नेपाल बैंक ब्याजदर अनुसार तुरुन्त हिसाब"
                      : "Estimate monthly home loan payments in Nepal"}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={ico(20)} color="#1d4ed8" />
              </Card>
            </Pressable>
          ) : null}

          {item.description ? (
            <Card style={{ marginBottom: 14, gap: 8 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 7 }}>
                <Ionicons name="document-text-outline" size={ico(19)} color={colors.primary} />
                <Text style={[styles.sectionLabel, { color: colors.text, fontSize: fs(16.5) }]}>
                  {locale === "ne" ? "विवरण" : "Description"}
                </Text>
              </View>
              <Text
                style={{
                  color: colors.text,
                  fontSize: fs(15),
                  lineHeight: lh(15, 1.48),
                }}
              >
                {item.description}
              </Text>
            </Card>
          ) : null}

          {/* Privacy-Protected (~150m Offset) or Kalanki-Approved Exact Location Card */}
          <Card
            style={[
              {
                marginBottom: 14,
                gap: 9,
                backgroundColor: item.isExactLocationUnlocked ? "#ecfdf5" : "#fffbeb",
                borderColor: item.isExactLocationUnlocked ? "#6ee7b7" : "#fde68a",
              },
            ]}
          >
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 8,
              }}
            >
              <View style={{ flexDirection: "row", alignItems: "center", gap: 7, flex: 1 }}>
                <Ionicons
                  name={item.isExactLocationUnlocked ? "shield-checkmark" : "lock-closed"}
                  size={ico(20)}
                  color={item.isExactLocationUnlocked ? "#047857" : "#b45309"}
                />
                <Text
                  style={{
                    color: item.isExactLocationUnlocked ? "#064e3b" : "#78350f",
                    fontSize: fs(15.5),
                    fontWeight: "900",
                    flex: 1,
                  }}
                >
                  {item.isExactLocationUnlocked
                    ? dict.location.exactUnlockedBadge
                    : dict.location.approxPrivacyBadge}
                </Text>
              </View>
              <Badge
                label={
                  item.isExactLocationUnlocked
                    ? locale === "ne"
                      ? "प्रमाणित"
                      : "Verified"
                    : locale === "ne"
                      ? "~१५० मि."
                      : "~150m Offset"
                }
                tone={item.isExactLocationUnlocked ? "success" : "warning"}
              />
            </View>

            {item.isExactLocationUnlocked ? (
              <>
                <Text
                  style={{
                    color: "#065f46",
                    fontSize: fs(14),
                    lineHeight: lh(14, 1.42),
                    fontWeight: "700",
                  }}
                >
                  {item.realAddress || item.address}
                </Text>
                {item.coordinates ? (
                  <Button
                    title={
                      locale === "ne"
                        ? "Google Maps मा सही लोकेसन खोल्नुहोस्"
                        : "Open Exact Pin in Maps"
                    }
                    icon="navigate-outline"
                    size="sm"
                    onPress={() =>
                      void Linking.openURL(
                        `https://www.google.com/maps?q=${encodeURIComponent(
                          `${item.coordinates!.lat},${item.coordinates!.lng}`,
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
                      onPress={() => openAuthModal()}
                      style={{ flex: 1 }}
                    />
                  ) : null}
                  <Button
                    title={
                      locale === "ne" ? "कलंकी अफिस सम्पर्क" : "Contact Kalanki Office"
                    }
                    icon="logo-whatsapp"
                    size="sm"
                    onPress={() =>
                      void Linking.openURL(
                        buildPlatformWhatsAppUrl(
                          `Namaste OnlineHome Kalanki Office, I would like exact location access for Property #${item.id}: ${item.title}.${
                            authMe?.email ? ` Account: ${authMe.email}` : ""
                          }`,
                        ),
                      )
                    }
                    style={{ flex: 1 }}
                  />
                </View>
                <Pressable
                  onPress={() =>
                    openWebTool({
                      path: `/view-listing/${item.id}`,
                      title:
                        locale === "ne"
                          ? "अनुमानित नक्सा क्षेत्र"
                          : "Approximate Area Map",
                    })
                  }
                  style={({ pressed }) => [
                    {
                      flexDirection: "row",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 6,
                      backgroundColor: "#047857",
                      borderRadius: 11,
                      paddingVertical: 10,
                      marginTop: 2,
                      opacity: pressed ? 0.88 : 1,
                    },
                  ]}
                >
                  <Ionicons name="map-outline" size={ico(18)} color="#ffffff" />
                  <Text style={{ color: "#ffffff", fontSize: fs(14), fontWeight: "900" }}>
                    {locale === "ne"
                      ? "नक्सामा अनुमानित क्षेत्र हेर्नुहोस्"
                      : "View Approximate Area on Map"}
                  </Text>
                </Pressable>
              </>
            )}
          </Card>

          <Card
            style={[
              styles.privacyCard,
              { backgroundColor: colors.primarySoft, borderColor: "#a7f3d0" },
            ]}
          >
            <Ionicons name="shield-checkmark" size={ico(24)} color={colors.primary} />
            <Text
              style={{
                flex: 1,
                color: "#065f46",
                fontSize: fs(13.5),
                lineHeight: lh(13.5),
                fontWeight: "700",
              }}
            >
              {dict.properties.privacyNotice}
            </Text>
          </Card>
        </View>
      </ScrollView>

      {/* Sticky Bottom Booking CTA Bar */}
      <View
        style={[
          styles.stickyBar,
          {
            backgroundColor: colors.surface,
            borderTopColor: colors.border,
            paddingBottom: Math.max(insets.bottom, 12),
          },
        ]}
      >
        <View style={{ flex: 1 }}>
          <Text style={{ color: colors.textMuted, fontSize: 12, fontWeight: "700" }}>
            {item.action}
          </Text>
          <Text
            style={{ color: colors.primary, fontSize: fs(19), fontWeight: "900" }}
            numberOfLines={1}
          >
            {formatNpr(item.price, locale)}
          </Text>
        </View>
        <Button
          title={dict.properties.requestShowing}
          icon="calendar-outline"
          onPress={() => router.push("/property/request")}
          style={{ flex: 1.45 }}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  galleryWrap: { position: "relative", width: "100%", height: 284, backgroundColor: "#e2e8f0" },
  galleryTopBadges: {
    position: "absolute",
    top: 14,
    left: 14,
    right: 14,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  counterPill: {
    position: "absolute",
    bottom: 12,
    right: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(15, 23, 42, 0.8)",
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 999,
  },
  counterText: { color: "#ffffff", fontSize: 13, fontWeight: "800" },
  content: { padding: 16 },
  title: { fontWeight: "900", letterSpacing: -0.3 },
  locRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  address: { flex: 1, fontWeight: "600" },
  priceBanner: { flexDirection: "row", alignItems: "baseline", gap: 5, marginTop: 2 },
  priceBig: { fontWeight: "900", letterSpacing: -0.4 },
  specsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 6,
  },
  specBox: {
    width: "31%",
    borderRadius: 13,
    borderWidth: 1,
    padding: 11,
    gap: 4,
  },
  specLabel: { fontWeight: "700" },
  specVal: { fontWeight: "900" },
  waterRow: { flexDirection: "row", flexWrap: "wrap", gap: 7, marginTop: 4 },
  calcCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  calcIconWrap: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: "#dbeafe",
    alignItems: "center",
    justifyContent: "center",
  },
  sectionLabel: { fontWeight: "900" },
  privacyCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
  },
  stickyBar: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    borderTopWidth: 1,
    paddingHorizontal: 16,
    paddingTop: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    shadowColor: "#0f172a",
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: -4 },
    elevation: 10,
  },
});
