import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const DEFAULT_FINGERPRINTS = [
  // Google Play App Signing key for org.jobsewa.app
  "91:AA:63:C3:12:4D:B1:BD:DF:BC:14:76:FE:CB:F8:50:28:13:D2:78:04:4E:E9:0F:4C:98:93:9F:23:DE:21:62",
  // EAS Upload / Direct-install APK key for org.jobsewa.app
  "9B:84:8E:1D:8E:75:D5:72:C7:78:29:F9:AE:3B:9C:14:7B:BA:42:73:D3:29:25:6A:49:56:CB:AE:00:07:9C:74",
];

/**
 * Serves Android App Links & getInstalledRelatedApps() verification JSON for JobSewa (`org.jobsewa.app`).
 */
export async function GET() {
  const extraFingerprints = (process.env.PLAY_APP_SIGNING_SHA256 || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const fingerprints = Array.from(
    new Set([...DEFAULT_FINGERPRINTS, ...extraFingerprints]),
  );

  return NextResponse.json(
    [
      {
        relation: ["delegate_permission/common.handle_all_urls"],
        target: {
          namespace: "android_app",
          package_name: "org.jobsewa.app",
          sha256_cert_fingerprints: fingerprints,
        },
      },
    ],
    {
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "public, max-age=3600",
      },
    },
  );
}
