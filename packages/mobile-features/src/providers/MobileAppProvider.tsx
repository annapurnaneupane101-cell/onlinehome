import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { AppState, Linking as RNLinking, Platform, View } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import Constants from "expo-constants";
import * as Localization from "expo-localization";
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
import {
  calculateDistanceKm,
  CITY_CHANGE_THRESHOLD_KM,
  type AuthMeDto,
  type Capability,
  type UserLocationSnapshot,
} from "@onlinehome/schemas";
import { JustInTimeAuthModal } from "../auth/JustInTimeAuthModal";
import { MandatoryPhoneModal } from "../auth/MandatoryPhoneModal";
import { CityChangeModal } from "../location/CityChangeModal";
import { LocationPromptModal } from "../location/LocationPromptModal";
import { AppWalkthroughModal } from "../onboarding/AppWalkthroughModal";
import { HelpFaqModal } from "../onboarding/HelpFaqModal";
import {
  openPlayStoreRating,
  RateAndFeedbackModal,
} from "../onboarding/RateAndFeedbackModal";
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

function isCoordsInNepal(lat: number, lng: number): boolean {
  return lat >= 26.34 && lat <= 30.45 && lng >= 80.05 && lng <= 88.21;
}

function detectDeviceNepalLocale(): Locale {
  try {
    const calendars = Localization.getCalendars?.();
    const tz = (calendars?.[0]?.timeZone || "").toLowerCase();
    if (tz === "asia/kathmandu" || tz === "asia/katmandu") {
      return "ne";
    }
    const locales = Localization.getLocales?.();
    const primary = locales?.[0];
    if (
      primary?.regionCode?.toUpperCase() === "NP" ||
      primary?.languageCode?.toLowerCase() === "ne"
    ) {
      return "ne";
    }
  } catch {
    // Fall through to Intl check
  }
  try {
    const intlTz = (Intl.DateTimeFormat().resolvedOptions().timeZone || "").toLowerCase();
    if (intlTz === "asia/kathmandu" || intlTz === "asia/katmandu") {
      return "ne";
    }
  } catch {
    // Ignore Intl errors
  }
  return "en";
}
const TEXT_SCALE_STORAGE_KEY = "onlinehome_mobile_text_scale_v1";
const LOCATION_STORAGE_KEY = "onlinehome_mobile_location_v1";
const LOCATION_PROMPTED_KEY = "onlinehome_mobile_location_prompted_v1";
const WALKTHROUGH_SEEN_KEY_PREFIX = "onlinehome_mobile_walkthrough_seen_v1_";
const CONFIRM_EXIT_STORAGE_KEY = "onlinehome_mobile_confirm_exit_v1";
const LOCATION_STALE_MS = 30 * 60 * 1000;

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
  appId: "onlinehome_mobile" | "jobsewa_mobile" | "mistrisewa_mobile";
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
  userLocation: UserLocationSnapshot | null;
  detectingLocation: boolean;
  openLocationModal: () => void;
  requestExactLocation: () => Promise<boolean>;
  setManualLocation: (loc: {
    areaName: string;
    fullAddress: string;
    city?: string | null;
    latitude: number;
    longitude: number;
  }) => Promise<void>;
  confirmExitOnBack: boolean;
  setConfirmExitOnBack: (next: boolean) => Promise<void>;
  openWalkthrough: () => void;
  openHelpModal: () => void;
  openFeedbackModal: () => void;
  rateApp: () => Promise<void>;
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
  defaultLocale = MOBILE_DEFAULT_LOCALE,
  geoDefaultNepalNepali = false,
  locationMode = "precise",
  whatsappBottomOffset = 76,
  onNotificationJobTap,
  children,
}: {
  appId: "onlinehome_mobile" | "jobsewa_mobile" | "mistrisewa_mobile";
  scheme: string;
  theme: AppTheme;
  supabaseUrl: string;
  supabaseAnonKey: string;
  apiBaseUrl: string;
  defaultLocale?: Locale;
  geoDefaultNepalNepali?: boolean;
  locationMode?: "precise" | "coarse";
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

  // When geoDefaultNepalNepali is enabled (Mistri Sewa): Nepali inside Nepal, English abroad.
  // OnlineHome & JobSewa continue defaulting to English ('en').
  const [locale, setLocaleState] = useState<Locale>(() =>
    geoDefaultNepalNepali ? detectDeviceNepalLocale() : defaultLocale,
  );
  const localeRef = useRef<Locale>(locale);
  localeRef.current = locale;
  const hasManualLocaleRef = useRef(false);

  const [textScale, setTextScaleState] = useState<TextScaleKey>("normal");
  const [webToolReq, setWebToolReq] = useState<SmartWebToolRequest | null>(null);

  const [authModalVisible, setAuthModalVisible] = useState(false);
  const pendingAuthCallbackRef = useRef<(() => void) | null>(null);

  const [session, setSession] = useState<Session | null>(null);
  const sessionRef = useRef<Session | null>(null);
  sessionRef.current = session;

  const [authMe, setAuthMe] = useState<AuthMeDto | null>(null);
  const [loadingAuth, setLoadingAuth] = useState(true);

  const [userLocation, setUserLocation] = useState<UserLocationSnapshot | null>(null);
  const userLocationRef = useRef<UserLocationSnapshot | null>(null);
  userLocationRef.current = userLocation;
  const [detectingLocation, setDetectingLocation] = useState(false);
  const [walkthroughVisible, setWalkthroughVisible] = useState(false);
  const [helpModalVisible, setHelpModalVisible] = useState(false);
  const [feedbackModalVisible, setFeedbackModalVisible] = useState(false);
  const [confirmExitOnBack, setConfirmExitOnBackState] = useState(true);
  const [locationModalVisible, setLocationModalVisible] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [cityMoveCandidate, setCityMoveCandidate] = useState<{
    snapshot: UserLocationSnapshot;
    distanceKm: number;
  } | null>(null);
  const lastCityCheckAtRef = useRef<number>(0);
  const lastSyncedLocKeyRef = useRef<string | null>(null);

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

  const clientApp =
    appId === "mistrisewa_mobile"
      ? "mobile_mistrisewa"
      : appId === "jobsewa_mobile"
        ? "mobile_jobsewa"
        : "mobile_onlinehome";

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
    let active = true;
    const localeKey =
      appId === "mistrisewa_mobile" ? `${LOCALE_STORAGE_KEY}_${appId}` : LOCALE_STORAGE_KEY;
    void AsyncStorage.getItem(localeKey).then((stored) => {
      if (!active) return;
      if (stored === "en" || stored === "ne") {
        hasManualLocaleRef.current = true;
        setLocaleState(stored);
        localeRef.current = stored;
        return;
      }
      // No manual user toggle yet: verify real country via free Vercel IP header
      // so users physically in Nepal default to Nepali even on US-English phones,
      // and users outside Nepal default to English.
      if (geoDefaultNepalNepali) {
        void api.geo
          .country()
          .then((res) => {
            if (!active || hasManualLocaleRef.current) return;
            const rec = res?.data?.recommendedLocale;
            if ((rec === "ne" || rec === "en") && rec !== localeRef.current) {
              setLocaleState(rec);
              localeRef.current = rec;
              void queryClient.invalidateQueries();
            }
          })
          .catch(() => null);
      }
    });
    void AsyncStorage.getItem(TEXT_SCALE_STORAGE_KEY).then((stored) => {
      if (active && (stored === "compact" || stored === "normal" || stored === "large")) {
        setTextScaleState(stored);
      }
    });
    return () => {
      active = false;
    };
  }, [api, appId, geoDefaultNepalNepali, queryClient]);

  const persistLocation = useCallback(
    async (snapshot: UserLocationSnapshot) => {
      setUserLocation(snapshot);
      userLocationRef.current = snapshot;
      await AsyncStorage.setItem(LOCATION_STORAGE_KEY, JSON.stringify(snapshot)).catch(() => null);
      await AsyncStorage.setItem(LOCATION_PROMPTED_KEY, "1").catch(() => null);

      // If user has not manually switched language yet, refine geo-default using real GPS
      if (geoDefaultNepalNepali && !hasManualLocaleRef.current && snapshot.source === "gps") {
        const gpsLocale: Locale = isCoordsInNepal(snapshot.latitude, snapshot.longitude)
          ? "ne"
          : "en";
        if (gpsLocale !== localeRef.current) {
          setLocaleState(gpsLocale);
          localeRef.current = gpsLocale;
          void queryClient.invalidateQueries();
        }
      }

      if (sessionRef.current) {
        const syncKey = `${snapshot.latitude.toFixed(5)},${snapshot.longitude.toFixed(5)},${snapshot.fullAddress}`;
        if (lastSyncedLocKeyRef.current !== syncKey) {
          lastSyncedLocKeyRef.current = syncKey;
          void api.auth
            .updateProfile({
              latitude: snapshot.latitude,
              longitude: snapshot.longitude,
              address: snapshot.fullAddress,
              locationPermission: snapshot.source === "gps",
            })
            .then((res) => {
              if (res?.data) setAuthMe(res.data);
            })
            .catch(() => {
              lastSyncedLocKeyRef.current = null;
            });
        }
      }
    },
    [api, geoDefaultNepalNepali, queryClient],
  );

  const resolveCoordsToSnapshot = useCallback(
    async (latitude: number, longitude: number, source: "gps" | "manual"): Promise<UserLocationSnapshot> => {
      let areaName = "";
      let fullAddress = "";
      let city: string | null = null;
      let locationId: number | null = null;

      try {
        const rev = await api.locations.reverse(latitude, longitude);
        if (rev?.data) {
          areaName = rev.data.areaName;
          fullAddress = rev.data.fullAddress;
          city = rev.data.city;
          locationId = rev.data.locationId;
        }
      } catch {
        // Fallback to native reverse geocoder below
      }

      if (!areaName && Platform.OS !== "web") {
        try {
          const Location = await import("expo-location");
          const places = await Location.reverseGeocodeAsync({ latitude, longitude });
          const p = places[0];
          if (p) {
            const localPart = p.district || p.subregion || p.street || p.name || "";
            const cityPart = p.city || p.region || "";
            areaName = [localPart, cityPart].filter(Boolean).join(", ");
            fullAddress = [p.name, p.street, p.district, p.city].filter(Boolean).join(", ");
            city = cityPart || null;
          }
        } catch {
          // Ignore native geocoder error
        }
      }

      const fallbackLabel = `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`;
      return {
        latitude,
        longitude,
        areaName: areaName || fallbackLabel,
        fullAddress: fullAddress || areaName || fallbackLabel,
        city,
        locationId,
        source,
        updatedAt: new Date().toISOString(),
      };
    },
    [api],
  );

  const requestExactLocation = useCallback(async (): Promise<boolean> => {
    setLocationError(null);
    setDetectingLocation(true);
    try {
      if (Platform.OS === "web") {
        type WebGeoPos = { coords: { latitude: number; longitude: number } };
        type WebGeoApi = {
          getCurrentPosition: (
            success: (pos: WebGeoPos) => void,
            error: (err: unknown) => void,
            options?: { enableHighAccuracy?: boolean; timeout?: number },
          ) => void;
        };
        const geo = (globalThis as { navigator?: { geolocation?: WebGeoApi } }).navigator
          ?.geolocation;
        if (!geo) {
          setLocationError(getDictionary(localeRef.current).location.permissionDenied);
          return false;
        }
        const pos = await new Promise<WebGeoPos>((resolve, reject) => {
          geo.getCurrentPosition(resolve, reject, {
            enableHighAccuracy: true,
            timeout: 12_000,
          });
        });
        const snap = await resolveCoordsToSnapshot(
          pos.coords.latitude,
          pos.coords.longitude,
          "gps",
        );
        await persistLocation(snap);
        return true;
      }

      const Location = await import("expo-location");
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        setLocationError(getDictionary(localeRef.current).location.permissionDenied);
        return false;
      }

      const pos = await Location.getCurrentPositionAsync({
        accuracy:
          locationMode === "coarse"
            ? Location.Accuracy.Low
            : Location.Accuracy.Balanced,
      });
      const snap = await resolveCoordsToSnapshot(
        pos.coords.latitude,
        pos.coords.longitude,
        "gps",
      );
      await persistLocation(snap);
      return true;
    } catch {
      setLocationError(getDictionary(localeRef.current).location.permissionDenied);
      return false;
    } finally {
      setDetectingLocation(false);
    }
  }, [persistLocation, resolveCoordsToSnapshot]);

  const setManualLocation = useCallback(
    async (loc: {
      areaName: string;
      fullAddress: string;
      city?: string | null;
      latitude: number;
      longitude: number;
    }) => {
      setLocationError(null);
      await persistLocation({
        latitude: loc.latitude,
        longitude: loc.longitude,
        areaName: loc.areaName,
        fullAddress: loc.fullAddress,
        city: loc.city ?? null,
        source: "manual",
        updatedAt: new Date().toISOString(),
      });
    },
    [persistLocation],
  );

  const openLocationModal = useCallback(() => {
    setLocationError(null);
    setLocationModalVisible(true);
  }, []);

  const setConfirmExitOnBack = useCallback(async (next: boolean) => {
    setConfirmExitOnBackState(next);
    await AsyncStorage.setItem(CONFIRM_EXIT_STORAGE_KEY, next ? "1" : "0").catch(() => null);
  }, []);

  const openWalkthrough = useCallback(() => setWalkthroughVisible(true), []);
  const openHelpModal = useCallback(() => setHelpModalVisible(true), []);
  const openFeedbackModal = useCallback(() => setFeedbackModalVisible(true), []);
  const rateApp = useCallback(async () => {
    await openPlayStoreRating(appId);
  }, [appId]);

  // Hydrate first-time walkthrough & back-button exit preference on cold start
  useEffect(() => {
    let active = true;
    const wtKey = `${WALKTHROUGH_SEEN_KEY_PREFIX}${appId}`;
    void (async () => {
      try {
        const [seenWt, savedConfirmExit] = await Promise.all([
          AsyncStorage.getItem(wtKey),
          AsyncStorage.getItem(CONFIRM_EXIT_STORAGE_KEY),
        ]);
        if (!active) return;
        if (savedConfirmExit === "0") {
          setConfirmExitOnBackState(false);
        } else if (savedConfirmExit === "1") {
          setConfirmExitOnBackState(true);
        }
        if (!seenWt) {
          setWalkthroughVisible(true);
        }
      } catch {
        // Ignore storage read errors
      }
    })();
    return () => {
      active = false;
    };
  }, [appId]);

  const checkForegroundCityChange = useCallback(
    async (saved: UserLocationSnapshot, allowSilentRefresh: boolean) => {
      if (Platform.OS === "web") return;
      const now = Date.now();
      if (now - lastCityCheckAtRef.current < 60_000) return;
      lastCityCheckAtRef.current = now;

      try {
        const Location = await import("expo-location");
        const perm = await Location.getForegroundPermissionsAsync();
        if (perm.status !== "granted") return;

        const pos = await Location.getCurrentPositionAsync({
          accuracy:
            locationMode === "coarse"
              ? Location.Accuracy.Low
              : Location.Accuracy.Balanced,
        });

        const distKm = calculateDistanceKm(
          saved.latitude,
          saved.longitude,
          pos.coords.latitude,
          pos.coords.longitude,
        );

        if (distKm >= 5) {
          const refreshed = await resolveCoordsToSnapshot(
            pos.coords.latitude,
            pos.coords.longitude,
            "gps",
          );
          const prevCity = (saved.city || "").trim().toLowerCase();
          const nextCity = (refreshed.city || "").trim().toLowerCase();
          const cityChanged = Boolean(prevCity && nextCity && prevCity !== nextCity);

          if (distKm >= CITY_CHANGE_THRESHOLD_KM || cityChanged) {
            setCityMoveCandidate({
              snapshot: refreshed,
              distanceKm: Math.round(distKm),
            });
            return;
          }
          if (allowSilentRefresh) {
            await persistLocation(refreshed);
          }
          return;
        }

        if (allowSilentRefresh) {
          const refreshed = await resolveCoordsToSnapshot(
            pos.coords.latitude,
            pos.coords.longitude,
            "gps",
          );
          await persistLocation(refreshed);
        }
      } catch {
        // Silent foreground check — never nag if GPS unavailable
      }
    },
    [locationMode, persistLocation, resolveCoordsToSnapshot],
  );

  // Fast-hydrate cached location from AsyncStorage on cold start;
  // check foreground city movement (>= 15 km or new city) if permission already granted,
  // or show polite first-open prompt (never repeats intro walkthrough on returning opens).
  useEffect(() => {
    let active = true;
    let promptTimer: ReturnType<typeof setTimeout> | null = null;

    void (async () => {
      try {
        const [rawLoc, prompted] = await Promise.all([
          AsyncStorage.getItem(LOCATION_STORAGE_KEY),
          AsyncStorage.getItem(LOCATION_PROMPTED_KEY),
        ]);
        if (!active) return;

        if (rawLoc) {
          const parsed = JSON.parse(rawLoc) as UserLocationSnapshot;
          if (typeof parsed?.latitude === "number" && typeof parsed?.longitude === "number") {
            setUserLocation(parsed);
            userLocationRef.current = parsed;
            const ageMs = Date.now() - new Date(parsed.updatedAt || 0).getTime();
            const allowSilentRefresh = parsed.source === "gps" && ageMs > LOCATION_STALE_MS;
            void checkForegroundCityChange(parsed, allowSilentRefresh);
            return;
          }
        }

        if (!prompted) {
          promptTimer = setTimeout(() => {
            if (active && !userLocationRef.current) {
              setLocationModalVisible(true);
            }
          }, 800);
        }
      } catch {
        // Ignore storage read errors
      }
    })();

    return () => {
      active = false;
      if (promptTimer) clearTimeout(promptTimer);
    };
  }, [checkForegroundCityChange]);

  // Re-check city movement when returning to foreground after >= 30 minutes
  useEffect(() => {
    if (Platform.OS === "web") return;
    const sub = AppState.addEventListener("change", (nextState) => {
      if (nextState !== "active") return;
      const saved = userLocationRef.current;
      if (!saved) return;
      if (Date.now() - lastCityCheckAtRef.current < LOCATION_STALE_MS) return;
      void checkForegroundCityChange(saved, saved.source === "gps");
    });
    return () => sub.remove();
  }, [checkForegroundCityChange]);

  // Sync location <-> Supabase profile whenever user authenticates
  useEffect(() => {
    if (!session || !authMe) return;
    const localLoc = userLocationRef.current;
    if (localLoc) {
      const syncKey = `${localLoc.latitude.toFixed(5)},${localLoc.longitude.toFixed(5)},${localLoc.fullAddress}`;
      if (lastSyncedLocKeyRef.current !== syncKey) {
        lastSyncedLocKeyRef.current = syncKey;
        void api.auth
          .updateProfile({
            latitude: localLoc.latitude,
            longitude: localLoc.longitude,
            address: localLoc.fullAddress,
            locationPermission: localLoc.source === "gps",
          })
          .catch(() => {
            lastSyncedLocKeyRef.current = null;
          });
      }
    } else if (typeof authMe.latitude === "number" && typeof authMe.longitude === "number") {
      const hydrated: UserLocationSnapshot = {
        latitude: authMe.latitude,
        longitude: authMe.longitude,
        areaName: authMe.address || `${authMe.latitude.toFixed(4)}, ${authMe.longitude.toFixed(4)}`,
        fullAddress: authMe.address || `${authMe.latitude.toFixed(4)}, ${authMe.longitude.toFixed(4)}`,
        source: "profile",
        updatedAt: authMe.locationUpdatedAt || new Date().toISOString(),
      };
      setUserLocation(hydrated);
      userLocationRef.current = hydrated;
      void AsyncStorage.setItem(LOCATION_STORAGE_KEY, JSON.stringify(hydrated)).catch(() => null);
    }
  }, [api, authMe, session]);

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
      hasManualLocaleRef.current = true;
      setLocaleState(next);
      localeRef.current = next;
      const localeKey =
        appId === "mistrisewa_mobile" ? `${LOCALE_STORAGE_KEY}_${appId}` : LOCALE_STORAGE_KEY;
      await AsyncStorage.setItem(localeKey, next);
      if (sessionRef.current) {
        void api.auth.updateProfile({ preferredLocale: next }).catch(() => null);
      }
      void queryClient.invalidateQueries();
    },
    [api, appId, queryClient],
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
      userLocation,
      detectingLocation,
      openLocationModal,
      requestExactLocation,
      setManualLocation,
      confirmExitOnBack,
      setConfirmExitOnBack,
      openWalkthrough,
      openHelpModal,
      openFeedbackModal,
      rateApp,
    }),
    [
      api,
      apiBaseUrl,
      appId,
      authMe,
      confirmExitOnBack,
      detectingLocation,
      dict,
      hasCapability,
      loadingAuth,
      locale,
      openAuthModal,
      openFeedbackModal,
      openHelpModal,
      openLocationModal,
      openWalkthrough,
      openWebTool,
      publicData,
      rateApp,
      refreshMe,
      requestExactLocation,
      requireAuth,
      scheme,
      session,
      setConfirmExitOnBack,
      setLocale,
      setManualLocation,
      setTextScale,
      signInWithEmail,
      signInWithOAuth,
      signOut,
      signUpWithEmail,
      supabase,
      t,
      textScale,
      userLocation,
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
          <MandatoryPhoneModal
            visible={!loadingAuth && Boolean(session && authMe && !authMe.phone?.trim())}
            fullName={authMe?.fullName}
            email={authMe?.email}
            dict={dict}
            onSave={async (phone) => {
              const res = await api.auth.updateProfile({ phone });
              setAuthMe(res.data);
            }}
            onSignOut={signOut}
          />
          <LocationPromptModal
            visible={
              locationModalVisible &&
              !walkthroughVisible &&
              !authModalVisible &&
              !(session && authMe && !authMe.phone?.trim())
            }
            locale={locale}
            dict={dict}
            currentLocation={userLocation}
            detecting={detectingLocation}
            errorMsg={locationError}
            onRequestGps={requestExactLocation}
            onSelectManual={setManualLocation}
            onClose={() => {
              setLocationModalVisible(false);
              void AsyncStorage.setItem(LOCATION_PROMPTED_KEY, "1").catch(() => null);
            }}
          />
          <CityChangeModal
            visible={
              Boolean(cityMoveCandidate) &&
              !walkthroughVisible &&
              !locationModalVisible &&
              !authModalVisible &&
              !(session && authMe && !authMe.phone?.trim())
            }
            dict={dict}
            candidate={cityMoveCandidate?.snapshot ?? null}
            distanceKm={cityMoveCandidate?.distanceKm ?? 0}
            onConfirm={() => {
              if (cityMoveCandidate) {
                void persistLocation(cityMoveCandidate.snapshot);
              }
              setCityMoveCandidate(null);
            }}
            onKeepCurrent={() => setCityMoveCandidate(null)}
          />
          <AppWalkthroughModal
            visible={walkthroughVisible}
            appId={appId}
            locale={locale}
            dict={dict}
            onClose={() => {
              setWalkthroughVisible(false);
              void AsyncStorage.setItem(
                `${WALKTHROUGH_SEEN_KEY_PREFIX}${appId}`,
                "1",
              ).catch(() => null);
            }}
          />
          <HelpFaqModal
            visible={helpModalVisible}
            appId={appId}
            locale={locale}
            dict={dict}
            onClose={() => setHelpModalVisible(false)}
            onReplayWalkthrough={() => setWalkthroughVisible(true)}
          />
          <RateAndFeedbackModal
            visible={feedbackModalVisible}
            appId={appId}
            locale={locale}
            dict={dict}
            userName={authMe?.fullName}
            userEmail={authMe?.email}
            userPhone={authMe?.phone}
            onClose={() => setFeedbackModalVisible(false)}
          />
        </MobileAppContext.Provider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
