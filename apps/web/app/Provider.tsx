"use client";

import React, { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { isJobSewaHost, isJobSewaPortalMode } from "@/lib/jobsewa/routes";
import { extractLocaleFromPath } from "@/lib/locale";
import { useTextScale } from "@/contexts/TextScaleContext";

// Dynamically load OnlineHome shell components so /jobs/*, /admin/*, /agent/*, and jobsewa.org
// never download OnlineHome Header, Footer, or FloatingWhatsAppWidget chunks.
const Header = dynamic(() => import("./_components/Header"), { ssr: true });
const Footer = dynamic(() => import("./_components/Footer"), { ssr: true });
const FloatingWhatsAppWidget = dynamic(
  () => import("./_components/FloatingWhatsAppWidget"),
  { ssr: true },
);
const OnlineHomePwaInstallPrompt = dynamic(
  () => import("./_components/OnlineHomePwaInstallPrompt"),
  { ssr: false },
);

function Provider({
  children,
  initialIsJobSewaDomain = false,
}: {
  children: React.ReactNode;
  initialIsJobSewaDomain?: boolean;
}) {
  const pathname = usePathname() || "/";
  const { isEmbeddedApp } = useTextScale();
  const [isJobSewaDomain, setIsJobSewaDomain] = useState(
    () => initialIsJobSewaDomain || isJobSewaPortalMode(),
  );

  useEffect(() => {
    if (typeof window !== "undefined") {
      setIsJobSewaDomain(
        initialIsJobSewaDomain || isJobSewaHost(window.location.hostname),
      );
    }
  }, [initialIsJobSewaDomain]);

  const { strippedPath } = extractLocaleFromPath(pathname);
  const isAdmin = strippedPath === "/admin" || strippedPath.startsWith("/admin/");
  const isAgent = strippedPath === "/agent" || strippedPath.startsWith("/agent/");
  const isJobsPortal = strippedPath === "/jobs" || strippedPath.startsWith("/jobs/");
  const hidePropertyShell =
    isEmbeddedApp || isAdmin || isAgent || isJobsPortal || isJobSewaDomain;

  return (
    <>
      {!hidePropertyShell && <Header />}
      {children}
      {!hidePropertyShell && (
        <>
          <div className="onlinehome-shell oh-embed-hide">
            <Footer />
          </div>
          <FloatingWhatsAppWidget />
          <OnlineHomePwaInstallPrompt />
        </>
      )}
    </>
  );
}

export default Provider;
