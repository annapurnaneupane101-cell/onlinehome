import React, { useEffect, useState } from "react";
import {
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { formatNpr } from "@onlinehome/i18n";
import {
  Badge,
  Button,
  CachedImage,
  Card,
  Chip,
  EmptyState,
  ErrorState,
  PropertyCardSkeleton,
  SearchBar,
  useDebouncedValue,
  useTheme,
  ViewModeToggle,
} from "@onlinehome/mobile-ui";
import { calculateDistanceKm, formatDistanceLabel } from "@onlinehome/schemas";
import { LocationBar, StickyPostDock, useMobileApp } from "@onlinehome/mobile-features";

const PROPERTY_TYPES = ["All", "Room", "Flat", "House", "Land", "Shutter"] as const;

const PROPERTY_SEARCH_WORDS_EN = [
  "Kalanki, Kathmandu",
  "Baneshwor 2BHK Flat",
  "House in Lalitpur",
  "Room for Rent",
  "Shop Shutter",
] as const;

const PROPERTY_SEARCH_WORDS_NE = [
  "कलंकी, काठमाडौं",
  "बानेश्वर फ्ल्याट",
  "ललितपुरमा घर",
  "भाडामा कोठा",
  "पसल सटर",
] as const;

export default function PropertiesTabScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ action?: string }>();
  const { colors, fs, lh, ico } = useTheme();
  const { publicData, openWebTool, dict, locale, userLocation } = useMobileApp();

  const [action, setAction] = useState<"all" | "Rent" | "Sell">("all");
  const [propertyType, setPropertyType] = useState<string>("All");
  const [search, setSearch] = useState("");
  const [viewMode, setViewMode] = useState<"card" | "compact">("card");
  const debouncedSearch = useDebouncedValue(search, 350);

  useEffect(() => {
    if (params.action === "Rent" || params.action === "Sell") {
      setAction(params.action);
    }
  }, [params.action]);

  const query = useQuery({
    queryKey: ["properties", locale, action, propertyType, debouncedSearch],
    queryFn: () =>
      publicData.listProperties({
        action,
        propertyType: propertyType === "All" ? undefined : propertyType,
        search: debouncedSearch.trim() || undefined,
        limit: 30,
      }),
  });

  const items = query.data?.data ?? [];
  const totalCount = query.data?.total ?? items.length;
  const hasFilters = action !== "all" || propertyType !== "All" || search.trim().length > 0;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View
        style={[
          styles.filters,
          { backgroundColor: colors.surface, borderBottomColor: colors.borderSubtle },
        ]}
      >
        <LocationBar compact />
        <View style={styles.searchRow}>
          <SearchBar
            value={search}
            onChangeText={setSearch}
            placeholder={dict.properties.searchPlaceholder}
            animatedPrefix={locale === "ne" ? "खोज्नुहोस्:" : "Search By"}
            animatedWords={
              locale === "ne" ? PROPERTY_SEARCH_WORDS_NE : PROPERTY_SEARCH_WORDS_EN
            }
            accentColor="#059669"
            prominent
            style={{ flex: 1 }}
          />
          <Pressable
            onPress={() =>
              openWebTool({
                path: "/all-properties",
                title: locale === "ne" ? "नक्सा दृश्य" : "Interactive Map View",
              })
            }
            style={({ pressed }) => [
              styles.mapBtn,
              {
                backgroundColor: colors.primarySoft,
                borderColor: "#a7f3d0",
                opacity: pressed ? 0.85 : 1,
              },
            ]}
            accessibilityLabel="Open interactive map"
          >
            <Ionicons name="map" size={ico(20)} color={colors.primary} />
            <Text style={{ color: colors.primary, fontSize: fs(13), fontWeight: "800" }}>
              {locale === "ne" ? "नक्सा" : "Map"}
            </Text>
          </Pressable>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <Chip
            label={dict.properties.all}
            icon="apps-outline"
            active={action === "all"}
            onPress={() => setAction("all")}
          />
          <Chip
            label={dict.properties.rent}
            icon="bed-outline"
            active={action === "Rent"}
            onPress={() => setAction("Rent")}
          />
          <Chip
            label={dict.properties.sell}
            icon="home-outline"
            active={action === "Sell"}
            onPress={() => setAction("Sell")}
          />
        </ScrollView>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingVertical: 1 }}
        >
          {PROPERTY_TYPES.map((pt) => (
            <Chip
              key={pt}
              label={pt === "All" ? (locale === "ne" ? "सबै प्रकार" : "All Types") : pt}
              active={propertyType === pt}
              onPress={() => setPropertyType(pt)}
            />
          ))}
        </ScrollView>

        <View style={styles.ctaRow}>
          <Button
            title={dict.nav.requestProperty}
            icon="megaphone-outline"
            variant="ghost"
            size="sm"
            onPress={() => router.push("/property/request")}
            style={{ flex: 1 }}
          />
        </View>

        <View style={styles.countRow}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flex: 1 }}>
            {!query.isLoading && !query.isError ? (
              <Text style={[styles.countText, { color: colors.textMuted, fontSize: fs(13.5) }]}>
                {totalCount} {locale === "ne" ? "प्रोपर्टी भेटियो" : "properties"}
              </Text>
            ) : null}
            {hasFilters ? (
              <Pressable
                onPress={() => {
                  setAction("all");
                  setPropertyType("All");
                  setSearch("");
                }}
              >
                <Text style={{ color: colors.primary, fontSize: fs(13), fontWeight: "800" }}>
                  {locale === "ne" ? "फिल्टर हटाउनुहोस्" : "Clear"}
                </Text>
              </Pressable>
            ) : null}
          </View>
          <ViewModeToggle mode={viewMode} onChange={setViewMode} />
        </View>
      </View>

      {query.isLoading ? (
        <ScrollView contentContainerStyle={styles.list}>
          <PropertyCardSkeleton />
          <PropertyCardSkeleton />
          <PropertyCardSkeleton />
        </ScrollView>
      ) : query.isError ? (
        <ScrollView contentContainerStyle={styles.list}>
          <ErrorState
            title={locale === "ne" ? "प्रोपर्टी लोड हुन सकेन" : "Couldn't load properties"}
            message={
              query.error instanceof Error
                ? query.error.message
                : dict.errors.INTERNAL_ERROR
            }
            retryLabel={dict.common.retry}
            onRetry={() => void query.refetch()}
          />
        </ScrollView>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={query.isRefetching}
              tintColor={colors.primary}
              onRefresh={() => void query.refetch()}
            />
          }
          ListEmptyComponent={
            <EmptyState
              icon="business-outline"
              title={dict.properties.empty}
              subtitle={
                hasFilters
                  ? locale === "ne"
                    ? "फिल्टर परिवर्तन गरेर फेरि प्रयास गर्नुहोस्।"
                    : "Try adjusting or clearing your filters."
                  : undefined
              }
              actionLabel={
                hasFilters
                  ? locale === "ne"
                    ? "फिल्टर हटाउनुहोस्"
                    : "Clear Filters"
                  : undefined
              }
              onAction={
                hasFilters
                  ? () => {
                      setAction("all");
                      setPropertyType("All");
                      setSearch("");
                    }
                  : undefined
              }
            />
          }
          renderItem={({ item }) => {
            const distanceText =
              userLocation && item.coordinates
                ? formatDistanceLabel(
                    calculateDistanceKm(
                      userLocation.latitude,
                      userLocation.longitude,
                      item.coordinates.lat,
                      item.coordinates.lng,
                    ),
                    locale,
                  )
                : null;

            return viewMode === "compact" ? (
              <Pressable
                onPress={() => router.push(`/property/${item.id}`)}
                style={({ pressed }) => [
                  { marginBottom: 10 },
                  pressed && { opacity: 0.93 },
                ]}
              >
                <Card noPadding>
                  <View style={styles.compactRow}>
                    <View style={styles.compactThumbWrap}>
                      <CachedImage
                        uri={item.images[0]}
                        style={styles.compactThumb}
                        placeholderIcon="business-outline"
                      />
                      <View style={styles.compactBadge}>
                        <Text allowFontScaling={false} style={styles.compactBadgeText}>
                          {item.action}
                        </Text>
                      </View>
                    </View>
                    <View style={styles.compactBody}>
                      <Text
                        style={{ color: colors.primary, fontSize: fs(17), fontWeight: "900" }}
                        numberOfLines={1}
                      >
                        {formatNpr(item.price, locale)}
                        {item.action.toLowerCase() === "rent" ? ` ${dict.properties.perMonth}` : ""}
                      </Text>
                      <Text
                        style={{
                          color: colors.text,
                          fontSize: fs(15),
                          lineHeight: lh(15, 1.25),
                          fontWeight: "800",
                          marginTop: 2,
                        }}
                        numberOfLines={1}
                      >
                        {item.title}
                      </Text>
                      <View style={styles.locRow}>
                        <Ionicons name="location" size={ico(14)} color={colors.primary} />
                        <Text
                          style={{ color: colors.textMuted, fontSize: fs(13), flex: 1 }}
                          numberOfLines={1}
                        >
                          {item.address}
                        </Text>
                        {distanceText ? (
                          <Text
                            style={{
                              color: colors.primary,
                              fontSize: fs(11.5),
                              fontWeight: "800",
                            }}
                          >
                            {distanceText}
                          </Text>
                        ) : null}
                      </View>
                      <View style={styles.compactSpecs}>
                        <Text style={{ color: colors.primary, fontSize: fs(12.5), fontWeight: "800" }}>
                          {item.propertyType}
                        </Text>
                        {item.rooms ? (
                          <Text style={{ color: colors.textMuted, fontSize: fs(12.5), fontWeight: "700" }}>
                            · {item.rooms} {dict.properties.rooms}
                          </Text>
                        ) : null}
                        {item.bathrooms ? (
                          <Text style={{ color: colors.textMuted, fontSize: fs(12.5), fontWeight: "700" }}>
                            · {item.bathrooms} Bath
                          </Text>
                        ) : null}
                      </View>
                    </View>
                  </View>
                </Card>
              </Pressable>
            ) : (
              <Pressable
                onPress={() => router.push(`/property/${item.id}`)}
                style={({ pressed }) => [
                  { marginBottom: 15 },
                  pressed && { opacity: 0.94, transform: [{ scale: 0.99 }] },
                ]}
              >
                <Card noPadding>
                  <View style={styles.thumbWrap}>
                    <CachedImage
                      uri={item.images[0]}
                      style={styles.thumb}
                      placeholderIcon="business-outline"
                    />
                    <View style={styles.thumbTopRow}>
                      <Badge label={item.action} tone="dark" />
                      {item.isFeatured ? (
                        <Badge
                          label={locale === "ne" ? "विशेष" : "Featured"}
                          tone="warning"
                          icon="star"
                        />
                      ) : null}
                    </View>
                    {item.images.length > 0 ? (
                      <View style={styles.photoPill}>
                        <Ionicons name="images-outline" size={14} color="#ffffff" />
                        <Text style={styles.photoPillText}>{item.images.length}</Text>
                      </View>
                    ) : null}
                  </View>

                  <View style={styles.cardBody}>
                    <View style={styles.priceRow}>
                      <View style={{ flexDirection: "row", alignItems: "baseline", gap: 4, flex: 1 }}>
                        <Text
                          style={[styles.price, { color: colors.primary, fontSize: fs(21) }]}
                          numberOfLines={1}
                        >
                          {formatNpr(item.price, locale)}
                        </Text>
                        {item.action.toLowerCase() === "rent" ? (
                          <Text
                            style={{
                              color: colors.textMuted,
                              fontSize: fs(13),
                              fontWeight: "700",
                            }}
                          >
                            {dict.properties.perMonth}
                          </Text>
                        ) : null}
                      </View>
                      <Badge label={item.propertyType} tone="primary" />
                    </View>

                    <Text
                      style={[
                        styles.title,
                        { color: colors.text, fontSize: fs(17.5), lineHeight: lh(17.5, 1.28) },
                      ]}
                      numberOfLines={2}
                    >
                      {item.title}
                    </Text>

                    <View style={styles.locRow}>
                      <Ionicons name="location" size={ico(16)} color={colors.primary} />
                      <Text
                        style={{ color: colors.textMuted, fontSize: fs(14), flex: 1, fontWeight: "600" }}
                        numberOfLines={1}
                      >
                        {item.address}
                      </Text>
                      {distanceText ? (
                        <View
                          style={{
                            backgroundColor: colors.primarySoft,
                            paddingHorizontal: 8,
                            paddingVertical: 3,
                            borderRadius: 999,
                          }}
                        >
                          <Text
                            style={{
                              color: colors.primary,
                              fontSize: fs(12),
                              fontWeight: "800",
                            }}
                          >
                            {distanceText}
                          </Text>
                        </View>
                      ) : null}
                    </View>

                    <View style={[styles.specsRow, { borderTopColor: colors.borderSubtle }]}>
                      {item.rooms ? (
                        <View style={styles.specChip}>
                          <Ionicons name="bed-outline" size={ico(16)} color={colors.primary} />
                          <Text style={[styles.specText, { color: colors.text, fontSize: fs(13.5) }]}>
                            {item.rooms} {dict.properties.rooms}
                          </Text>
                        </View>
                      ) : null}
                      {item.bathrooms ? (
                        <View style={styles.specChip}>
                          <Ionicons name="water-outline" size={ico(16)} color={colors.primary} />
                          <Text style={[styles.specText, { color: colors.text, fontSize: fs(13.5) }]}>
                            {item.bathrooms}
                          </Text>
                        </View>
                      ) : null}
                      {item.parking ? (
                        <View style={styles.specChip}>
                          <Ionicons name="car-outline" size={ico(16)} color={colors.primary} />
                          <Text
                            style={[styles.specText, { color: colors.text, fontSize: fs(13.5) }]}
                            numberOfLines={1}
                          >
                            {item.parking}
                          </Text>
                        </View>
                      ) : null}
                      {item.area ? (
                        <View style={styles.specChip}>
                          <Ionicons name="resize-outline" size={ico(16)} color={colors.primary} />
                          <Text
                            style={[styles.specText, { color: colors.text, fontSize: fs(13.5) }]}
                            numberOfLines={1}
                          >
                            {item.area}
                          </Text>
                        </View>
                      ) : null}
                    </View>
                  </View>
                </Card>
              </Pressable>
            );
          }}
        />
      )}

      <StickyPostDock
        mode="property"
        onPostProperty={() => router.push("/property/add")}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  filters: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 10,
    gap: 8,
    borderBottomWidth: 1,
  },
  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  mapBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    minHeight: 48,
    paddingHorizontal: 12,
    borderRadius: 14,
    borderWidth: 1.5,
  },
  ctaRow: { flexDirection: "row", gap: 8, marginTop: 1 },
  countRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 2,
    gap: 8,
  },
  countText: { fontWeight: "800" },
  list: { padding: 16, paddingBottom: 195 },
  compactRow: { flexDirection: "row", alignItems: "stretch" },
  compactThumbWrap: { position: "relative", width: 112, minHeight: 112 },
  compactThumb: { width: 112, height: "100%", minHeight: 112 },
  compactBadge: {
    position: "absolute",
    top: 6,
    left: 6,
    backgroundColor: "rgba(15, 23, 42, 0.8)",
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  compactBadgeText: { color: "#ffffff", fontSize: 10.5, fontWeight: "800" },
  compactBody: { flex: 1, padding: 11, justifyContent: "center" },
  compactSpecs: { flexDirection: "row", flexWrap: "wrap", gap: 5, marginTop: 4 },
  thumbWrap: { position: "relative", width: "100%", height: 204 },
  thumb: { width: "100%", height: 204 },
  thumbTopRow: {
    position: "absolute",
    top: 12,
    left: 12,
    right: 12,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  photoPill: {
    position: "absolute",
    bottom: 10,
    right: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(15, 23, 42, 0.78)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  photoPillText: { color: "#ffffff", fontSize: 12.5, fontWeight: "800" },
  cardBody: { padding: 15 },
  priceRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  price: { fontWeight: "900", letterSpacing: -0.3 },
  title: { fontWeight: "800", marginTop: 5 },
  locRow: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 5 },
  specsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 14,
    marginTop: 12,
    paddingTop: 11,
    borderTopWidth: 1,
  },
  specChip: { flexDirection: "row", alignItems: "center", gap: 5 },
  specText: { fontWeight: "700" },
});
