import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Linking as RNLinking, Platform, View } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import Constants from "expo-constants";
import { createClient, type Session, type SupabaseClient } from "@supabase/supabase-js";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createApiClient, type OnlineHomeApiClient } from "@onlinehome/api-client";
import {
  getDictionary,
  translate,
  type Dictionary,
  type Locale,
} from "@onlinehome/i18n";
import { ThemeProvider, type AppTheme, type TextScaleKey } from "@onlinehome/mobile-ui";
import type { AuthMeDto, Capability } from "@onlinehome/schemas";
import { JustInTimeAuthModal } from "../auth/JustInTimeAuthModal";
import { FloatingWhatsAppChat } from "../support/FloatingWhatsAppChat";
import {
  createMobilePublicDataClient,
  type MobilePublicDataClient,
} from "../data/supabaseReads";
import {
  SmartWebViewModal,
  type SmartWebToolRequest,
} from "../webview/SmartWebViewModal";

type SecureStoreModule = typeof import("expo-secure-store");
type WebBrowserModule = typeof import("expo-web-browser");

let cachedSecureStore: SecureStoreModule | null | undefined;
async function getSecureStore(): Promise<SecureStoreModule | null> {
  if (Platform.OS === "web") return null;
  if (cachedSecureStore !== undefined) return cachedSecureStore;
  try {
    cachedSecureStore = await import("expo-secure-store");
  } catch {
    cachedSecureStore = null;
  }
  return cachedSecureStore;
}

let cachedWebBrowser: WebBrowserModule | null | undefined;
async function getWebBrowser(): Promise<WebBrowserModule | null> {
  if (cachedWebBrowser !== undefined) return cachedWebBrowser;
  try {
    cachedWebBrowser = await import("expo-web-browser");
  } catch {
    cachedWebBrowser = null;
  }
  return cachedWebBrowser;
}

void getWebBrowser().then((wb) => {
  try {
    wb?.maybeCompleteAuthSession();
  } catch {
    // Ignore if auth session completion is unavailable during cold boot
  }
});

const inflightAuthCodes = new Map<string, Promise<void>>();

export async function exchangeOAuthCodeOnce(
  supabase: SupabaseClient,
  code: string,
): Promise<void> {
  const existing = inflightAuthCodes.get(code);
  if (existing) {
    await existing;
    return;
  }
  const promise = (async () => {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) {
      const { data } = await supabase.auth.getSession();
      if (!data.session) {
        throw new Error(error.message);
      }
    }
  })();
  inflightAuthCodes.set(code, promise);
  try {
    await promise;
  } finally {
    setTimeout(() => inflightAuthCodes.delete(code), 30_000);
  }
}

const LOCALE_STORAGE_KEY = "onlinehome_mobile_locale_v2";
const MOBILE_DEFAULT_LOCALE: Locale = "en";
const TEXT_SCALE_STORAGE_KEY = "onlinehome_mobile_text_scale_v1";

const SECURE_STORE_MAX_BYTES = 1800;

const secureStoreAdapter = {
  getItem: async (key: string): Promise<string | null> => {
    const SecureStore = await getSecureStore();
    if (!SecureStore) {
      return AsyncStorage.getItem(key).catch(() => null);
    }
    try {
      const secured = await SecureStore.getItemAsync(key);
      if (secured !== null) return secured;
    } catch {
      // Android Keystore can throw AEADBadTagException after reinstall/backup restore
      void SecureStore.deleteItemAsync(key).catch(() => null);
    }
    return AsyncStorage.getItem(key).catch(() => null);
  },
  setItem: async (key: string, value: string): Promise<void> => {
    const SecureStore = await getSecureStore();
    if (!SecureStore) {
      await AsyncStorage.setItem(key, value).catch(() => null);
      return;
    }
    if (value.length <= SECURE_STORE_MAX_BYTES) {
      try {
        await SecureStore.setItemAsync(key, value);
        await AsyncStorage.removeItem(key).catch(() => null);
        return;
      } catch {
        // Fall through to AsyncStorage if Android Keystore rejects the write
      }
    } else {
      void SecureStore.deleteItemAsync(key).catch(() => null);
    }
    await AsyncStorage.setItem(key, value).catch(() => null);
  },
  removeItem: async (key: string): Promise<void> => {
    const SecureStore = await getSecureStore();
    if (SecureStore) {
      await SecureStore.deleteItemAsync(key).catch(() => null);
    }
    await AsyncStorage.removeItem(key).catch(() => null);
  },
};

export interface MobileAppContextValue {
  appId: "onlinehome_mobile" | "jobsewa_mobile";
  scheme: string;
  apiBaseUrl: string;
  locale: Locale;
  dict: Dictionary;
  t: (key: string) => string;
  setLocale: (next: Locale) => Promise<void>;
  textScale: TextScaleKey;
  setTextScale: (next: TextScaleKey) => Promise<void>;
  openWebTool: (req: SmartWebToolRequest) => void;
  supabase: SupabaseClient;
  api: OnlineHomeApiClient;
  publicData: MobilePublicDataClient;
  session: Session | null;
  authMe: AuthMeDto | null;
  loadingAuth: boolean;
  hasCapability: (...caps: Capability[]) => boolean;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (
    email: string,
    password: string,
    fullName: string,
    phone?: string,
  ) => Promise<void>;
  signInWithOAuth: (provider: "google" | "facebook") => Promise<boolean>;
  signOut: () => Promise<void>;
  refreshMe: () => Promise<void>;
  openAuthModal: (onSuccess?: () => void) => void;
  requireAuth: (onSuccess: () => void) => boolean;
}

const MobileAppContext = createContext<MobileAppContextValue | null>(null);

export function useMobileApp(): MobileAppContextValue {
  const ctx = useContext(MobileAppContext);
  if (!ctx) {
    throw new Error("useMobileApp must be used inside MobileAppProvider");
  }
  return ctx;
}

export function MobileAppProvider({
  appId,
  scheme,
  theme,
  supabaseUrl,
  supabaseAnonKey,
  apiBaseUrl,
  whatsappBottomOffset = 76,
  onNotificationJobTap,
  children,
}: {
  appId: "onlinehome_mobile" | "jobsewa_mobile";
  scheme: string;
  theme: AppTheme;
  supabaseUrl: string;
  supabaseAnonKey: string;
  apiBaseUrl: string;
  whatsappBottomOffset?: number;
  onNotificationJobTap?: (jobId: string | number) => void;
  children: React.ReactNode;
}) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            retry: 1,
            staleTime: 60_000,
            gcTime: 10 * 60_000,
            refetchOnWindowFocus: false,
          },
        },
      }),
  );

  // Mobile apps default to English ('en'); Web defaults to Nepali ('ne')
  const [locale, setLocaleState] = useState<Locale>(MOBILE_DEFAULT_LOCALE);
  const localeRef = useRef<Locale>(locale);
  localeRef.current = locale;

  const [textScale, setTextScaleState] = useState<TextScaleKey>("normal");
  const [webToolReq, setWebToolReq] = useState<SmartWebToolRequest | null>(null);

  const [authModalVisible, setAuthModalVisible] = useState(false);
  const pendingAuthCallbackRef = useRef<(() => void) | null>(null);

  const [session, setSession] = useState<Session | null>(null);
  const sessionRef = useRef<Session | null>(null);
  sessionRef.current = session;

  const [authMe, setAuthMe] = useState<AuthMeDto | null>(null);
  const [loadingAuth, setLoadingAuth] = useState(true);

  const supabase = useMemo(
    () =>
      createClient(
        supabaseUrl || "https://edprxvdtxhpeoxztcmon.supabase.co",
        supabaseAnonKey || "public-anon-key",
        {
          auth: {
            storage: secureStoreAdapter,
            flowType: "pkce",
            autoRefreshToken: true,
            persistSession: true,
            detectSessionInUrl: false,
          },
        },
      ),
    [supabaseAnonKey, supabaseUrl],
  );

  const clientApp = appId === "jobsewa_mobile" ? "mobile_jobsewa" : "mobile_onlinehome";

  const api = useMemo(
    () =>
      createApiClient({
        baseUrl: apiBaseUrl,
        clientApp,
        getLocale: () => localeRef.current,
        getAccessToken: async () => {
          if (sessionRef.current?.access_token) return sessionRef.current.access_token;
          const { data } = await supabase.auth.getSession();
          return data.session?.access_token ?? null;
        },
      }),
    [apiBaseUrl, clientApp, supabase],
  );

  const publicData = useMemo(
    () =>
      createMobilePublicDataClient({
        supabase,
        api,
        getLocale: () => localeRef.current,
      }),
    [api, supabase],
  );

  useEffect(() => {
    void AsyncStorage.getItem(LOCALE_STORAGE_KEY).then((stored) => {
      if (stored === "en" || stored === "ne") {
        setLocaleState(stored);
      }
    });
    void AsyncStorage.getItem(TEXT_SCALE_STORAGE_KEY).then((stored) => {
      if (stored === "compact" || stored === "normal" || stored === "large") {
        setTextScaleState(stored);
      }
    });
  }, []);

  const setTextScale = useCallback(async (next: TextScaleKey) => {
    setTextScaleState(next);
    await AsyncStorage.setItem(TEXT_SCALE_STORAGE_KEY, next).catch(() => null);
  }, []);

  const openWebTool = useCallback((req: SmartWebToolRequest) => {
    setWebToolReq(req);
  }, []);

  useEffect(() => {
    if (Platform.OS === "web" || !onNotificationJobTap) return;
    let sub: { remove: () => void } | null = null;
    void import("expo-notifications")
      .then((Notifications) => {
        sub = Notifications.addNotificationResponseReceivedListener((response) => {
          const data = response.notification.request.content.data as { jobId?: number | string };
          if (data?.jobId) {
            onNotificationJobTap(data.jobId);
          }
        });
      })
      .catch(() => null);
    return () => {
      sub?.remove();
    };
  }, [onNotificationJobTap]);

  const registerPushTokenSafe = useCallback(async () => {
    // Skip remote push registration in web or Expo Go (Expo SDK 53+ limits remote push to Dev/EAS builds)
    if (Platform.OS === "web" || Constants.executionEnvironment === "storeClient") {
      return;
    }
    try {
      const Notifications = await import("expo-notifications");
      const perm = await Notifications.getPermissionsAsync();
      let status = perm.status;
      if (status !== "granted") {
        const req = await Notifications.requestPermissionsAsync();
        status = req.status;
      }
      if (status !== "granted") return;
      const projectId =
        (Constants.expoConfig?.extra as { eas?: { projectId?: string } } | undefined)?.eas
          ?.projectId;
      const pushRes = await Notifications.getExpoPushTokenAsync(
        projectId ? { projectId } : undefined,
      );
      if (pushRes?.data) {
        await api.devices.registerPushToken({
          token: pushRes.data,
          appId,
          platform: Platform.OS === "ios" ? "ios" : "android",
          locale: localeRef.current,
        });
      }
    } catch {
      // Non-fatal in simulators without push capability
    }
  }, [api, appId]);

  const refreshMe = useCallback(async () => {
    try {
      const res = await api.auth.me();
      setAuthMe(res.data);
      void registerPushTokenSafe();
    } catch {
      setAuthMe(null);
    }
  }, [api, registerPushTokenSafe]);

  useEffect(() => {
    let active = true;
    void supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!active) return;
        setSession(data.session ?? null);
        if (data.session) {
          void refreshMe().finally(() => active && setLoadingAuth(false));
        } else {
          setLoadingAuth(false);
        }
      })
      .catch(() => {
        if (active) setLoadingAuth(false);
      });

    const { data: listener } = supabase.auth.onAuthStateChange((_evt, nextSession) => {
      if (!active) return;
      setSession(nextSession ?? null);
      if (nextSession) {
        void refreshMe();
      } else {
        setAuthMe(null);
      }
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, [refreshMe, supabase]);

  const setLocale = useCallback(
    async (next: Locale) => {
      setLocaleState(next);
      localeRef.current = next;
      await AsyncStorage.setItem(LOCALE_STORAGE_KEY, next);
      if (sessionRef.current) {
        void api.auth.updateProfile({ preferredLocale: next }).catch(() => null);
      }
      void queryClient.invalidateQueries();
    },
    [api, queryClient],
  );

  // Strictly Email/Password + Google OAuth + Facebook OAuth (ZERO phone/SMS auth)
  const signInWithEmail = useCallback(
    async (email: string, password: string) => {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });
      if (error) throw new Error(error.message);
      await refreshMe();
    },
    [refreshMe, supabase],
  );

  const signUpWithEmail = useCallback(
    async (email: string, password: string, fullName: string, phone?: string) => {
      const { error } = await supabase.auth.signUp({
        email: email.trim().toLowerCase(),
        password,
        options: {
          data: {
            full_name: fullName.trim(),
            name: fullName.trim(),
            phoneNumber: phone?.trim() || null,
          },
        },
      });
      if (error) throw new Error(error.message);
      await refreshMe();
    },
    [refreshMe, supabase],
  );

  const signInWithOAuth = useCallback(
    async (provider: "google" | "facebook"): Promise<boolean> => {
      const webOrigin = (globalThis as { location?: { origin?: string } }).location?.origin;
      let redirectTo =
        Platform.OS === "web" && webOrigin
          ? `${webOrigin}/auth/callback`
          : `${scheme}://auth/callback`;
      try {
        const ExpoLinking = await import("expo-linking");
        redirectTo = ExpoLinking.createURL("auth/callback", { scheme });
      } catch {
        // Fallback to direct scheme URL when ExpoLinking native module isn't linked
      }

      const { data, error } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo,
          skipBrowserRedirect: true,
          ...(provider === "facebook" ? { scopes: "public_profile,email" } : {}),
        },
      });
      if (error || !data?.url) {
        throw new Error(error?.message || `Failed to start ${provider} sign in.`);
      }

      const WebBrowser = await getWebBrowser();
      if (!WebBrowser) {
        await RNLinking.openURL(data.url);
        return false;
      }

      const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
      if (result.type !== "success" || !result.url) {
        return false;
      }

      const parsed = new URL(result.url);
      const errDesc =
        parsed.searchParams.get("error_description") || parsed.searchParams.get("error");
      if (errDesc) {
        throw new Error(errDesc);
      }

      const code = parsed.searchParams.get("code");
      if (code) {
        await exchangeOAuthCodeOnce(supabase, code);
        await refreshMe();
        return true;
      }

      const hashParams = new URLSearchParams(parsed.hash.replace(/^#/, ""));
      const accessToken = hashParams.get("access_token");
      const refreshToken = hashParams.get("refresh_token");
      if (accessToken && refreshToken) {
        const { error: setErr } = await supabase.auth.setSession({
          access_token: accessToken,
          refresh_token: refreshToken,
        });
        if (setErr) throw new Error(setErr.message);
        await refreshMe();
        return true;
      }

      return false;
    },
    [refreshMe, scheme, supabase],
  );

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    setAuthMe(null);
    setSession(null);
    queryClient.clear();
  }, [queryClient, supabase]);

  const dict = useMemo(() => getDictionary(locale), [locale]);
  const t = useCallback((key: string) => translate(locale, key), [locale]);

  const hasCapability = useCallback(
    (...caps: Capability[]) => {
      if (!authMe) return false;
      if (authMe.isAdmin) return true;
      return caps.some((c) => authMe.capabilities.includes(c));
    },
    [authMe],
  );

  const openAuthModal = useCallback((onSuccess?: () => void) => {
    pendingAuthCallbackRef.current = onSuccess ?? null;
    setAuthModalVisible(true);
  }, []);

  const requireAuth = useCallback((onSuccess: () => void) => {
    if (sessionRef.current) {
      onSuccess();
      return true;
    }
    pendingAuthCallbackRef.current = onSuccess;
    setAuthModalVisible(true);
    return false;
  }, []);

  const value = useMemo<MobileAppContextValue>(
    () => ({
      appId,
      scheme,
      apiBaseUrl,
      locale,
      dict,
      t,
      setLocale,
      textScale,
      setTextScale,
      openWebTool,
      supabase,
      api,
      publicData,
      session,
      authMe,
      loadingAuth,
      hasCapability,
      signInWithEmail,
      signUpWithEmail,
      signInWithOAuth,
      signOut,
      refreshMe,
      openAuthModal,
      requireAuth,
    }),
    [
      api,
      apiBaseUrl,
      appId,
      authMe,
      dict,
      hasCapability,
      loadingAuth,
      locale,
      openAuthModal,
      openWebTool,
      publicData,
      refreshMe,
      requireAuth,
      scheme,
      session,
      setLocale,
      setTextScale,
      signInWithEmail,
      signInWithOAuth,
      signOut,
      signUpWithEmail,
      supabase,
      t,
      textScale,
    ],
  );

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider theme={theme} textScale={textScale}>
        <MobileAppContext.Provider value={value}>
          <View style={{ flex: 1 }}>
            {children}
            <FloatingWhatsAppChat bottomOffset={whatsappBottomOffset} />
          </View>
          <SmartWebViewModal
            visible={Boolean(webToolReq)}
            request={webToolReq}
            apiBaseUrl={apiBaseUrl}
            locale={locale}
            textScale={textScale}
            clientApp={clientApp}
            onClose={() => setWebToolReq(null)}
          />
          <JustInTimeAuthModal
            visible={authModalVisible}
            draftHint={dict.auth.draftSavedHint}
            onClose={() => {
              setAuthModalVisible(false);
              pendingAuthCallbackRef.current = null;
            }}
            onSuccess={() => {
              const cb = pendingAuthCallbackRef.current;
              pendingAuthCallbackRef.current = null;
              cb?.();
            }}
          />
        </MobileAppContext.Provider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
