import React, { useEffect, useMemo, useRef, useState } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useMutation } from "@tanstack/react-query";
import {
  buildAutoPropertyCopy,
  formatPropertyUnitLabel,
  MAX_PROPERTY_PHOTOS,
  PROPERTY_FACILITY_CATALOG,
  PROPERTY_TYPE_CATALOG,
} from "@onlinehome/schemas";
import { Button, Card, Chip, Field, useTheme, type IoniconName } from "@onlinehome/mobile-ui";
import { useMobileApp } from "@onlinehome/mobile-features";
import { PhotoPickerField } from "@onlinehome/mobile-features/uploads";

const TYPE_ICON_MAP: Record<string, IoniconName> = {
  room: "bed-outline",
  bk: "restaurant-outline",
  bhk: "grid-outline",
  apartment: "business-outline",
  house: "home-outline",
  flat: "layers-outline",
  hostel: "people-outline",
  "office-space": "briefcase-outline",
  land: "map-outline",
  shutter: "storefront-outline",
};

const FACILITY_ICON_MAP: Record<string, IoniconName> = {
  wifi: "wifi-outline",
  "attached-bathroom": "water-outline",
  "common-bathroom": "rainy-outline",
  "water-24h": "water",
  "bike-parking": "bicycle-outline",
  "car-parking": "car-outline",
  "bus-stop": "bus-outline",
  furnished: "bed-outline",
  "modular-kitchen": "restaurant-outline",
  "pets-allowed": "paw-outline",
};

const POPULAR_AREAS = [
  { en: "Kalanki, Kathmandu", ne: "कलंकी, काठमाडौं", lat: 27.6933, lng: 85.2816 },
  { en: "New Baneshwor, Kathmandu", ne: "नयाँ बानेश्वर, काठमाडौं", lat: 27.6889, lng: 85.3357 },
  { en: "Koteshwor, Kathmandu", ne: "कोटेश्वर, काठमाडौं", lat: 27.6756, lng: 85.3459 },
  { en: "Patan / Jawalakhel, Lalitpur", ne: "पाटन / जावलाखेल, ललितपुर", lat: 27.6731, lng: 85.3137 },
  { en: "Imadol, Lalitpur", ne: "इमाडोल, ललितपुर", lat: 27.6634, lng: 85.3494 },
  { en: "Bhaisepati, Lalitpur", ne: "भैंसेपाटी, ललितपुर", lat: 27.6512, lng: 85.3064 },
  { en: "Chabahil, Kathmandu", ne: "चाबहिल, काठमाडौं", lat: 27.7172, lng: 85.3463 },
  { en: "Pokhara", ne: "पोखरा", lat: 28.2096, lng: 83.9856 },
] as const;

export default function AddPropertyScreen() {
  const router = useRouter();
  const { colors, fs, lh, ico } = useTheme();
  const {
    api,
    authMe,
    dict,
    locale,
    openAuthModal,
    userLocation,
    detectingLocation,
    requestExactLocation,
  } = useMobileApp();
  const isNe = locale === "ne";

  const [action, setAction] = useState<"Rent" | "Sell">("Rent");
  const [propertyType, setPropertyType] = useState("Room");
  const [unitCount, setUnitCount] = useState(1);
  const [price, setPrice] = useState("");
  const [phone, setPhone] = useState(authMe?.phone || "");
  const [address, setAddress] = useState("");
  const [coordinates, setCoordinates] = useState<{ lat: number; lng: number } | null>(null);
  const pendingGpsPinRef = useRef(false);

  useEffect(() => {
    if (!pendingGpsPinRef.current || !userLocation) return;
    pendingGpsPinRef.current = false;
    setCoordinates({ lat: userLocation.latitude, lng: userLocation.longitude });
    if (!address.trim()) {
      setAddress(userLocation.fullAddress || userLocation.areaName);
    }
  }, [userLocation, address]);
  const [facilities, setFacilities] = useState<string[]>([]);
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [showCustomCopy, setShowCustomCopy] = useState(false);
  const [customTitle, setCustomTitle] = useState("");
  const [customDescription, setCustomDescription] = useState("");

  const [submitted, setSubmitted] = useState<{
    id: string;
    postTitle: string;
    postTitleNe?: string | null;
    address: string;
    isGuest?: boolean;
    claimToken?: string | null;
  } | null>(null);
  const [claimed, setClaimed] = useState(false);
  const phonePrefilledRef = useRef(Boolean(authMe?.phone));

  // Auto-prefill mobile number when logged in
  useEffect(() => {
    if (authMe?.phone && !phonePrefilledRef.current && !phone) {
      phonePrefilledRef.current = true;
      setPhone(authMe.phone);
    }
  }, [authMe?.phone, phone]);

  const visibleTypes = useMemo(
    () =>
      PROPERTY_TYPE_CATALOG.filter(
        (item) =>
          item.actionScope === "both" ||
          (action === "Rent" ? item.actionScope === "rent" : item.actionScope === "sell"),
      ),
    [action],
  );

  useEffect(() => {
    if (!visibleTypes.some((item) => item.value === propertyType)) {
      setPropertyType(action === "Sell" ? "House" : "Room");
    }
  }, [action, propertyType, visibleTypes]);

  const activeTypeMeta = useMemo(
    () =>
      PROPERTY_TYPE_CATALOG.find((item) => item.value === propertyType) ??
      PROPERTY_TYPE_CATALOG[0],
    [propertyType],
  );

  const autoCopy = useMemo(
    () =>
      buildAutoPropertyCopy({
        action,
        propertyType,
        unitCount,
        address: address.trim() || (isNe ? "काठमाडौं उपत्यका" : "Kathmandu Valley"),
        price: Number(price) || (action === "Rent" ? 15000 : 15000000),
        facilities,
      }),
    [action, propertyType, unitCount, address, price, facilities, isNe],
  );

  const claimMutation = useMutation({
    mutationFn: (vars: { pendingListingId: string; claimToken: string }) =>
      api.properties.claim(vars),
    onSuccess: () => {
      setClaimed(true);
      Alert.alert(
        isNe ? "खातामा जोडियो!" : "Linked to Your Account!",
        isNe
          ? "तपाईंको प्रोपर्टी तपाईंको खातामा सफलतापूर्वक जोडियो।"
          : "This property listing is now linked to your OnlineHome account.",
      );
    },
  });

  // Automatically claim a guest submission once the user completes Google/Facebook/Email sign-in
  useEffect(() => {
    if (
      authMe &&
      submitted?.isGuest &&
      submitted?.claimToken &&
      !claimed &&
      !claimMutation.isPending
    ) {
      claimMutation.mutate({
        pendingListingId: submitted.id,
        claimToken: submitted.claimToken,
      });
    }
  }, [authMe, submitted, claimed, claimMutation]);

  const createMutation = useMutation({
    mutationFn: () =>
      api.properties.create({
        action,
        propertyType,
        unitCount: activeTypeMeta.hasUnits ? unitCount : 1,
        price: Number(price.replace(/,/g, "").trim()),
        phone: phone.trim(),
        address: address.trim(),
        coordinates,
        isApproxLocation: true,
        facilities,
        imageUrls: imageUrls.slice(0, MAX_PROPERTY_PHOTOS),
        postTitle: customTitle.trim(),
        description: customDescription.trim(),
      }),
    onSuccess: (res) => {
      setSubmitted({
        id: res.data.id,
        postTitle: res.data.postTitle,
        postTitleNe: res.data.postTitleNe,
        address: res.data.address,
        isGuest: res.data.isGuest,
        claimToken: res.data.claimToken,
      });
    },
    onError: (err) => {
      Alert.alert("Error", err instanceof Error ? err.message : "Could not submit property.");
    },
  });

  const handleSubmit = () => {
    const numericPrice = Number(price.replace(/,/g, "").trim());
    if (!numericPrice || numericPrice <= 0) {
      Alert.alert(
        isNe ? "रकम आवश्यक छ" : "Rent / Price Required",
        isNe
          ? "कृपया मासिक भाडा वा प्रोपर्टी मूल्य लेख्नुहोस्।"
          : "Please enter the monthly rent or property price.",
      );
      return;
    }
    if (phone.trim().length < 7) {
      Alert.alert(
        isNe ? "मोबाइल नम्बर आवश्यक छ" : "Mobile Number Required",
        isNe
          ? "कृपया मान्य मोबाइल नम्बर लेख्नुहोस् (जस्तै: 98XXXXXXXX)।"
          : "Please enter a valid mobile number (e.g., 98XXXXXXXX).",
      );
      return;
    }
    createMutation.mutate();
  };

  const toggleFacility = (slug: string) => {
    setFacilities((prev) =>
      prev.includes(slug) ? prev.filter((item) => item !== slug) : [...prev, slug],
    );
  };

  if (submitted) {
    return (
      <ScrollView
        style={{ flex: 1, backgroundColor: colors.background }}
        contentContainerStyle={styles.scroll}
      >
        <Card style={styles.successCard}>
          <View style={styles.successIconWrap}>
            <Ionicons name="checkmark-circle" size={ico(46)} color={colors.primary} />
          </View>
          <Text
            style={[
              styles.successTitle,
              { color: colors.text, fontSize: fs(21), lineHeight: lh(21, 1.25) },
            ]}
          >
            {isNe ? "प्रोपर्टी सफलतापूर्वक पेश भयो!" : "Listing Submitted Free!"}
          </Text>
          <Text
            style={[
              styles.successSub,
              { color: colors.textMuted, fontSize: fs(14.5), lineHeight: lh(14.5, 1.45) },
            ]}
          >
            {isNe
              ? "अनलाइनहोम कलंकी टोलीले छिट्टै कल गरेर बाँकी विवरण पूरा गरी साइटमा लाइभ गर्नेछ।"
              : "Our OnlineHome Kalanki team will call you shortly to confirm any extra details and publish it live."}
          </Text>

          <View
            style={[
              styles.summaryBox,
              { backgroundColor: colors.background, borderColor: colors.borderSubtle },
            ]}
          >
            <Text style={{ color: colors.primary, fontSize: fs(12), fontWeight: "900" }}>
              #{submitted.id}
            </Text>
            <Text style={{ color: colors.text, fontSize: fs(16), fontWeight: "900", marginTop: 2 }}>
              {isNe && submitted.postTitleNe ? submitted.postTitleNe : submitted.postTitle}
            </Text>
            <Text style={{ color: colors.textMuted, fontSize: fs(13.5), fontWeight: "600", marginTop: 4 }}>
              {submitted.address}
            </Text>
          </View>

          {submitted.isGuest && !claimed ? (
            <View style={styles.claimBox}>
              <Text style={{ color: "#065f46", fontSize: fs(15), fontWeight: "900" }}>
                {isNe
                  ? "आफ्नो खातासँग जोड्नुहोस् (ऐच्छिक)"
                  : "Claim & Track in Your Account"}
              </Text>
              <Text
                style={{
                  color: "#047857",
                  fontSize: fs(13),
                  fontWeight: "600",
                  lineHeight: lh(13, 1.4),
                  marginTop: 3,
                  marginBottom: 10,
                }}
              >
                {isNe
                  ? "Google वा Email बाट साइन-इन गरी यो पोस्ट व्यवस्थापन गर्नुहोस्।"
                  : "Sign in with Google or Email to link & manage this listing anytime."}
              </Text>
              <Button
                title={
                  isNe
                    ? "Google / Email बाट जोड्नुहोस्"
                    : "Sign In to Link Listing"
                }
                icon="log-in-outline"
                loading={claimMutation.isPending}
                onPress={() => openAuthModal()}
              />
            </View>
          ) : null}

          {claimed ? (
            <View style={styles.claimedPill}>
              <Ionicons name="shield-checkmark" size={ico(18)} color="#047857" />
              <Text style={{ color: "#047857", fontSize: fs(13.5), fontWeight: "800" }}>
                {isNe ? "तपाईंको खातामा जोडियो!" : "Linked to your OnlineHome account"}
              </Text>
            </View>
          ) : null}

          <View style={{ width: "100%", gap: 10, marginTop: 8 }}>
            <Button
              title={isNe ? "अर्को प्रोपर्टी थप्नुहोस्" : "Post Another Property"}
              icon="add-circle-outline"
              variant="outline"
              onPress={() => {
                setSubmitted(null);
                setClaimed(false);
                setPrice("");
                setAddress("");
                setFacilities([]);
                setImageUrls([]);
                setCustomTitle("");
                setCustomDescription("");
              }}
            />
            <Button
              title={isNe ? "सकियो · होम जानुहोस्" : "Done · Back to Home"}
              icon="home-outline"
              onPress={() => router.back()}
            />
          </View>
        </Card>
      </ScrollView>
    );
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={styles.scroll}
      showsVerticalScrollIndicator={false}
    >
      {/* Top Promise Banner */}
      <Card style={[styles.freeBanner, { backgroundColor: colors.primarySoft, borderColor: "#a7f3d0" }]}>
        <Ionicons name="sparkles" size={ico(22)} color={colors.primary} />
        <View style={{ flex: 1 }}>
          <Text style={{ color: "#064e3b", fontSize: fs(15), fontWeight: "900" }}>
            {isNe
              ? "१००% निःशुल्क · केवल मोबाइल नम्बर र भाडा अनिवार्य"
              : "Free to list · Only Mobile & Rent Compulsory"}
          </Text>
          <Text
            style={{
              color: "#065f46",
              fontSize: fs(13),
              fontWeight: "600",
              marginTop: 2,
              lineHeight: lh(13, 1.35),
            }}
          >
            {isNe
              ? "शीर्षक र विवरण हामी स्वतः लेखिदिन्छौं, र बाँकी जानकारी हाम्रो टोलीले कल गरेर पूरा गर्नेछ।"
              : "We auto-write the title & description for you, and our team can call to fill the rest."}
          </Text>
        </View>
      </Card>

      {/* STEP 1: PROPERTY TYPE & UNITS AVAILABLE */}
      <Card style={styles.sectionCard}>
        <View style={styles.stepHeader}>
          <View style={[styles.stepNum, { backgroundColor: colors.primary }]}>
            <Text style={styles.stepNumText}>1</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.stepTitle, { color: colors.text, fontSize: fs(17) }]}>
              {isNe ? "प्रोपर्टीको प्रकार" : "Property type"}
            </Text>
            <Text style={{ color: colors.textMuted, fontSize: fs(13), fontWeight: "600" }}>
              {action === "Rent"
                ? isNe
                  ? "के भाडामा लगाउँदै हुनुहुन्छ?"
                  : "What are you renting out?"
                : isNe
                  ? "के बिक्री गर्दै हुनुहुन्छ?"
                  : "What are you selling?"}
            </Text>
          </View>
        </View>

        <View style={styles.row}>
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
        </View>

        <View style={styles.row}>
          {visibleTypes.map((pt) => (
            <Chip
              key={pt.slug}
              label={isNe ? pt.labelNe : pt.labelEn}
              icon={TYPE_ICON_MAP[pt.slug] || "home-outline"}
              active={propertyType === pt.value}
              onPress={() => setPropertyType(pt.value)}
            />
          ))}
        </View>

        <View style={styles.unitPreviewBanner}>
          <Text style={{ color: "#065f46", fontSize: fs(13.5), fontWeight: "900" }}>
            {formatPropertyUnitLabel(
              propertyType,
              activeTypeMeta.hasUnits ? unitCount : 1,
              locale,
            )}
          </Text>
          <Text style={{ color: "#475569", fontSize: fs(12.5), fontWeight: "600" }}>
            {isNe ? activeTypeMeta.shortHintNe : activeTypeMeta.shortHintEn}
          </Text>
        </View>

        {activeTypeMeta.hasUnits ? (
          <View style={[styles.unitsRow, { borderTopColor: colors.borderSubtle }]}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.text, fontSize: fs(15), fontWeight: "900" }}>
                {isNe ? "उपलब्ध संख्या" : "Units available"}
              </Text>
              <Text style={{ color: colors.textMuted, fontSize: fs(12.5), fontWeight: "600" }}>
                {isNe ? "१ कोठा, २ कोठा, १ BK, २ BHK..." : "1 Room, 2 Rooms, 1 BK, 2 BHK..."}
              </Text>
            </View>
            <View style={[styles.stepper, { borderColor: colors.border }]}>
              <Pressable
                onPress={() => setUnitCount((c) => Math.max(1, c - 1))}
                style={styles.stepBtn}
                accessibilityLabel="Decrease units"
              >
                <Ionicons name="remove" size={ico(20)} color={colors.text} />
              </Pressable>
              <Text style={[styles.stepVal, { color: colors.text, fontSize: fs(17) }]}>
                {unitCount}
              </Text>
              <Pressable
                onPress={() => setUnitCount((c) => Math.min(20, c + 1))}
                style={styles.stepBtn}
                accessibilityLabel="Increase units"
              >
                <Ionicons name="add" size={ico(20)} color={colors.primary} />
              </Pressable>
            </View>
          </View>
        ) : null}
      </Card>

      {/* STEP 2: RENT / PRICE & MOBILE NUMBER (COMPULSORY) */}
      <Card style={[styles.sectionCard, { borderColor: "#6ee7b7", borderWidth: 1.5 }]}>
        <View style={styles.stepHeader}>
          <View style={[styles.stepNum, { backgroundColor: colors.primary }]}>
            <Text style={styles.stepNumText}>2</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.stepTitle, { color: colors.text, fontSize: fs(17) }]}>
              {action === "Rent"
                ? isNe
                  ? "मासिक भाडा र मोबाइल नम्बर *"
                  : "Monthly Rent & Mobile *"
                : isNe
                  ? "मूल्य र मोबाइल नम्बर *"
                  : "Price & Mobile Number *"}
            </Text>
            <Text style={{ color: colors.textMuted, fontSize: fs(13), fontWeight: "600" }}>
              {isNe ? "यी दुई मात्र अनिवार्य छन्" : "Only these two fields are compulsory"}
            </Text>
          </View>
        </View>

        <Field
          label={
            action === "Rent"
              ? isNe
                ? "मासिक भाडा (रु.) *"
                : "Monthly Rent (NPR) *"
              : isNe
                ? "कुल मूल्य (रु.) *"
                : "Total Price (NPR) *"
          }
          icon="cash-outline"
          value={price}
          onChangeText={setPrice}
          keyboardType="numeric"
          placeholder={action === "Rent" ? "15000" : "25000000"}
        />

        <Field
          label={isNe ? "मोबाइल नम्बर (गोप्य राखिन्छ) *" : "Mobile Number (kept private) *"}
          icon="call-outline"
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
          placeholder="98XXXXXXXX"
        />
        <Text style={{ color: "#047857", fontSize: fs(12.5), fontWeight: "700", marginTop: -6 }}>
          {authMe
            ? isNe
              ? "✓ खाताबाट स्वतः भरियो · नम्बर सार्वजनिक हुँदैन"
              : "✓ Auto-filled from your account · Kept private"
            : isNe
              ? "✓ लग-इन बिना नै पोस्ट गर्न मिल्छ · नम्बर गोप्य राखिन्छ"
              : "✓ Post without logging in · Number stays private"}
        </Text>
      </Card>

      {/* STEP 3: EXACT HOUSE LOCATION PIN (FREE GPS / AREA) */}
      <Card style={styles.sectionCard}>
        <View style={styles.stepHeader}>
          <View style={[styles.stepNum, { backgroundColor: colors.primary }]}>
            <Text style={styles.stepNumText}>3</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.stepTitle, { color: colors.text, fontSize: fs(17) }]}>
              {isNe ? "घरको सही लोकेसन पिन गर्नुहोस्" : "Pin Exact Property Location"}
            </Text>
            <Text style={{ color: colors.textMuted, fontSize: fs(13), fontWeight: "600" }}>
              {isNe
                ? "गोप्य रूपमा सही लोकेसन सेभ हुन्छ; सार्वजनिक नक्सामा ~१५० मि. फरक देखाइन्छ"
                : "Exact pin is stored privately; publicly offset (~150m) for your privacy"}
            </Text>
          </View>
        </View>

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

        {coordinates ? (
          <Text style={{ color: "#047857", fontSize: fs(12.5), fontWeight: "800" }}>
            ✓ {isNe ? "ठ्याक्कै पिन सेभ गर्न तयार:" : "Exact pin captured:"}{" "}
            {coordinates.lat.toFixed(5)}, {coordinates.lng.toFixed(5)}
          </Text>
        ) : null}

        <Field
          icon="location-outline"
          value={address}
          onChangeText={setAddress}
          placeholder={isNe ? "जस्तै: कलंकी, नयाँ बानेश्वर, पाटन..." : "e.g., Kalanki, Baneshwor, Patan..."}
        />

        <View style={styles.row}>
          {POPULAR_AREAS.map((area) => (
            <Chip
              key={area.en}
              label={isNe ? area.ne : area.en}
              active={address === area.en || address === area.ne}
              onPress={() => {
                setAddress(area.en);
                setCoordinates({ lat: area.lat, lng: area.lng });
              }}
            />
          ))}
        </View>

        <View style={styles.privacyCallout}>
          <Ionicons name="shield-checkmark" size={ico(19)} color="#047857" />
          <Text
            style={{
              flex: 1,
              color: "#065f46",
              fontSize: fs(12.5),
              fontWeight: "700",
              lineHeight: lh(12.5, 1.38),
            }}
          >
            {isNe
              ? "गोपनीयता सुरक्षा: तपाईंको सही लोकेसन सुरक्षित डाटाबेसमा गोप्य राखिन्छ र सार्वजनिक नक्सामा करिब १५० मिटर फरक पारिएर देखाइन्छ।"
              : "Privacy Protection: Your exact pin is kept private in our database and intentionally offset (~150m) on public maps."}
          </Text>
        </View>
      </Card>

      {/* STEP 4: FACILITIES (OPTIONAL) */}
      <Card style={styles.sectionCard}>
        <View style={styles.stepHeader}>
          <View style={[styles.stepNum, { backgroundColor: colors.primary }]}>
            <Text style={styles.stepNumText}>4</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.stepTitle, { color: colors.text, fontSize: fs(17) }]}>
              {isNe ? "सुविधाहरू (ऐच्छिक)" : "Facilities (Optional)"}
            </Text>
            <Text style={{ color: colors.textMuted, fontSize: fs(13), fontWeight: "600" }}>
              {isNe ? "उपलब्ध सुविधाहरूमा टिक लगाउनुहोस्" : "Tick everything the property has"}
            </Text>
          </View>
        </View>

        <View style={styles.row}>
          {PROPERTY_FACILITY_CATALOG.map((fac) => (
            <Chip
              key={fac.slug}
              label={isNe ? fac.labelNe : fac.labelEn}
              icon={FACILITY_ICON_MAP[fac.slug] || "checkmark-circle-outline"}
              active={facilities.includes(fac.slug)}
              onPress={() => toggleFacility(fac.slug)}
            />
          ))}
        </View>
      </Card>

      {/* STEP 5: PHOTOS (OPTIONAL · MAX 5) */}
      <Card style={styles.sectionCard}>
        <View style={styles.stepHeader}>
          <View style={[styles.stepNum, { backgroundColor: colors.primary }]}>
            <Text style={styles.stepNumText}>5</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.stepTitle, { color: colors.text, fontSize: fs(17) }]}>
              {isNe ? "फोटोहरू (अधिकतम ५ वटा)" : "Photos (Optional · Max 5)"}
            </Text>
            <Text style={{ color: colors.textMuted, fontSize: fs(13), fontWeight: "600" }}>
              {isNe
                ? "स्पेस बचाउन अधिकतम ५ वटा फोटो मात्र राख्न मिल्छ"
                : "Max 5 compressed photos to keep uploads fast"}
            </Text>
          </View>
        </View>

        <PhotoPickerField
          label={isNe ? "प्रोपर्टीका फोटोहरू" : "Property Photos"}
          purpose="property-photos"
          urls={imageUrls}
          onChange={setImageUrls}
          maxPhotos={MAX_PROPERTY_PHOTOS}
          allowGuest
        />
      </Card>

      {/* Auto-generated Title Preview + Optional Edit */}
      <Card style={styles.sectionCard}>
        <View style={styles.previewHeader}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: colors.primary, fontSize: fs(12), fontWeight: "900" }}>
              {isNe ? "स्वतः तयार शीर्षक" : "AUTO-GENERATED TITLE"}
            </Text>
            <Text style={{ color: colors.text, fontSize: fs(15.5), fontWeight: "900", marginTop: 2 }}>
              {customTitle.trim() || (isNe ? autoCopy.postTitleNe : autoCopy.postTitle)}
            </Text>
          </View>
          <Pressable
            onPress={() => setShowCustomCopy((v) => !v)}
            style={styles.customizeBtn}
          >
            <Text style={{ color: colors.primary, fontSize: fs(12.5), fontWeight: "800" }}>
              {showCustomCopy ? (isNe ? "लुकाउनुहोस्" : "Hide") : isNe ? "बदल्नुहोस्" : "Edit"}
            </Text>
          </Pressable>
        </View>

        {showCustomCopy ? (
          <View style={{ marginTop: 10 }}>
            <Field
              label={isNe ? "शीर्षक (ऐच्छिक)" : "Custom Title (Optional)"}
              icon="pricetag-outline"
              value={customTitle}
              onChangeText={setCustomTitle}
              placeholder={isNe ? autoCopy.postTitleNe : autoCopy.postTitle}
            />
            <Field
              label={isNe ? "थप विवरण (ऐच्छिक)" : "Additional Notes (Optional)"}
              icon="document-text-outline"
              value={customDescription}
              onChangeText={setCustomDescription}
              multiline
              placeholder={isNe ? autoCopy.descriptionNe : autoCopy.description}
            />
          </View>
        ) : null}
      </Card>

      <Button
        title={isNe ? "निःशुल्क प्रोपर्टी पोस्ट गर्नुहोस्" : "Publish Free Property Listing"}
        icon="checkmark-circle-outline"
        loading={createMutation.isPending}
        onPress={handleSubmit}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 16, paddingBottom: 120 },
  freeBanner: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    marginBottom: 14,
  },
  sectionCard: {
    marginBottom: 14,
  },
  stepHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 12,
  },
  stepNum: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
  },
  stepNumText: {
    color: "#ffffff",
    fontSize: 14,
    fontWeight: "900",
  },
  stepTitle: {
    fontWeight: "900",
  },
  row: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 4,
    marginBottom: 8,
  },
  unitPreviewBanner: {
    backgroundColor: "#ecfdf5",
    borderColor: "#a7f3d0",
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    marginTop: 4,
    gap: 2,
  },
  unitsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    paddingTop: 12,
    marginTop: 12,
    borderTopWidth: 1,
  },
  stepper: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1.5,
    borderRadius: 12,
    backgroundColor: "#ffffff",
    overflow: "hidden",
  },
  stepBtn: {
    width: 42,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
  },
  stepVal: {
    minWidth: 36,
    textAlign: "center",
    fontWeight: "900",
  },
  privacyCallout: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    backgroundColor: "#ecfdf5",
    borderWidth: 1,
    borderColor: "#a7f3d0",
    borderRadius: 12,
    padding: 10,
    marginTop: 4,
  },
  previewHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  customizeBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: "#ecfdf5",
  },
  successCard: {
    alignItems: "center",
    paddingVertical: 24,
    gap: 10,
  },
  successIconWrap: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: "#dcfce7",
    alignItems: "center",
    justifyContent: "center",
  },
  successTitle: {
    fontWeight: "900",
    textAlign: "center",
  },
  successSub: {
    textAlign: "center",
    fontWeight: "600",
  },
  summaryBox: {
    width: "100%",
    borderWidth: 1,
    borderRadius: 14,
    padding: 14,
    marginTop: 4,
  },
  claimBox: {
    width: "100%",
    backgroundColor: "#ecfdf5",
    borderWidth: 1.5,
    borderColor: "#6ee7b7",
    borderRadius: 16,
    padding: 14,
    marginTop: 6,
  },
  claimedPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#dcfce7",
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
  },
});
