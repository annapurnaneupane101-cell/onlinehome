import type { MetadataRoute } from "next";
import { headers } from "next/headers";
import { getExternalJobSewaOrigin, isJobSewaHost } from "@/lib/jobsewa/routes";

function entry(
  base: string,
  path: string,
  now: Date,
  changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"],
  priority: number,
): MetadataRoute.Sitemap[number] {
  const url = path === "/" ? base : `${base}${path}`;
  return { url, lastModified: now, changeFrequency, priority };
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const h = await headers();
  const host = h.get("x-forwarded-host") || h.get("host") || "";
  const isJobSewa = isJobSewaHost(host);
  const now = new Date();

  if (isJobSewa) {
    const base = "https://jobsewa.org";
    return [
      entry(base, "/", now, "hourly", 1.0),
      entry(base, "/browse", now, "hourly", 0.95),
      entry(base, "/hire", now, "weekly", 0.85),
      entry(base, "/about", now, "monthly", 0.6),
      entry(base, "/faq", now, "monthly", 0.6),
      entry(base, "/privacy-policy", now, "monthly", 0.5),
      entry(base, "/data-deletion-policy", now, "monthly", 0.5),
    ];
  }

  const base = "https://onlinehome.com.np";
  const routes: MetadataRoute.Sitemap = [
    entry(base, "/", now, "hourly", 1.0),
    entry(base, "/rent", now, "daily", 0.9),
    entry(base, "/sell", now, "daily", 0.9),
    entry(base, "/all-properties", now, "hourly", 0.9),
    entry(base, "/mistri-sewa", now, "daily", 0.9),
    entry(base, "/request-property", now, "weekly", 0.8),
    entry(base, "/add-new-listing", now, "weekly", 0.8),
    entry(base, "/kistacalculator", now, "monthly", 0.7),
    entry(base, "/about", now, "monthly", 0.6),
    entry(base, "/our-services", now, "monthly", 0.6),
    entry(base, "/faq", now, "monthly", 0.6),
    entry(base, "/privacy-policy", now, "monthly", 0.5),
    entry(base, "/data-deletion-policy", now, "monthly", 0.5),
  ];

  // Include /jobs in OnlineHome sitemap only while JobSewa is hosted under /jobs
  if (!getExternalJobSewaOrigin()) {
    routes.push(
      entry(base, "/jobs", now, "hourly", 0.9),
      entry(base, "/jobs/browse", now, "hourly", 0.85),
      entry(base, "/jobs/hire", now, "weekly", 0.75),
    );
  }

  return routes;
}
