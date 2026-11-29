import React, { useState } from "react";
import { Alert, Linking, ScrollView, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useMutation } from "@tanstack/react-query";
import { buildPlatformWhatsAppUrl, PLATFORM_SUPPORT_CONFIG } from "@onlinehome/schemas";
import { Button, Card, Chip, Field, useTheme } from "@onlinehome/mobile-ui";
import { useMobileApp } from "@onlinehome/mobile-features";

export default function RequestPropertyScreen() {
  const router = useRouter();
  const { colors, fs, lh, ico } = useTheme();
  const { api, authMe, dict, locale } = useMobileApp();

  const [fullName, setFullName] = useState(authMe?.fullName || "");
  const [email, setEmail] = useState(authMe?.email || "");
  const [phone, setPhone] = useState(authMe?.phone || "");
  const [propertyType, setPropertyType] = useState("Room");
  const [location, setLocation] = useState("");
  const [budget, setBudget] = useState("10000 - 15000");
  const [additionalRequirements, setAdditionalRequirements] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const mutation = useMutation({
    mutationFn: () =>
      api.properties.createRequest({
        fullName,
        email,
        phone,
        propertyType,
        location,
        budget,
        financing: false,
        additionalRequirements,
      }),
    onSuccess: () => {
      setSubmitted(true);
    },
    onError: (err) => {
      Alert.alert("Error", err instanceof Error ? err.message : "Could not submit request.");
    },
  });

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={styles.scroll}
      showsVerticalScrollIndicator={false}
    >
      <Card
        style={[
          styles.infoBanner,
          { backgroundColor: colors.primarySoft, borderColor: "#a7f3d0" },
        ]}
      >
        <Ionicons name="compass" size={ico(26)} color={colors.primary} />
        <View style={{ flex: 1 }}>
          <Text style={{ color: "#065f46", fontSize: fs(15.5), fontWeight: "900" }}>
            {locale === "ne" ? "नि:शुल्क कोठा / घर खोज्नुहोस्" : "Free Room & Home Finding Request"}
          </Text>
          <Text
            style={{
              color: "#047857",
              fontSize: fs(13.5),
              lineHeight: lh(13.5),
              marginTop: 2,
              fontWeight: "600",
            }}
          >
            {locale === "ne"
              ? "आफ्नो आवश्यकता र फोन नम्बर पठाउनुहोस् — हाम्रो कलंकी टोलीले छिट्टै कल गरी सहयोग गर्नेछ।"
              : "Share your location, budget, and phone number — our Kalanki team will call you with personalized support."}
          </Text>
        </View>
      </Card>

      {submitted ? (
        <Card style={{ gap: 12 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <Ionicons name="checkmark-circle" size={ico(24)} color="#059669" />
            <Text style={{ color: "#065f46", fontSize: fs(17), fontWeight: "900", flex: 1 }}>
              {dict.jobs.thankYouTitle}
            </Text>
          </View>
          <Text style={{ color: "#047857", fontSize: fs(14), lineHeight: lh(14, 1.45) }}>
            {locale === "ne"
              ? "तपाईंको कोठा / घर अनुरोध सुरक्षित भयो। हाम्रो कलंकी टोलीले छिट्टै कल गर्नेछ।"
              : "Your room/property request is saved. Our Kalanki team will call you shortly."}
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
                    `Namaste OnlineHome, I submitted a ${propertyType} request in ${location}. My phone is ${phone}.`,
                  ),
                )
              }
              style={{ flex: 1 }}
            />
          </View>
          <Button title={dict.common.back} variant="outline" onPress={() => router.back()} />
        </Card>
      ) : (
        <Card>
          <Text style={[styles.groupLabel, { color: colors.text, fontSize: fs(14) }]}>
            {locale === "ne" ? "प्रोपर्टीको प्रकार" : "Property Type *"}
          </Text>
          <View style={styles.chipRow}>
            {["Room", "Flat", "House", "Land", "Shutter"].map((pt) => (
              <Chip
                key={pt}
                label={pt}
                active={propertyType === pt}
                onPress={() => setPropertyType(pt)}
              />
            ))}
          </View>

          <Field
            label="Full Name *"
            icon="person-outline"
            value={fullName}
            onChangeText={setFullName}
            placeholder="Your full name"
          />
          <Field
            label="Email *"
            icon="mail-outline"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            placeholder="you@example.com"
          />
          <Field
            label="Phone / WhatsApp *"
            icon="call-outline"
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
            placeholder="98XXXXXXXX"
          />
          <Field
            label="Preferred Area / Location *"
            icon="location-outline"
            value={location}
            onChangeText={setLocation}
            placeholder="Kalanki, Baneshwor, Koteshwor..."
          />
          <Field
            label="Monthly Budget (NPR) *"
            icon="cash-outline"
            value={budget}
            onChangeText={setBudget}
          />
          <Field
            label="Additional Notes"
            icon="document-text-outline"
            value={additionalRequirements}
            onChangeText={setAdditionalRequirements}
            multiline
            placeholder="Parking, water, floor preference, family/students..."
          />
          <Button
            title={locale === "ne" ? "नि:शुल्क अनुरोध पठाउनुहोस्" : "Submit Free Request"}
            icon="send-outline"
            loading={mutation.isPending}
            onPress={() => mutation.mutate()}
          />
        </Card>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 16, paddingBottom: 120 },
  infoBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 14,
  },
  groupLabel: { fontWeight: "800", marginBottom: 8 },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginBottom: 12 },
});
