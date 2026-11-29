import React, { useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import {
  Button,
  Card,
  Field,
  LocaleToggle,
  SocialAuthButton,
  useTheme,
} from "@onlinehome/mobile-ui";
import { useMobileApp } from "../providers/MobileAppProvider";

/**
 * Shared Email + Google + Facebook Auth screen (ZERO phone/SMS authentication).
 * Automatically themed for OnlineHome or JobSewa with large crisp OAuth brand icons.
 */
export function AuthScreen({ onSuccess }: { onSuccess?: () => void }) {
  const { colors, brandTitle, fs, lh, ico } = useTheme();
  const { dict, locale, setLocale, signInWithEmail, signUpWithEmail, signInWithOAuth } =
    useMobileApp();

  const [mode, setMode] = useState<"login" | "signup">("login");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [contactPhone, setContactPhone] = useState("");
  const [loadingProvider, setLoadingProvider] = useState<"google" | "facebook" | "email" | null>(
    null,
  );

  const submitting = loadingProvider !== null;

  const handleEmailSubmit = async () => {
    if (!email.trim() || !password) {
      Alert.alert("Validation", "Please enter your email and password.");
      return;
    }
    setLoadingProvider("email");
    try {
      if (mode === "login") {
        await signInWithEmail(email, password);
      } else {
        if (fullName.trim().length < 2) {
          Alert.alert("Validation", "Please enter your full name.");
          setLoadingProvider(null);
          return;
        }
        await signUpWithEmail(email, password, fullName, contactPhone);
      }
      onSuccess?.();
    } catch (err) {
      Alert.alert("Authentication Failed", err instanceof Error ? err.message : "Try again.");
    } finally {
      setLoadingProvider(null);
    }
  };

  const handleOAuth = async (provider: "google" | "facebook") => {
    setLoadingProvider(provider);
    try {
      const signedIn = await signInWithOAuth(provider);
      if (signedIn) {
        onSuccess?.();
      }
    } catch (err) {
      Alert.alert("OAuth Sign-In", err instanceof Error ? err.message : "Cancelled or failed.");
    } finally {
      setLoadingProvider(null);
    }
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.topRow}>
          <View style={styles.brandRow}>
            <View style={[styles.brandIconWrap, { backgroundColor: colors.primary }]}>
              <Ionicons name="shield-checkmark" size={ico(20)} color="#ffffff" />
            </View>
            <Text style={[styles.brand, { color: colors.primary, fontSize: fs(22) }]}>
              {brandTitle}
            </Text>
          </View>
          <LocaleToggle locale={locale} onChange={(l) => void setLocale(l)} />
        </View>

        <Text
          style={[
            styles.title,
            { color: colors.text, fontSize: fs(26), lineHeight: lh(26, 1.25) },
          ]}
        >
          {mode === "login" ? dict.auth.welcomeBack : dict.auth.createAccount}
        </Text>
        <Text
          style={[
            styles.subtitle,
            { color: colors.textMuted, fontSize: fs(15), lineHeight: lh(15) },
          ]}
        >
          {dict.auth.subtitle}
        </Text>

        <Card style={styles.card}>
          {/* Unmistakable Large Google & Facebook Brand Buttons */}
          <SocialAuthButton
            provider="google"
            title={dict.auth.continueGoogle}
            loading={loadingProvider === "google"}
            disabled={submitting}
            onPress={() => void handleOAuth("google")}
          />
          <SocialAuthButton
            provider="facebook"
            title={dict.auth.continueFacebook}
            loading={loadingProvider === "facebook"}
            disabled={submitting}
            onPress={() => void handleOAuth("facebook")}
          />

          <View style={styles.dividerRow}>
            <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
            <Text style={[styles.divider, { color: colors.textMuted, fontSize: fs(13) }]}>
              {dict.auth.orEmail}
            </Text>
            <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
          </View>

          {mode === "signup" && (
            <Field
              label={dict.auth.fullName}
              icon="person-outline"
              value={fullName}
              onChangeText={setFullName}
              placeholder="Aarav Sharma"
            />
          )}

          <Field
            label={dict.auth.email}
            icon="mail-outline"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            placeholder="you@example.com"
          />

          <Field
            label={dict.auth.password}
            icon="lock-closed-outline"
            value={password}
            onChangeText={setPassword}
            secureTextEntry={!showPassword}
            placeholder="••••••••"
            rightElement={
              <Pressable onPress={() => setShowPassword((v) => !v)} hitSlop={8}>
                <Ionicons
                  name={showPassword ? "eye-off-outline" : "eye-outline"}
                  size={ico(20)}
                  color={colors.textMuted}
                />
              </Pressable>
            }
          />

          {mode === "signup" && (
            <Field
              label={dict.auth.contactPhoneOptional}
              icon="call-outline"
              value={contactPhone}
              onChangeText={setContactPhone}
              keyboardType="phone-pad"
              placeholder="98XXXXXXXX (optional)"
            />
          )}

          <Button
            title={mode === "login" ? dict.auth.signIn : dict.auth.signUp}
            icon={mode === "login" ? "log-in-outline" : "person-add-outline"}
            loading={loadingProvider === "email"}
            disabled={submitting}
            onPress={() => void handleEmailSubmit()}
            style={{ marginTop: 6 }}
          />
        </Card>

        <Button
          title={
            mode === "login"
              ? `${dict.auth.noAccount} ${dict.auth.signUp}`
              : `${dict.auth.hasAccount} ${dict.auth.signIn}`
          }
          variant="outline"
          icon={mode === "login" ? "person-add-outline" : "log-in-outline"}
          onPress={() => setMode(mode === "login" ? "signup" : "login")}
          style={{ marginTop: 14 }}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: 18, paddingTop: 32, paddingBottom: 44 },
  topRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
    gap: 10,
  },
  brandRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  brandIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  brand: { fontWeight: "900", letterSpacing: -0.3 },
  title: { fontWeight: "900", letterSpacing: -0.4 },
  subtitle: { marginTop: 6, marginBottom: 18 },
  card: { gap: 10 },
  dividerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginVertical: 8,
  },
  dividerLine: { flex: 1, height: 1 },
  divider: { fontWeight: "700" },
});
