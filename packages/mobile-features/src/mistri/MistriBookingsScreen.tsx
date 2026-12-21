import React, { useState } from "react";
import { Linking, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { Badge, Button, Card, Chip, EmptyState, useTheme } from "@onlinehome/mobile-ui";
import { useMobileApp } from "../providers/MobileAppProvider";

export function MistriBookingsScreen({
  onRequireLogin,
}: {
  onRequireLogin: () => void;
}) {
  const { colors, fs, ico } = useTheme();
  const { api, dict, locale, session } = useMobileApp();
  const isNe = locale === "ne";
  const [view, setView] = useState<"customer" | "mistri">("customer");

  const myBookingsQuery = useQuery({
    queryKey: ["maintenance-my-bookings", locale],
    queryFn: () => api.maintenance.myBookings(),
    enabled: Boolean(session) && view === "customer",
  });

  const mistriJobsQuery = useQuery({
    queryKey: ["mistri-active-jobs", locale],
    queryFn: () => api.mistri.myJobs(),
    enabled: Boolean(session) && view === "mistri",
  });

  if (!session) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <Card style={{ width: "100%", gap: 14, alignItems: "center", paddingVertical: 24 }}>
          <Ionicons name="receipt-outline" size={ico(34)} color={colors.primary} />
          <Text style={{ color: colors.text, fontSize: fs(18), fontWeight: "900", textAlign: "center" }}>
            {isNe ? "आफ्ना मर्मत अनुरोधहरू हेर्नुहोस्" : "View Your Repair History"}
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

  const list =
    view === "customer"
      ? (myBookingsQuery.data?.data ?? [])
      : (mistriJobsQuery.data?.data ?? []);

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={styles.scroll}
      refreshControl={
        <RefreshControl
          refreshing={myBookingsQuery.isRefetching || mistriJobsQuery.isRefetching}
          onRefresh={() => {
            void myBookingsQuery.refetch();
            void mistriJobsQuery.refetch();
          }}
        />
      }
    >
      <View style={{ flexDirection: "row", gap: 8, marginBottom: 14 }}>
        <Chip
          label={isNe ? "मैले बोलाएका मिस्त्री" : "My Requests"}
          icon="home-outline"
          active={view === "customer"}
          onPress={() => setView("customer")}
        />
        <Chip
          label={isNe ? "मैले गरेका काम" : "My Mistri Jobs"}
          icon="hammer-outline"
          active={view === "mistri"}
          onPress={() => setView("mistri")}
        />
      </View>

      {list.length === 0 ? (
        <EmptyState
          icon="construct-outline"
          title={isNe ? "कुनै मर्मत इतिहास छैन" : "No repair bookings yet"}
          subtitle={
            isNe
              ? "गृहपृष्ठबाट तुरुन्त नजिकको मिस्त्री बोलाउनुहोस्।"
              : "Tap any repair category from Home to request a nearby Mistri."
          }
        />
      ) : (
        <View style={{ gap: 12 }}>
          {list.map((b) => (
            <Card key={b.id} style={{ gap: 8 }}>
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                <Badge label={`${b.bookingCode} · ${b.categoryName}`} tone="primary" />
                <Badge
                  label={b.status}
                  tone={b.status === "COMPLETED" ? "success" : b.status === "CANCELLED" ? "neutral" : "warning"}
                />
              </View>
              <Text style={{ color: colors.text, fontSize: fs(16), fontWeight: "900" }}>
                {b.issueTitle}
              </Text>
              <Text style={{ color: colors.textMuted, fontSize: fs(13.5) }}>
                📍 {b.address}
              </Text>
              {b.assignedProvider ? (
                <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 4 }}>
                  <Text style={{ color: "#047857", fontSize: fs(13.5), fontWeight: "800" }}>
                    🛠️ {b.assignedProvider.fullName}
                  </Text>
                  <Button
                    title={isNe ? "कल" : "Call"}
                    icon="call-outline"
                    variant="outline"
                    size="sm"
                    onPress={() => void Linking.openURL(`tel:${b.assignedProvider!.phone}`)}
                  />
                </View>
              ) : null}
              {b.review ? (
                <Text style={{ color: "#b45309", fontSize: fs(13), fontWeight: "800" }}>
                  {"★".repeat(b.review.rating)} {b.review.comment || ""}
                </Text>
              ) : null}
            </Card>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: "center", padding: 18 },
  scroll: { padding: 14, paddingBottom: 120 },
});
