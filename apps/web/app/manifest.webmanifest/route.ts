import { NextRequest, NextResponse } from "next/server";
import { isJobSewaHost } from "@/lib/jobsewa/routes";

export const dynamic = "force-dynamic";

export function GET(request: NextRequest) {
  const host =
    request.headers.get("x-forwarded-host") ||
    request.headers.get("host") ||
    "";
  const isJobSewa = isJobSewaHost(host);

  const manifest = isJobSewa
    ? {
        name: "Job Sewa",
        short_name: "Job Sewa",
        description:
          "Nepal's Career & Recruitment Portal — Find verified Full Time & Part Time jobs across Nepal.",
        lang: "en",
        dir: "auto",
        display: "standalone",
        orientation: "portrait",
        theme_color: "#0d3056",
        background_color: "#0d3056",
        start_url: "/",
        scope: "/",
        id: "/",
        prefer_related_applications: false,
        related_applications: [
          {
            platform: "play",
            url: "https://play.google.com/store/apps/details?id=org.jobsewa.app",
            id: "org.jobsewa.app",
          },
        ],
        icons: [
          {
            src: "/icons/icon-192x192.png",
            sizes: "192x192",
            type: "image/png",
            purpose: "any",
          },
          {
            src: "/icons/icon-512x512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "any",
          },
          {
            src: "/icons/icon-maskable-512x512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable",
          },
        ],
      }
    : {
        name: "OnlineHome — Properties, Maintenance & Jobs",
        short_name: "OnlineHome",
        description:
          "Nepal's trusted platform for rooms, real estate, home maintenance, and verified jobs.",
        lang: "en",
        dir: "auto",
        display: "standalone",
        orientation: "portrait",
        theme_color: "#065f46",
        background_color: "#ffffff",
        start_url: "/",
        scope: "/",
        id: "/",
        icons: [
          {
            src: "/icons/onlinehome-icon-192x192.png",
            sizes: "192x192",
            type: "image/png",
            purpose: "any",
          },
          {
            src: "/icons/icon512_rounded.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "any",
          },
          {
            src: "/icons/icon512_maskable.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable",
          },
        ],
      };

  return NextResponse.json(manifest, {
    headers: {
      "Content-Type": "application/manifest+json; charset=utf-8",
      "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400",
      Vary: "Host, X-Forwarded-Host",
    },
  });
}
