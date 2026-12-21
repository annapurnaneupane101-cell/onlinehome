import React, { useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Linking,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { WebView, type WebViewNavigation } from "react-native-webview";
import { Button, useTheme } from "@onlinehome/mobile-ui";

export interface SmartWebToolRequest {
  title: string;
  /** Relative path (e.g. "/kistacalculator" or "/all-properties") or absolute https URL */
  path: string;
}

export function SmartWebViewModal({
  visible,
  request,
  apiBaseUrl,
  locale,
  textScale,
  clientApp,
  onClose,
}: {
  visible: boolean;
  request: SmartWebToolRequest | null;
  apiBaseUrl: string;
  locale: "en" | "ne";
  textScale: "compact" | "normal" | "large";
  clientApp: "mobile_onlinehome" | "mobile_jobsewa" | "mobile_mistrisewa";
  onClose: () => void;
}) {
  const { colors, ico } = useTheme();
  const webRef = useRef<WebView<{}> | null>(null);
  const [canGoBack, setCanGoBack] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const targetUrl = useMemo(() => {
    if (!request?.path) return null;
    const base = apiBaseUrl.replace(/\/+$/, "");
    let full: string;
    if (/^https?:\/\//i.test(request.path)) {
      full = request.path;
    } else {
      const cleanPath = request.path.startsWith("/") ? request.path : `/${request.path}`;
      const hasLocalePrefix = cleanPath.startsWith("/en/") || cleanPath.startsWith("/ne/") || cleanPath === "/en" || cleanPath === "/ne";
      full = `${base}${hasLocalePrefix ? "" : `/${locale}`}${cleanPath}`;
    }
    try {
      const u = new URL(full);
      u.searchParams.set("app", "mobile");
      u.searchParams.set("scale", textScale);
      return u.toString();
    } catch {
      const sep = full.includes("?") ? "&" : "?";
      return `${full}${sep}app=mobile&scale=${textScale}`;
    }
  }, [apiBaseUrl, locale, request?.path, textScale]);

  const handleClose = () => {
    setLoadError(null);
    setLoading(true);
    setCanGoBack(false);
    onClose();
  };

  return (
    <Modal
      visible={visible && Boolean(targetUrl)}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={handleClose}
    >
      <SafeAreaView style={[styles.safe, { backgroundColor: colors.surface }]}>
        {/* Native Header Chrome */}
        <View
          style={[
            styles.topBar,
            { backgroundColor: colors.surface, borderBottomColor: colors.border },
          ]}
        >
          <View style={styles.leftActions}>
            <Pressable
              onPress={() => {
                if (canGoBack && webRef.current) {
                  webRef.current.goBack();
                } else {
                  handleClose();
                }
              }}
              hitSlop={8}
              style={[styles.iconBtn, { backgroundColor: colors.surfaceMuted }]}
              accessibilityLabel="Back"
            >
              <Ionicons
                name={canGoBack ? "arrow-back" : "close"}
                size={ico(21)}
                color={colors.text}
              />
            </Pressable>
            <Text
              allowFontScaling={false}
              style={[styles.title, { color: colors.text }]}
              numberOfLines={1}
            >
              {request?.title ||
                (clientApp === "mobile_mistrisewa"
                  ? "Mistri Sewa"
                  : clientApp === "mobile_jobsewa"
                    ? "Job Sewa"
                    : "OnlineHome")}
            </Text>
          </View>

          <View style={styles.rightActions}>
            <Pressable
              onPress={() => {
                setLoadError(null);
                setLoading(true);
                webRef.current?.reload();
              }}
              hitSlop={8}
              style={[styles.iconBtn, { backgroundColor: colors.surfaceMuted }]}
              accessibilityLabel="Reload"
            >
              <Ionicons name="refresh" size={ico(19)} color={colors.text} />
            </Pressable>
            <Pressable
              onPress={handleClose}
              hitSlop={8}
              style={[styles.iconBtn, { backgroundColor: colors.primarySoft }]}
              accessibilityLabel="Close"
            >
              <Ionicons name="close" size={ico(21)} color={colors.primary} />
            </Pressable>
          </View>
        </View>

        {loading && !loadError ? (
          <View style={[styles.loadingStrip, { backgroundColor: colors.primarySoft }]}>
            <ActivityIndicator size="small" color={colors.primary} />
            <Text style={{ color: colors.primary, fontSize: 13, fontWeight: "700" }}>
              {locale === "ne" ? "लोड हुँदैछ..." : "Loading..."}
            </Text>
          </View>
        ) : null}

        {loadError ? (
          <View style={[styles.errorWrap, { backgroundColor: colors.background }]}>
            <Ionicons name="cloud-offline-outline" size={44} color={colors.danger} />
            <Text style={[styles.errorTitle, { color: colors.text }]}>
              {locale === "ne" ? "पेज खुल्न सकेन" : "Could not load page"}
            </Text>
            <Text style={[styles.errorSub, { color: colors.textMuted }]}>{loadError}</Text>
            <Button
              title={locale === "ne" ? "पुनः प्रयास गर्नुहोस्" : "Try Again"}
              icon="refresh-outline"
              onPress={() => {
                setLoadError(null);
                setLoading(true);
                webRef.current?.reload();
              }}
              style={{ marginTop: 14, minWidth: 160 }}
            />
          </View>
        ) : targetUrl ? (
          Platform.OS === "web" ? (
            <View style={{ flex: 1, padding: 16, justifyContent: "center", alignItems: "center" }}>
              <Text style={{ color: colors.textMuted, marginBottom: 12, textAlign: "center" }}>
                {targetUrl}
              </Text>
              <Button title="Close" onPress={handleClose} />
            </View>
          ) : (
            <WebView
              ref={webRef}
              source={{
                uri: targetUrl,
                headers: {
                  "Accept-Language": locale,
                  "X-Client-App": clientApp,
                },
              }}
              onNavigationStateChange={(nav: WebViewNavigation) => setCanGoBack(nav.canGoBack)}
              onShouldStartLoadWithRequest={(req) => {
                const url = req.url || "";
                if (
                  url.startsWith("mailto:") ||
                  url.startsWith("tel:") ||
                  url.startsWith("whatsapp:") ||
                  url.startsWith("https://wa.me/") ||
                  url.startsWith("https://maps.app.goo.gl/") ||
                  url.startsWith("https://www.google.com/maps")
                ) {
                  void Linking.openURL(url).catch(() => {});
                  return false;
                }
                return true;
              }}
              onLoadStart={() => {
                setLoading(true);
                setLoadError(null);
              }}
              onLoadEnd={() => setLoading(false)}
              onError={(ev) => {
                setLoading(false);
                setLoadError(ev.nativeEvent.description || "Network error");
              }}
              sharedCookiesEnabled
              javaScriptEnabled
              domStorageEnabled
              geolocationEnabled
              style={{ flex: 1, backgroundColor: colors.background }}
            />
          )
        ) : null}
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
    gap: 10,
  },
  leftActions: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  rightActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    flex: 1,
    fontSize: 16.5,
    fontWeight: "900",
  },
  loadingStrip: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 7,
  },
  errorWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    gap: 6,
  },
  errorTitle: { fontSize: 18, fontWeight: "900", marginTop: 8 },
  errorSub: { fontSize: 14, textAlign: "center" },
});
