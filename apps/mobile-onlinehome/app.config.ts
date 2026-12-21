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

const ANDROID_PACKAGE = "com.org.onlinehome";

function resolveMatchingGoogleServicesPath(): string | undefined {
  const candidates = [
    process.env.GOOGLE_SERVICES_JSON,
    path.resolve(__dirname, "google-services.json"),
  ].filter((p): p is string => Boolean(p));

  for (const candidate of candidates) {
    if (!fs.existsSync(candidate)) continue;
    try {
      const parsed = JSON.parse(fs.readFileSync(candidate, "utf8")) as {
        client?: Array<{ client_info?: { android_client_info?: { package_name?: string } } }>;
      };
      const hasMatchingClient = parsed.client?.some(
        (c) => c.client_info?.android_client_info?.package_name === ANDROID_PACKAGE,
      );
      if (hasMatchingClient) {
        return candidate === path.resolve(__dirname, "google-services.json")
          ? "./google-services.json"
          : candidate;
      }
    } catch {
      // Ignore invalid JSON and continue checking candidates
    }
  }
  return undefined;
}

const googleServicesPath = resolveMatchingGoogleServicesPath();
const easProjectId =
  env("EXPO_PUBLIC_ONLINEHOME_EAS_PROJECT_ID") ||
  env("EXPO_PUBLIC_EAS_PROJECT_ID") ||
  "e1cb8c6b-0962-44d7-8989-c057dd715d72";

const config: ExpoConfig = {
  name: "Online Home",
  slug: "onlinehome-nepal",
  owner: "ashokabrother",
  version: "2.1.0",
  orientation: "portrait",
  scheme: "onlinehome",
  icon: "./assets/icon.png",
  userInterfaceStyle: "light",
  ios: {
    supportsTablet: true,
    bundleIdentifier: "com.org.onlinehome",
    associatedDomains: ["applinks:onlinehome.com.np", "applinks:www.onlinehome.com.np"],
    infoPlist: {
      NSLocationWhenInUseUsageDescription:
        "Online Home uses your exact location to show nearby rooms, properties, and Mistri Sewa technicians.",
      NSPhotoLibraryUsageDescription:
        "Upload photos for property listings and Mistri Sewa maintenance requests.",
    },
  },
  android: {
    package: ANDROID_PACKAGE,
    // Highest existing versionCode across all tracks in Play Console is 66 (Internal testing).
    versionCode: 67,
    ...(googleServicesPath ? { googleServicesFile: googleServicesPath } : {}),
    adaptiveIcon: {
      foregroundImage: "./assets/adaptive-icon.png",
      backgroundColor: "#ffffff",
    },
    permissions: [
      "ACCESS_FINE_LOCATION",
      "ACCESS_COARSE_LOCATION",
      "POST_NOTIFICATIONS",
    ],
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
          { scheme: "https", host: "onlinehome.com.np", pathPrefix: "/view-listing" },
          { scheme: "https", host: "onlinehome.com.np", pathPrefix: "/mistri-sewa" },
          { scheme: "https", host: "onlinehome.com.np", pathPrefix: "/all-properties" },
          { scheme: "https", host: "onlinehome.com.np", pathPrefix: "/rent" },
          { scheme: "https", host: "onlinehome.com.np", pathPrefix: "/buy" },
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
        backgroundColor: "#ffffff",
      },
    ],
    [
      "expo-location",
      {
        locationWhenInUsePermission:
          "Online Home uses your exact location to show nearby rooms, properties, and Mistri Sewa technicians.",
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
    ...(easProjectId ? { eas: { projectId: easProjectId } } : {}),
  },
};

export default config;
