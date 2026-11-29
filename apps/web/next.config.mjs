import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import withBundleAnalyzer from "@next/bundle-analyzer";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const monorepoRoot = path.resolve(__dirname, "../..");

// Load single consolidated monorepo root `.env` automatically (no symlink needed;
// cloud hosts like Vercel inject env vars directly into process.env).
const rootEnvPath = path.join(monorepoRoot, ".env");
if (!process.env.VERCEL && fs.existsSync(rootEnvPath)) {
  if (typeof process.loadEnvFile === "function") {
    process.loadEnvFile(rootEnvPath);
  } else {
    const raw = fs.readFileSync(rootEnvPath, "utf8");
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eq = trimmed.indexOf("=");
      if (eq === -1) continue;
      const key = trimmed.slice(0, eq).trim();
      let val = trimmed.slice(eq + 1).trim();
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1);
      }
      if (key && process.env[key] === undefined) {
        process.env[key] = val;
      }
    }
  }
}

const jobsewaPublicUrl = process.env.NEXT_PUBLIC_JOBSEWA_URL || "/jobs";

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  compress: true,
  transpilePackages: [
    "@onlinehome/db",
    "@onlinehome/schemas",
    "@onlinehome/i18n",
    "@onlinehome/core",
    "@onlinehome/api-client",
  ],
  serverExternalPackages: ["@prisma/client", ".prisma/client"],
  turbopack: {
    root: monorepoRoot,
  },
  outputFileTracingRoot: monorepoRoot,
  outputFileTracingIncludes: {
    "/api/**": ["../../node_modules/.prisma/client/**/*"],
  },
  experimental: {
    optimizePackageImports: [
      "@heroicons/react",
      "lucide-react",
      "date-fns",
      "@tiptap/react",
      "@tiptap/starter-kit",
      "lodash.debounce",
    ],
  },
  async redirects() {
    return [
      { source: "/jobsewa", destination: jobsewaPublicUrl, permanent: false },
      { source: "/jobsewa/:path*", destination: "/jobs/:path*", permanent: false },
      { source: "/jobs-internships", destination: jobsewaPublicUrl, permanent: false },
    ];
  },
  images: {
    unoptimized: true,
    remotePatterns: [
      { protocol: "https", hostname: "**.supabase.co" },
      { protocol: "https", hostname: "**.roomsewa.com.np" },
      { protocol: "https", hostname: "onlinehome.com.np" },
      { protocol: "https", hostname: "www.onlinehome.com.np" },
      { protocol: "https", hostname: "jobsewa.org" },
      { protocol: "https", hostname: "www.jobsewa.org" },
      { protocol: "https", hostname: "images.pexels.com" },
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "i.ytimg.com" },
      { protocol: "https", hostname: "img.youtube.com" },
      { protocol: "https", hostname: "lh3.googleusercontent.com" },
    ],
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 86400,
  },
};

const withBundleAnalyzerConfig = withBundleAnalyzer({
  enabled: process.env.ANALYZE === "true",
});

export default withBundleAnalyzerConfig(nextConfig);
