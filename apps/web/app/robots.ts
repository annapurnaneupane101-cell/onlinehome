import type { MetadataRoute } from "next";
import { headers } from "next/headers";
import { isJobSewaHost } from "@/lib/jobsewa/routes";

export default async function robots(): Promise<MetadataRoute.Robots> {
  const h = await headers();
  const host = h.get("x-forwarded-host") || h.get("host") || "";
  const isJobSewa = isJobSewaHost(host);

  if (isJobSewa) {
    return {
      rules: {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/admin-dashboard",
          "/agent-dashboard",
          "/support-inbox",
          "/roomsewa-sync",
          "/api/",
        ],
      },
      sitemap: "https://jobsewa.org/sitemap.xml",
    };
  }

  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin/", "/agent/", "/api/", "/edit-listing/"],
    },
    sitemap: "https://onlinehome.com.np/sitemap.xml",
  };
}
