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

const config: ExpoConfig = {
  name: "OnlineHome Nepal",
  slug: "onlinehome-nepal",
  version: "1.0.0",
  orientation: "portrait",
  scheme: "onlinehome",
  icon: "./assets/icon.png",
  userInterfaceStyle: "light",
  ios: {
    supportsTablet: true,
    bundleIdentifier: "np.com.onlinehome.app",
    infoPlist: {
      NSLocationWhenInUseUsageDescription:
        "OnlineHome uses your location to show nearby rooms, flats, and home maintenance services.",
      NSPhotoLibraryUsageDescription:
        "Upload photos for property listings and home maintenance issues.",
    },
  },
  android: {
    package: "np.com.onlinehome.app",
    adaptiveIcon: {
      foregroundImage: "./assets/icon.png",
      backgroundColor: "#047857",
    },
    permissions: [
      "ACCESS_FINE_LOCATION",
      "ACCESS_COARSE_LOCATION",
      "POST_NOTIFICATIONS",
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
        image: "./assets/icon.png",
        resizeMode: "contain",
        backgroundColor: "#047857",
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
  },
};

export default config;
