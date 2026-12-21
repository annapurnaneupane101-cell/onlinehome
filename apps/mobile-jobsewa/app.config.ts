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

const ANDROID_PACKAGE = "org.jobsewa.app";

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

const config: ExpoConfig = {
  name: "Job Sewa",
  slug: "jobsewa",
  owner: "ashokabrother",
  version: "1.0.5",
  orientation: "portrait",
  scheme: "jobsewa",
  icon: "./assets/icon.png",
  userInterfaceStyle: "light",
  ios: {
    supportsTablet: true,
    bundleIdentifier: "org.jobsewa.app",
    associatedDomains: ["applinks:www.jobsewa.org", "applinks:jobsewa.org"],
    infoPlist: {
      NSLocationWhenInUseUsageDescription:
        "Job Sewa uses your approximate city location to highlight nearby jobs across Nepal.",
      NSPhotoLibraryUsageDescription:
        "Upload your CV or resume inside Job Sewa.",
    },
  },
  android: {
    package: ANDROID_PACKAGE,
    // versionCode is managed & auto-incremented remotely by EAS (eas.json -> appVersionSource: "remote")
    ...(googleServicesPath ? { googleServicesFile: googleServicesPath } : {}),
    adaptiveIcon: {
      foregroundImage: "./assets/adaptive-icon.png",
      backgroundColor: "#0d3056",
    },
    permissions: [
      "ACCESS_COARSE_LOCATION",
      "POST_NOTIFICATIONS",
    ],
    blockedPermissions: [
      "android.permission.ACCESS_FINE_LOCATION",
      "android.permission.ACCESS_BACKGROUND_LOCATION",
    ],
    intentFilters: [
      {
        action: "VIEW",
        autoVerify: true,
        data: [
          { scheme: "https", host: "www.jobsewa.org", pathPrefix: "/jobs" },
          { scheme: "https", host: "www.jobsewa.org", pathPrefix: "/en/jobs" },
          { scheme: "https", host: "www.jobsewa.org", pathPrefix: "/ne/jobs" },
          { scheme: "https", host: "jobsewa.org", pathPrefix: "/jobs" },
          { scheme: "https", host: "jobsewa.org", pathPrefix: "/en/jobs" },
          { scheme: "https", host: "jobsewa.org", pathPrefix: "/ne/jobs" },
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
        backgroundColor: "#0d3056",
      },
    ],
    [
      "expo-location",
      {
        locationWhenInUsePermission:
          "Job Sewa uses your approximate city location to highlight nearby jobs across Nepal.",
        isAndroidBackgroundLocationEnabled: false,
      },
    ],
    "expo-secure-store",
    "expo-localization",
    "expo-notifications",
  ],
  extra: {
    apiBaseUrl:
      env("EXPO_PUBLIC_JOBSEWA_API_URL") ||
      env("EXPO_PUBLIC_API_BASE_URL") ||
      "https://www.jobsewa.org",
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
        env("EXPO_PUBLIC_JOBSEWA_EAS_PROJECT_ID") ||
        env("EXPO_PUBLIC_EAS_PROJECT_ID") ||
        "705e1045-9b8a-4836-8dd5-d65e99b02472",
    },
  },
};

export default config;
