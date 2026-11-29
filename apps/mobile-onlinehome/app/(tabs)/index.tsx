import React from "react";
import {
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { formatNpr } from "@onlinehome/i18n";
import {
  Badge,
  CachedImage,
  Card,
  ErrorState,
  getCategoryIcon,
  JobCardSkeleton,
  PropertyCardSkeleton,
  SectionHeader,
  SkeletonBox,
  TypewriterPlaceholder,
  useTheme,
} from "@onlinehome/mobile-ui";
import { AppSupportFooter, StickyPostDock, useMobileApp } from "@onlinehome/mobile-features";

const HERO_SEARCH_WORDS_EN = [
  "Kalanki, Kathmandu",
  "2BHK Flat for Rent",
  "House in Lalitpur",
  "Plumber & Electrician",
  "Jobs in Nepal",
] as const;

const HERO_SEARCH_WORDS_NE = [
  "कलंकी, काठमाडौं",
  "२ कोठा फ्ल्याट भाडा",
  "ललितपुरमा घर",
  "प्लम्बर / बिजुली मर्मत",
  "नेपालमा रोजगारी",
] as const;

export default function OnlineHomeHubScreen() {
  const router = useRouter();
  const { colors, fs, lh, ico } = useTheme();
  const { publicData, openWebTool, dict, locale } = useMobileApp();

  const featuredProps = useQuery({
    queryKey: ["home-properties", locale],
    queryFn: () => publicData.listProperties({ limit: 8 }),
  });

  const categoriesQuery = useQuery({
    queryKey: ["maintenance-categories", locale],
    queryFn: () => publicData.listServiceCategories(),
  });

  const featuredJobs = useQuery({
    queryKey: ["home-jobs", locale],
    queryFn: () => publicData.listJobs({ limit: 5 }),
  });

  const isRefreshing =
    featuredProps.isRefetching ||
    categoriesQuery.isRefetching ||
    featuredJobs.isRefetching;

  const handleRefresh = () => {
    void Promise.all([
      featuredProps.refetch(),
      categoriesQuery.refetch(),
      featuredJobs.refetch(),
    ]);
  };

  const propItems = featuredProps.data?.data ?? [];
  const categoryItems = categoriesQuery.data?.data ?? [];
  const jobItems = featuredJobs.data?.data ?? [];

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView
        style={{ flex: 1, backgroundColor: colors.background }}
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            tintColor={colors.primary}
            onRefresh={handleRefresh}
          />
        }
      >
      {/* Hero Discovery Banner */}
      <View style={styles.hero}>
        <View style={styles.heroBadge}>
          <Ionicons name="sparkles" size={ico(14)} color="#6ee7b7" />
          <Text style={[styles.heroBadgeText, { fontSize: fs(12) }]} numberOfLines={2}>
            {dict.brand.tagline}
          </Text>
        </View>
        <Text
          style={[
            styles.heroTitle,
            { fontSize: fs(23), lineHeight: lh(23, 1.22) },
          ]}
        >
          {dict.switcher.heading}
        </Text>

        {/* Prominent JobSewa-Style Framed Animated Typewriter Search Card */}
        <Pressable
          onPress={() => router.push("/(tabs)/properties")}
          style={({ pressed }) => [
            styles.heroSearchCard,
            pressed && { opacity: 0.95, transform: [{ scale: 0.99 }] },
          ]}
        >
          <View style={styles.heroSearchInputRow}>
            <Ionicons name="search" size={ico(22)} color="#047857" />
            <View style={{ flex: 1, minWidth: 0 }}>
              <TypewriterPlaceholder
                prefix={locale === "ne" ? "खोज्नुहोस्:" : "Search By"}
                words={locale === "ne" ? HERO_SEARCH_WORDS_NE : HERO_SEARCH_WORDS_EN}
                accentColor="#047857"
                prefixColor="#475569"
                fontSize={fs(15.5)}
              />
            </View>
          </View>
          <View style={styles.heroSearchCtaBtn}>
            <Ionicons name="search" size={ico(18)} color="#ffffff" />
            <Text style={[styles.heroSearchCtaText, { fontSize: fs(15) }]}>
              {locale === "ne" ? "खोज्नुहोस्" : "Search Now"}
            </Text>
          </View>
        </Pressable>
      </View>

      {/* 4-Tile Consumer Quick-Service Grid (Clean 2-Line Titles — Zero Truncation) */}
      <View style={styles.quickGrid}>
        <Pressable
          onPress={() =>
            router.push({ pathname: "/(tabs)/properties", params: { action: "Rent" } })
          }
          style={({ pressed }) => [
            styles.quickTile,
            { backgroundColor: colors.surface, borderColor: colors.borderSubtle },
            pressed && { transform: [{ scale: 0.97 }] },
          ]}
        >
          <View style={[styles.quickIconCircle, { backgroundColor: "#dcfce7" }]}>
            <Ionicons name="bed" size={ico(26)} color="#047857" />
          </View>
          <Text
            style={[
              styles.quickTileTitle,
              { color: colors.text, fontSize: fs(15.5), lineHeight: lh(15.5, 1.2) },
            ]}
            numberOfLines={2}
          >
            {dict.properties.rent}
          </Text>
          <Text
            style={[
              styles.quickTileSub,
              { color: colors.textMuted, fontSize: fs(13), lineHeight: lh(13, 1.25) },
            ]}
            numberOfLines={2}
          >
            {locale === "ne" ? "कोठा र फ्ल्याट" : "Rooms & Flats"}
          </Text>
        </Pressable>

        <Pressable
          onPress={() =>
            router.push({ pathname: "/(tabs)/properties", params: { action: "Sell" } })
          }
          style={({ pressed }) => [
            styles.quickTile,
            { backgroundColor: colors.surface, borderColor: colors.borderSubtle },
            pressed && { transform: [{ scale: 0.97 }] },
          ]}
        >
          <View style={[styles.quickIconCircle, { backgroundColor: "#dbeafe" }]}>
            <Ionicons name="home" size={ico(26)} color="#1d4ed8" />
          </View>
          <Text
            style={[
              styles.quickTileTitle,
              { color: colors.text, fontSize: fs(15.5), lineHeight: lh(15.5, 1.2) },
            ]}
            numberOfLines={2}
          >
            {dict.properties.sell}
          </Text>
          <Text
            style={[
              styles.quickTileSub,
              { color: colors.textMuted, fontSize: fs(13), lineHeight: lh(13, 1.25) },
            ]}
            numberOfLines={2}
          >
            {locale === "ne" ? "घर र जग्गा" : "House & Land"}
          </Text>
        </Pressable>

        <Pressable
          onPress={() => router.push("/(tabs)/services")}
          style={({ pressed }) => [
            styles.quickTile,
            { backgroundColor: colors.surface, borderColor: colors.borderSubtle },
            pressed && { transform: [{ scale: 0.97 }] },
          ]}
        >
          <View style={[styles.quickIconCircle, { backgroundColor: "#cffafe" }]}>
            <Ionicons name="construct" size={ico(26)} color="#0891b2" />
          </View>
          <Text
            style={[
              styles.quickTileTitle,
              { color: colors.text, fontSize: fs(15.5), lineHeight: lh(15.5, 1.2) },
            ]}
            numberOfLines={2}
          >
            {dict.switcher.maintenanceTitle}
          </Text>
          <Text
            style={[
              styles.quickTileSub,
              { color: colors.textMuted, fontSize: fs(13), lineHeight: lh(13, 1.25) },
            ]}
            numberOfLines={2}
          >
            {locale === "ne" ? "प्लम्बर, बिजुली, AC" : "Plumber, AC & Fix"}
          </Text>
        </Pressable>

        <Pressable
          onPress={() => router.push("/(tabs)/jobs")}
          style={({ pressed }) => [
            styles.quickTile,
            { backgroundColor: colors.surface, borderColor: colors.borderSubtle },
            pressed && { transform: [{ scale: 0.97 }] },
          ]}
        >
          <View style={[styles.quickIconCircle, { backgroundColor: "#fef3c7" }]}>
            <Ionicons name="briefcase" size={ico(26)} color="#b45309" />
          </View>
          <Text
            style={[
              styles.quickTileTitle,
              { color: colors.text, fontSize: fs(15.5), lineHeight: lh(15.5, 1.2) },
            ]}
            numberOfLines={2}
          >
            {dict.nav.jobs}
          </Text>
          <Text
            style={[
              styles.quickTileSub,
              { color: colors.textMuted, fontSize: fs(13), lineHeight: lh(13, 1.25) },
            ]}
            numberOfLines={2}
          >
            {locale === "ne" ? "निःशुल्क आवेदन" : "Job Sewa Free Apply"}
          </Text>
        </Pressable>
      </View>

      {/* Smart Hybrid Quick Tools Strip (Map View & Kista Calculator) */}
      <View style={styles.toolsStrip}>
        <Pressable
          onPress={() =>
            openWebTool({
              path: "/all-properties",
              title: locale === "ne" ? "नक्सा दृश्य (Map View)" : "Interactive Map View",
            })
          }
          style={({ pressed }) => [
            styles.toolChip,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              opacity: pressed ? 0.85 : 1,
            },
          ]}
        >
          <View style={[styles.toolChipIcon, { backgroundColor: "#ecfdf5" }]}>
            <Ionicons name="map" size={ico(20)} color="#047857" />
          </View>
          <Text style={[styles.toolChipText, { color: colors.text, fontSize: fs(14) }]} numberOfLines={1}>
            {locale === "ne" ? "नक्सा दृश्य" : "Map View"}
          </Text>
        </Pressable>

        <Pressable
          onPress={() =>
            openWebTool({
              path: "/kistacalculator",
              title: locale === "ne" ? "किस्ता क्याल्कुलेटर" : "Kista / EMI Calculator",
            })
          }
          style={({ pressed }) => [
            styles.toolChip,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              opacity: pressed ? 0.85 : 1,
            },
          ]}
        >
          <View style={[styles.toolChipIcon, { backgroundColor: "#eff6ff" }]}>
            <Ionicons name="calculator" size={ico(20)} color="#1d4ed8" />
          </View>
          <Text style={[styles.toolChipText, { color: colors.text, fontSize: fs(14) }]} numberOfLines={1}>
            {locale === "ne" ? "किस्ता क्याल्कुलेटर" : "EMI Calculator"}
          </Text>
        </Pressable>
      </View>

      {/* Featured Properties Photo Carousel */}
      <SectionHeader
        title={dict.properties.title}
        icon="business"
        subtitle={
          locale === "ne"
            ? "काठमाडौं र नेपालभरका प्रमाणित घर-कोठा"
            : "Verified rooms, flats & homes across Nepal"
        }
        right={
          <Pressable
            onPress={() => router.push("/(tabs)/properties")}
            style={styles.seeAllBtn}
          >
            <Text style={{ color: colors.primary, fontWeight: "800", fontSize: fs(14) }}>
              {locale === "ne" ? "सबै" : "See all"}
            </Text>
            <Ionicons name="chevron-forward" size={ico(16)} color={colors.primary} />
          </Pressable>
        }
      />

      {featuredProps.isLoading ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 22 }}>
          <PropertyCardSkeleton compact />
          <PropertyCardSkeleton compact />
        </ScrollView>
      ) : featuredProps.isError ? (
        <ErrorState
          title={locale === "ne" ? "प्रोपर्टी लोड हुन सकेन" : "Couldn't load properties"}
          message={
            featuredProps.error instanceof Error
              ? featuredProps.error.message
              : dict.errors.INTERNAL_ERROR
          }
          retryLabel={dict.common.retry}
          onRetry={() => void featuredProps.refetch()}
        />
      ) : propItems.length === 0 ? (
        <Card style={{ marginBottom: 20, alignItems: "center", paddingVertical: 20 }}>
          <Text style={{ color: colors.textMuted, fontWeight: "700", fontSize: fs(15) }}>
            {dict.properties.empty}
          </Text>
        </Card>
      ) : (
        <FlatList
          horizontal
          data={propItems}
          keyExtractor={(item) => item.id}
          showsHorizontalScrollIndicator={false}
          snapToInterval={292}
          decelerationRate="fast"
          contentContainerStyle={{ paddingBottom: 6 }}
          style={{ marginBottom: 20, marginHorizontal: -16, paddingHorizontal: 16 }}
          renderItem={({ item }) => (
            <Pressable
              onPress={() => router.push(`/property/${item.id}`)}
              style={({ pressed }) => [
                { width: 280, marginRight: 12 },
                pressed && { opacity: 0.94, transform: [{ scale: 0.985 }] },
              ]}
            >
              <Card noPadding>
                <View style={styles.carouselImgWrap}>
                  <CachedImage
                    uri={item.images[0]}
                    style={styles.carouselImg}
                    placeholderIcon="business-outline"
                  />
                  <View style={styles.imgTopBadges}>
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
                    <View style={styles.photoCountPill}>
                      <Ionicons name="images-outline" size={13} color="#ffffff" />
                      <Text style={styles.photoCountText}>{item.images.length}</Text>
                    </View>
                  ) : null}
                </View>

                <View style={styles.carouselBody}>
                  <View style={styles.priceLine}>
                    <Text
                      style={[styles.carouselPrice, { color: colors.primary, fontSize: fs(19) }]}
                      numberOfLines={1}
                    >
                      {formatNpr(item.price, locale)}
                    </Text>
                    {item.action.toLowerCase() === "rent" ? (
                      <Text style={[styles.perMonth, { color: colors.textMuted, fontSize: fs(12.5) }]}>
                        {dict.properties.perMonth}
                      </Text>
                    ) : null}
                  </View>

                  <Text
                    style={[
                      styles.cardTitle,
                      { color: colors.text, fontSize: fs(16.5), lineHeight: lh(16.5, 1.28) },
                    ]}
                    numberOfLines={1}
                  >
                    {item.title}
                  </Text>

                  <View style={styles.locRow}>
                    <Ionicons name="location" size={ico(15)} color={colors.primary} />
                    <Text
                      style={[styles.locText, { color: colors.textMuted, fontSize: fs(13.5) }]}
                      numberOfLines={1}
                    >
                      {item.address}
                    </Text>
                  </View>

                  <View style={[styles.specStrip, { borderTopColor: colors.borderSubtle }]}>
                    {item.rooms ? (
                      <View style={styles.specItem}>
                        <Ionicons name="bed-outline" size={ico(15)} color={colors.textMuted} />
                        <Text style={[styles.specText, { color: colors.text, fontSize: fs(13) }]}>
                          {item.rooms}
                        </Text>
                      </View>
                    ) : null}
                    {item.bathrooms ? (
                      <View style={styles.specItem}>
                        <Ionicons name="water-outline" size={ico(15)} color={colors.textMuted} />
                        <Text style={[styles.specText, { color: colors.text, fontSize: fs(13) }]}>
                          {item.bathrooms}
                        </Text>
                      </View>
                    ) : null}
                    {item.parking ? (
                      <View style={styles.specItem}>
                        <Ionicons name="car-outline" size={ico(15)} color={colors.textMuted} />
                        <Text
                          style={[styles.specText, { color: colors.text, fontSize: fs(13) }]}
                          numberOfLines={1}
                        >
                          {item.parking}
                        </Text>
                      </View>
                    ) : null}
                    <View style={[styles.specItem, { marginLeft: "auto" }]}>
                      <Text style={[styles.propTypeTag, { color: colors.primary, fontSize: fs(12.5) }]}>
                        {item.propertyType}
                      </Text>
                    </View>
                  </View>
                </View>
              </Card>
            </Pressable>
          )}
        />
      )}

      {/* Home Maintenance Quick Category Strip */}
      <SectionHeader
        title={dict.maintenance.title}
        icon="construct"
        subtitle={
          locale === "ne"
            ? "भरोसायोग्य प्राविधिक · नि:शुल्क अनुरोध पठाउनुहोस्"
            : "Vetted Kathmandu technicians · Submit request free"
        }
        right={
          <Pressable
            onPress={() => router.push("/(tabs)/services")}
            style={styles.seeAllBtn}
          >
            <Text style={{ color: colors.primary, fontWeight: "800", fontSize: fs(14) }}>
              {locale === "ne" ? "बुक" : "Book"}
            </Text>
            <Ionicons name="chevron-forward" size={ico(16)} color={colors.primary} />
          </Pressable>
        }
      />

      {categoriesQuery.isLoading ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 22 }}>
          {[1, 2, 3, 4].map((n) => (
            <SkeletonBox
              key={n}
              width={128}
              height={118}
              radius={16}
              style={{ marginRight: 10 }}
            />
          ))}
        </ScrollView>
      ) : categoryItems.length > 0 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ marginBottom: 22, marginHorizontal: -16, paddingHorizontal: 16 }}
        >
          {categoryItems.map((cat) => {
            const ic = getCategoryIcon(cat.iconName || cat.slug);
            return (
              <Pressable
                key={cat.id}
                onPress={() =>
                  router.push({
                    pathname: "/(tabs)/services",
                    params: { categoryId: String(cat.id) },
                  })
                }
                style={({ pressed }) => [
                  styles.catChipCard,
                  { backgroundColor: colors.surface, borderColor: colors.borderSubtle },
                  pressed && { transform: [{ scale: 0.96 }] },
                ]}
              >
                <View style={[styles.catIconCircle, { backgroundColor: ic.bg }]}>
                  <Ionicons name={ic.icon} size={ico(26)} color={ic.tint} />
                </View>
                <Text
                  style={[
                    styles.catChipTitle,
                    { color: colors.text, fontSize: fs(13.5), lineHeight: lh(13.5, 1.25) },
                  ]}
                  numberOfLines={2}
                >
                  {cat.name}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      ) : null}

      {/* Latest Verified Jobs */}
      <SectionHeader
        title={dict.jobs.title}
        icon="briefcase"
        subtitle={dict.jobs.kalankiGuarantee}
        right={
          <Pressable
            onPress={() => router.push("/(tabs)/jobs")}
            style={styles.seeAllBtn}
          >
            <Text style={{ color: colors.primary, fontWeight: "800", fontSize: fs(14) }}>
              {locale === "ne" ? "सबै" : "See all"}
            </Text>
            <Ionicons name="chevron-forward" size={ico(16)} color={colors.primary} />
          </Pressable>
        }
      />

      {featuredJobs.isLoading ? (
        <>
          <JobCardSkeleton />
          <JobCardSkeleton />
        </>
      ) : featuredJobs.isError ? (
        <ErrorState
          title={locale === "ne" ? "रोजगारी लोड हुन सकेन" : "Couldn't load jobs"}
          message={
            featuredJobs.error instanceof Error
              ? featuredJobs.error.message
              : dict.errors.INTERNAL_ERROR
          }
          retryLabel={dict.common.retry}
          onRetry={() => void featuredJobs.refetch()}
        />
      ) : (
        jobItems.map((job) => {
          const initials = job.companyName
            .split(/\s+/)
            .filter(Boolean)
            .slice(0, 2)
            .map((p) => p[0]?.toUpperCase() || "")
            .join("");
          return (
            <Pressable
              key={job.id}
              onPress={() => router.push(`/job/${job.id}`)}
              style={({ pressed }) => [
                { marginBottom: 11 },
                pressed && { opacity: 0.92 },
              ]}
            >
              <Card>
                <View style={styles.jobRow}>
                  <View style={styles.jobAvatar}>
                    <Text style={styles.jobAvatarText}>{initials || "JS"}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text
                      style={[
                        styles.cardTitle,
                        { color: colors.text, fontSize: fs(16.5), lineHeight: lh(16.5, 1.25) },
                      ]}
                      numberOfLines={1}
                    >
                      {job.title}
                    </Text>
                    <View style={styles.locRow}>
                      <Ionicons name="business-outline" size={ico(14)} color={colors.textMuted} />
                      <Text
                        style={{ color: colors.textMuted, fontSize: fs(13.5), flex: 1 }}
                        numberOfLines={1}
                      >
                        {job.companyName} · {job.location}
                      </Text>
                    </View>
                    <View style={styles.jobMetaBottom}>
                      <Badge label={job.workType} tone="primary" />
                      <Text style={{ color: colors.primary, fontSize: fs(14), fontWeight: "900" }}>
                        {formatNpr(job.minSalary ?? job.maxSalary, locale)}
                      </Text>
                    </View>
                  </View>
                  <Ionicons name="chevron-forward" size={ico(20)} color="#94a3b8" />
                </View>
              </Card>
            </Pressable>
          );
        })
      )}

      <AppSupportFooter />
      </ScrollView>

      <StickyPostDock
        mode="both"
        onPostProperty={() => router.push("/property/add")}
        onPostJobs={() =>
          router.push({ pathname: "/(tabs)/jobs", params: { tab: "employer" } })
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 16, paddingBottom: 195 },
  hero: {
    borderRadius: 22,
    backgroundColor: "#0b251c",
    padding: 18,
    marginBottom: 16,
    shadowColor: "#047857",
    shadowOpacity: 0.2,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 5,
  },
  heroBadge: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 6,
    backgroundColor: "rgba(16, 185, 129, 0.16)",
    borderWidth: 1,
    borderColor: "rgba(110, 231, 183, 0.28)",
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 999,
    marginBottom: 11,
  },
  heroBadgeText: {
    color: "#a7f3d0",
    fontWeight: "800",
    flexShrink: 1,
  },
  heroTitle: {
    color: "#ffffff",
    fontWeight: "900",
    letterSpacing: -0.4,
    marginBottom: 14,
  },
  heroSearchCard: {
    backgroundColor: "#ffffff",
    borderRadius: 18,
    borderWidth: 2,
    borderColor: "#10b981",
    padding: 8,
    gap: 8,
    marginBottom: 14,
    shadowColor: "#10b981",
    shadowOpacity: 0.3,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 5 },
    elevation: 5,
  },
  heroSearchInputRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f8fafc",
    borderWidth: 1,
    borderColor: "#e2e8f0",
    borderRadius: 12,
    paddingHorizontal: 12,
    minHeight: 48,
    gap: 10,
  },
  heroSearchCtaBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#047857",
    borderRadius: 12,
    minHeight: 44,
    paddingVertical: 10,
  },
  heroSearchCtaText: {
    color: "#ffffff",
    fontWeight: "900",
    letterSpacing: 0.2,
  },
  quickGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    gap: 10,
    marginBottom: 12,
  },
  quickTile: {
    width: "48.3%",
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
    shadowColor: "#0f172a",
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  quickIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 9,
  },
  quickTileTitle: { fontWeight: "900" },
  quickTileSub: { marginTop: 2, fontWeight: "600" },
  toolsStrip: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 22,
  },
  toolChip: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    borderRadius: 14,
    borderWidth: 1.5,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  toolChipIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  toolChipText: {
    flex: 1,
    fontWeight: "800",
  },
  seeAllBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },
  carouselImgWrap: {
    position: "relative",
    width: "100%",
    height: 162,
  },
  carouselImg: {
    width: "100%",
    height: 162,
  },
  imgTopBadges: {
    position: "absolute",
    top: 10,
    left: 10,
    right: 10,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  photoCountPill: {
    position: "absolute",
    bottom: 8,
    right: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(15, 23, 42, 0.78)",
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  photoCountText: { color: "#ffffff", fontSize: 12, fontWeight: "800" },
  carouselBody: { padding: 14 },
  priceLine: { flexDirection: "row", alignItems: "baseline", gap: 4 },
  carouselPrice: { fontWeight: "900", letterSpacing: -0.3 },
  perMonth: { fontWeight: "600" },
  cardTitle: { fontWeight: "800", marginTop: 3 },
  locRow: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 4 },
  locText: { flex: 1, fontWeight: "600" },
  specStrip: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 11,
    marginTop: 10,
    paddingTop: 9,
    borderTopWidth: 1,
  },
  specItem: { flexDirection: "row", alignItems: "center", gap: 4 },
  specText: { fontWeight: "700" },
  propTypeTag: { fontWeight: "800" },
  catChipCard: {
    width: 132,
    borderRadius: 18,
    borderWidth: 1,
    padding: 13,
    marginRight: 10,
    alignItems: "center",
    gap: 7,
    shadowColor: "#0f172a",
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  catIconCircle: {
    width: 50,
    height: 50,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  catChipTitle: {
    fontWeight: "800",
    textAlign: "center",
  },
  jobRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  jobAvatar: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: "#eff6ff",
    alignItems: "center",
    justifyContent: "center",
  },
  jobAvatarText: {
    color: "#0d3056",
    fontSize: 16,
    fontWeight: "900",
  },
  jobMetaBottom: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 8,
    marginTop: 7,
  },
});
