import React, { useState } from "react";
import { Alert, Linking, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { WebView, type WebViewNavigation } from "react-native-webview";
import { formatNpr } from "@onlinehome/i18n";
import { Button, Card, Field, useTheme } from "@onlinehome/mobile-ui";
import type {
  PaymentInitiateResponseDto,
  PaymentProvider,
  PaymentPurpose,
  PaymentVertical,
} from "@onlinehome/schemas";
import { useMobileApp } from "../providers/MobileAppProvider";

export interface NepalPaymentModalProps {
  visible: boolean;
  onClose: () => void;
  onPaymentComplete: () => void;
  vertical: PaymentVertical;
  purpose: PaymentPurpose;
  referenceType:
    | "property_request"
    | "agency_candidate_track"
    | "job_vacancy_unlock"
    | "service_booking";
  referenceId: string;
  amountNpr: number;
  title?: string;
}

/**
 * Shared Nepal Payment Modal for Expo (eSewa ePay v2 WebView + Khalti KPG-2 WebView
 * + Manual QR Proof Submission). Compliant with physical-service store policies.
 */
export function NepalPaymentModal({
  visible,
  onClose,
  onPaymentComplete,
  vertical,
  purpose,
  referenceType,
  referenceId,
  amountNpr,
  title,
}: NepalPaymentModalProps) {
  const { colors, fs, ico } = useTheme();
  const { api, dict, locale } = useMobileApp();

  const [loading, setLoading] = useState(false);
  const [session, setSession] = useState<PaymentInitiateResponseDto | null>(null);
  const [webviewUrl, setWebviewUrl] = useState<string | null>(null);
  const [txRef, setTxRef] = useState("");
  const [senderId, setSenderId] = useState("");

  const resetAndClose = () => {
    setSession(null);
    setWebviewUrl(null);
    setTxRef("");
    setSenderId("");
    onClose();
  };

  const handleSelectProvider = async (provider: PaymentProvider) => {
    setLoading(true);
    try {
      const res = await api.payments.initiate({
        vertical,
        purpose,
        referenceType,
        referenceId,
        provider,
        amountNpr,
      });
      setSession(res.data);

      if (
        (res.data.checkoutType === "ESEWA_FORM_BRIDGE" ||
          res.data.checkoutType === "KHALTI_REDIRECT") &&
        res.data.checkoutUrl
      ) {
        setWebviewUrl(res.data.checkoutUrl);
      } else if (res.data.checkoutType === "CASH_CONFIRMED") {
        Alert.alert("Confirmed", "Cash-at-office / pay-on-visit recorded.");
        onPaymentComplete();
        resetAndClose();
      }
    } catch (err) {
      Alert.alert("Payment Error", err instanceof Error ? err.message : "Could not start payment.");
    } finally {
      setLoading(false);
    }
  };

  const handleWebViewNav = (navState: WebViewNavigation) => {
    if (navState.url.includes("/payments/result")) {
      const isSuccess = navState.url.includes("status=success");
      setWebviewUrl(null);
      if (isSuccess) {
        Alert.alert("Payment Verified", "Your payment has been verified!");
        onPaymentComplete();
        resetAndClose();
      } else {
        Alert.alert("Payment Cancelled", "Payment was not completed.");
      }
    }
  };

  const handleSubmitManual = async () => {
    if (!session?.payment?.id || !txRef.trim() || !senderId.trim()) {
      Alert.alert("Required", "Please enter the transaction reference and sender ID.");
      return;
    }
    setLoading(true);
    try {
      await api.payments.submitManualProof(session.payment.id, {
        providerRefId: txRef.trim(),
        senderIdentifier: senderId.trim(),
      });
      Alert.alert(
        "Submitted",
        "Payment reference submitted for Kalanki office verification.",
      );
      onPaymentComplete();
      resetAndClose();
    } catch (err) {
      Alert.alert("Error", err instanceof Error ? err.message : "Submission failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={resetAndClose}>
      <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
        <View
          style={[
            styles.header,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: 9, flex: 1 }}>
            <Ionicons name="shield-checkmark" size={ico(22)} color={colors.primary} />
            <Text style={[styles.headerTitle, { color: colors.text, fontSize: fs(18) }]} numberOfLines={1}>
              {title || dict.payments.title}
            </Text>
          </View>
          <Pressable
            onPress={resetAndClose}
            style={[styles.closeBtn, { backgroundColor: colors.surfaceMuted }]}
            accessibilityLabel="Close payment"
          >
            <Ionicons name="close" size={ico(20)} color={colors.text} />
          </Pressable>
        </View>

        {webviewUrl ? (
          Platform.OS === "web" ? (
            <View style={{ flex: 1 }}>
              {React.createElement("iframe", {
                src: webviewUrl,
                title: title || dict.payments.title,
                style: { border: "none", width: "100%", height: "100%", flex: 1 },
              })}
              <View style={{ padding: 12, alignItems: "center" }}>
                <Button
                  title="Open Checkout in New Tab"
                  icon="open-outline"
                  variant="outline"
                  onPress={() => void Linking.openURL(webviewUrl)}
                />
              </View>
            </View>
          ) : (
            <WebView
              source={{ uri: webviewUrl }}
              onNavigationStateChange={handleWebViewNav}
              startInLoadingState
            />
          )
        ) : (
          <ScrollView contentContainerStyle={styles.body}>
            <Card style={styles.amountCard}>
              <Text style={{ color: colors.textMuted, fontSize: fs(13.5), fontWeight: "700" }}>
                {dict.payments.amountDue}
              </Text>
              <Text
                style={{
                  color: colors.primary,
                  fontSize: fs(30),
                  fontWeight: "900",
                  marginTop: 4,
                }}
              >
                {formatNpr(amountNpr, locale)}
              </Text>
            </Card>

            <View style={styles.btnStack}>
              <Button
                title={dict.payments.payWithEsewa}
                icon="wallet-outline"
                variant="esewa"
                loading={loading}
                onPress={() => void handleSelectProvider("ESEWA")}
              />
              <Button
                title={dict.payments.payWithKhalti}
                icon="card-outline"
                variant="khalti"
                loading={loading}
                onPress={() => void handleSelectProvider("KHALTI")}
              />
              <Button
                title={dict.payments.payWithQr}
                icon="qr-code-outline"
                variant="outline"
                loading={loading}
                onPress={() => void handleSelectProvider("MANUAL_QR_ESEWA")}
              />
              <Button
                title={dict.payments.cashAtOffice}
                icon="cash-outline"
                variant="outline"
                loading={loading}
                onPress={() => void handleSelectProvider("CASH_AT_OFFICE")}
              />
            </View>

            {session?.checkoutType === "MANUAL_QR" && session.manualInstructions && (
              <Card style={{ marginTop: 18 }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 8 }}>
                  <Ionicons name="qr-code" size={ico(20)} color={colors.primary} />
                  <Text style={[styles.qrTitle, { color: colors.text, fontSize: fs(16) }]}>
                    Manual eSewa / Kumari Bank Transfer
                  </Text>
                </View>
                <Text style={[styles.qrLine, { color: colors.text, fontSize: fs(14) }]}>
                  eSewa ID: {session.manualInstructions.esewaId} ({session.manualInstructions.esewaName})
                </Text>
                <Text style={[styles.qrLine, { color: colors.text, fontSize: fs(14) }]}>
                  {session.manualInstructions.bankName}: {session.manualInstructions.bankAccountNumber} (
                  {session.manualInstructions.bankAccountName})
                </Text>
                <View style={{ marginTop: 14 }}>
                  <Field
                    label={dict.payments.txRef}
                    icon="barcode-outline"
                    value={txRef}
                    onChangeText={setTxRef}
                    placeholder="e.g., 008ABC12"
                  />
                  <Field
                    label={dict.payments.senderId}
                    icon="person-outline"
                    value={senderId}
                    onChangeText={setSenderId}
                    placeholder="98XXXXXXXX / Full Name"
                  />
                  <Button
                    title={dict.payments.uploadProof}
                    icon="cloud-upload-outline"
                    loading={loading}
                    onPress={() => void handleSubmitManual()}
                  />
                </View>
              </Card>
            )}
          </ScrollView>
        )}
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    gap: 10,
  },
  headerTitle: { fontWeight: "900", flex: 1 },
  closeBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
  },
  body: { padding: 16, paddingBottom: 44 },
  amountCard: { alignItems: "center", marginBottom: 16, paddingVertical: 20 },
  btnStack: { gap: 11 },
  qrTitle: { fontWeight: "900", flex: 1 },
  qrLine: { marginBottom: 4, fontWeight: "600" },
});
