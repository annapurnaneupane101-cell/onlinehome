"use client";

import React from "react";
import { useTextScale } from "@/contexts/TextScaleContext";

/**
 * Hides JobSewa web chrome (Navbar, Footer, Floating WhatsApp, PWA prompt)
 * cleanly when opened inside the Expo Smart Hybrid WebView (`?app=mobile`).
 */
export function JobSewaEmbedShell({
  navbar,
  footer,
  extras,
  children,
}: {
  navbar: React.ReactNode;
  footer: React.ReactNode;
  extras?: React.ReactNode;
  children: React.ReactNode;
}) {
  const { isEmbeddedApp } = useTextScale();

  return (
    <>
      {!isEmbeddedApp && <div className="oh-embed-hide">{navbar}</div>}
      {children}
      {!isEmbeddedApp && (
        <div className="oh-embed-hide">
          {footer}
          {extras}
        </div>
      )}
    </>
  );
}
