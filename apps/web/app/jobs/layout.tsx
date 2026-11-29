import type { Metadata } from "next";
import localFont from "next/font/local";
import Navbar from "@/components/jobsewa/navbar";
import { FloatingWhatsAppButton } from "@/components/jobsewa/floating-whatsapp-button";
import Footer from "@/components/jobsewa/footer";
import { RoomSewaAutoSyncDaemon } from "@/components/jobsewa/roomsewa-auto-sync-daemon";
import { JobSewaPlayStoreFloatingBanner } from "@/components/jobsewa/android-app-download-banner";
import { JobSewaDomainProvider } from "@/components/jobsewa/portal-link";
import { JobSewaEmbedShell } from "@/components/jobsewa/JobSewaEmbedShell";
import { isJobSewaDomainRequest } from "@/lib/jobsewa/routes-server";

const montserrat = localFont({
  src: "./fonts/Montserrat-Latin.woff2",
  variable: "--font-montserrat",
  display: "swap",
  weight: "100 900",
  fallback: ["system-ui", "Arial", "sans-serif"],
});

const urbanist = localFont({
  src: "./fonts/Urbanist-Latin.woff2",
  variable: "--font-urbanist",
  display: "swap",
  weight: "100 900",
  fallback: ["system-ui", "Arial", "sans-serif"],
});

export async function generateMetadata(): Promise<Metadata> {
  const isStandalone = await isJobSewaDomainRequest();
  const baseUrl = isStandalone
    ? "https://jobsewa.org"
    : "https://onlinehome.com.np";
  const pageUrl = isStandalone ? "https://jobsewa.org" : "https://onlinehome.com.np/jobs";
  const shareTitle = "jobsewa.org-Nepal's Most Supportive Job Agency";
  const shareDescription =
    "Discover verified Full Time & Part Time jobs across Kathmandu, Lalitpur, Pokhara, and all over Nepal, or post job vacancies free on jobsewa.org.";
  const ogImageUrl = `${baseUrl}/jobsewa-og.jpg`;

  return {
    title: shareTitle,
    description: shareDescription,
    metadataBase: new URL(baseUrl),
    alternates: {
      canonical: pageUrl,
    },
    manifest: "/manifest.webmanifest",
    icons: isStandalone
      ? {
          icon: [{ url: "/icons/icon-192x192.png", sizes: "192x192", type: "image/png" }],
          apple: [{ url: "/icons/icon-512x512.png", sizes: "512x512", type: "image/png" }],
        }
      : undefined,
    openGraph: {
      title: shareTitle,
      description: shareDescription,
      url: pageUrl,
      siteName: "jobsewa.org",
      locale: "en_US",
      images: [
        {
          url: ogImageUrl,
          secureUrl: ogImageUrl,
          width: 1200,
          height: 630,
          type: "image/jpeg",
          alt: shareTitle,
        },
      ],
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: shareTitle,
      description: shareDescription,
      images: [
        {
          url: ogImageUrl,
          alt: shareTitle,
        },
      ],
    },
    other: {
      "viber:image": ogImageUrl,
      "viber:title": shareTitle,
      "viber:description": shareDescription,
    },
  };
}

export default async function JobsPortalLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const isStandalone = await isJobSewaDomainRequest();

  return (
    <JobSewaDomainProvider isStandaloneDomain={isStandalone}>
      <div
        className={`jobsewa-portal ${montserrat.variable} ${urbanist.variable} font-body antialiased min-h-screen bg-white text-slate-900`}
      >
        <RoomSewaAutoSyncDaemon />
        <JobSewaEmbedShell
          navbar={<Navbar />}
          footer={<Footer />}
          extras={
            <>
              <FloatingWhatsAppButton />
              <JobSewaPlayStoreFloatingBanner />
            </>
          }
        >
          {children}
        </JobSewaEmbedShell>
      </div>
    </JobSewaDomainProvider>
  );
}
