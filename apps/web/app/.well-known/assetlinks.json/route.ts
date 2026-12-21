import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const JOBSEWA_FINGERPRINTS = [
  // Google Play App Signing key for org.jobsewa.app
  "91:AA:63:C3:12:4D:B1:BD:DF:BC:14:76:FE:CB:F8:50:28:13:D2:78:04:4E:E9:0F:4C:98:93:9F:23:DE:21:62",
  // EAS Upload / Direct-install APK key for org.jobsewa.app
  "9B:84:8E:1D:8E:75:D5:72:C7:78:29:F9:AE:3B:9C:14:7B:BA:42:73:D3:29:25:6A:49:56:CB:AE:00:07:9C:74",
];

const ONLINEHOME_FINGERPRINTS = [
  // Google Play App Signing key for com.org.onlinehome (verified from Play Console App Integrity)
  "B4:CA:83:C7:6B:3A:DE:E1:17:A2:A5:56:04:99:10:10:26:10:47:E8:D3:F1:2A:C9:09:83:B0:4F:6E:DD:03:50",
];

const MISTRISEWA_FINGERPRINTS = [
  // Google Play App Signing key for np.com.mistrisewa.app (verified from Play Console App Integrity)
  "26:ED:97:02:1B:E9:A9:1E:E7:C9:84:28:4C:C9:76:AF:2B:54:3B:FE:5E:CA:70:E8:64:AC:12:45:DB:A8:BD:AE",
  // EAS Upload / Direct-install key for np.com.mistrisewa.app
  "51:A6:4E:16:5F:8B:E9:2C:0F:5A:23:EB:CD:01:0A:63:18:83:8D:6F:0E:69:EE:25:88:63:00:FC:82:36:C3:43",
];

/**
 * Serves Android App Links & getInstalledRelatedApps() verification JSON for both
 * Online Home (`com.org.onlinehome`) and JobSewa (`org.jobsewa.app`).
 */
export async function GET() {
  const extraJobSewa = (process.env.PLAY_APP_SIGNING_SHA256 || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const extraOnlineHome = (process.env.ONLINEHOME_PLAY_APP_SIGNING_SHA256 || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const extraMistriSewa = (process.env.MISTRISEWA_PLAY_APP_SIGNING_SHA256 || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  return NextResponse.json(
    [
      {
        relation: ["delegate_permission/common.handle_all_urls"],
        target: {
          namespace: "android_app",
          package_name: "com.org.onlinehome",
          sha256_cert_fingerprints: Array.from(
            new Set([...ONLINEHOME_FINGERPRINTS, ...extraOnlineHome]),
          ),
        },
      },
      {
        relation: ["delegate_permission/common.handle_all_urls"],
        target: {
          namespace: "android_app",
          package_name: "org.jobsewa.app",
          sha256_cert_fingerprints: Array.from(
            new Set([...JOBSEWA_FINGERPRINTS, ...extraJobSewa]),
          ),
        },
      },
      {
        relation: ["delegate_permission/common.handle_all_urls"],
        target: {
          namespace: "android_app",
          package_name: "np.com.mistrisewa.app",
          sha256_cert_fingerprints: Array.from(
            new Set([...MISTRISEWA_FINGERPRINTS, ...extraMistriSewa]),
          ),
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
