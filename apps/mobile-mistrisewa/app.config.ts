/// <reference types="node" />
import fs from "node:fs";
import path from "node:path";
import type { ExpoConfig } from "expo/config";

// Read ONLY safe public keys from the single root `.env` during local dev.
// On Google Play / EAS Cloud Builds, process.env (from eas.json / Expo dashboard) takes precedence.
// Server secrets (DATABASE_URL, SUPABASE_SERVICE_ROLE_KEY, etc.) are NEVER read or bundled.
function readRootPublicEnv(): Record<string, string> {
  const rootEnvPath = path.resolve(__dirname, "../../.env");
  if (!fs.existsSync(rootEnvPath)) return {};
  const out: Record<string, string> = {};
  const raw = fs.readFileSync(rootEnvPath, "utf8");
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    if (
      key.startsWith("EXPO_PUBLIC_") ||
      key === "NEXT_PUBLIC_SUPABASE_URL" ||
      key === "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY" ||
      key === "NEXT_PUBLIC_SUPABASE_ANON_KEY"
    ) {
      let val = trimmed.slice(eq + 1).trim();
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1);
      }
      out[key] = val;
    }
  }
  return out;
}

const rootPub = readRootPublicEnv();
const env = (key: string) => process.env[key] || rootPub[key] || "";

const ANDROID_PACKAGE = "np.com.mistrisewa.app";

const config: ExpoConfig = {
  name: "Mistri Sewa",
  slug: "mistrisewa",
  owner: "ashokabrother",
  version: "1.0.1",
  orientation: "portrait",
  scheme: "mistrisewa",
  icon: "./assets/icon.png",
  userInterfaceStyle: "light",
  ios: {
    supportsTablet: true,
    bundleIdentifier: ANDROID_PACKAGE,
    associatedDomains: ["applinks:onlinehome.com.np", "applinks:www.onlinehome.com.np"],
    infoPlist: {
      NSLocationWhenInUseUsageDescription:
        "Mistri Sewa uses your location while the app is open to find nearby technicians and share your repair pin with your confirmed Mistri.",
      NSPhotoLibraryUsageDescription:
        "Optionally attach photos of the broken item so the Mistri brings the right tools.",
    },
  },
  android: {
    package: ANDROID_PACKAGE,
    // versionCode is managed & auto-incremented remotely by EAS (eas.json -> appVersionSource: "remote")
    adaptiveIcon: {
      foregroundImage: "./assets/adaptive-icon.png",
      backgroundColor: "#c2410c",
    },
    permissions: [
      "ACCESS_FINE_LOCATION",
      "ACCESS_COARSE_LOCATION",
      "POST_NOTIFICATIONS",
    ],
    // Strictly block AD_ID, legacy READ_MEDIA_* (Android Photo Picker used instead),
    // and BACKGROUND_LOCATION for fast, clean Google Play compliance.
    blockedPermissions: [
      "com.google.android.gms.permission.AD_ID",
      "android.permission.READ_MEDIA_IMAGES",
      "android.permission.READ_MEDIA_VIDEO",
      "android.permission.ACCESS_BACKGROUND_LOCATION",
    ],
    intentFilters: [
      {
        action: "VIEW",
        autoVerify: true,
        data: [
          { scheme: "https", host: "onlinehome.com.np", pathPrefix: "/mistri-sewa" },
          { scheme: "https", host: "onlinehome.com.np", pathPrefix: "/en/mistri-sewa" },
          { scheme: "https", host: "onlinehome.com.np", pathPrefix: "/ne/mistri-sewa" },
        ],
        category: ["BROWSABLE", "DEFAULT"],
      },
    ],
  },
  web: {
    bundler: "metro",
    output: "single",
  },
  plugins: [
    "expo-router",
    [
      "expo-splash-screen",
      {
        image: "./assets/splash-icon.png",
        resizeMode: "contain",
        backgroundColor: "#c2410c",
      },
    ],
    [
      "expo-location",
      {
        locationWhenInUsePermission:
          "Mistri Sewa uses your location while the app is open to connect you with nearby Mistris across Nepal.",
        isAndroidBackgroundLocationEnabled: false,
      },
    ],
    "expo-secure-store",
    "expo-localization",
    "expo-notifications",
  ],
  extra: {
    apiBaseUrl:
      env("EXPO_PUBLIC_ONLINEHOME_API_URL") ||
      env("EXPO_PUBLIC_API_BASE_URL") ||
      "https://onlinehome.com.np",
    supabaseUrl:
      env("EXPO_PUBLIC_SUPABASE_URL") ||
      env("NEXT_PUBLIC_SUPABASE_URL") ||
      "https://edprxvdtxhpeoxztcmon.supabase.co",
    supabaseAnonKey:
      env("EXPO_PUBLIC_SUPABASE_ANON_KEY") ||
      env("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY") ||
      env("NEXT_PUBLIC_SUPABASE_ANON_KEY"),
    eas: {
      projectId:
        env("EXPO_PUBLIC_MISTRISEWA_EAS_PROJECT_ID") ||
        env("EXPO_PUBLIC_EAS_PROJECT_ID") ||
        "788425cd-34cf-4483-8d67-b894ce76dd2e",
    },
  },
};

export default config;
