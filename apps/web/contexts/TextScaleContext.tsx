"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";

export type WebTextScale = "compact" | "normal" | "large";

const STORAGE_KEY = "onlinehome_web_text_scale_v1";

interface TextScaleContextValue {
  scale: WebTextScale;
  setScale: (next: WebTextScale) => void;
  isEmbeddedApp: boolean;
}

const TextScaleContext = createContext<TextScaleContextValue>({
  scale: "normal",
  setScale: () => {},
  isEmbeddedApp: false,
});

export function TextScaleProvider({ children }: { children: React.ReactNode }) {
  const [scale, setScaleState] = useState<WebTextScale>("normal");
  const [isEmbeddedApp, setIsEmbeddedApp] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const paramScale = params.get("scale");
    const appParam = params.get("app");

    const isNativeWebView = Boolean(
      (window as unknown as { ReactNativeWebView?: unknown }).ReactNativeWebView,
    );

    if (appParam === "mobile") {
      try {
        window.sessionStorage.setItem("oh_app_embed", "mobile");
      } catch {
        // ignore storage errors
      }
      document.documentElement.dataset.appEmbed = "mobile";
      setIsEmbeddedApp(true);
    } else if (isNativeWebView) {
      try {
        if (window.sessionStorage.getItem("oh_app_embed") === "mobile") {
          document.documentElement.dataset.appEmbed = "mobile";
          setIsEmbeddedApp(true);
        }
      } catch {
        // ignore
      }
    } else {
      // Clear stale embed flag in normal desktop/mobile browsers so shell & sticky bars are never hidden
      delete document.documentElement.dataset.appEmbed;
      try {
        window.sessionStorage.removeItem("oh_app_embed");
      } catch {
        // ignore
      }
    }

    let resolved: WebTextScale = "normal";
    if (paramScale === "compact" || paramScale === "normal" || paramScale === "large") {
      resolved = paramScale;
    } else {
      try {
        const stored = window.localStorage.getItem(STORAGE_KEY);
        if (stored === "compact" || stored === "normal" || stored === "large") {
          resolved = stored;
        }
      } catch {
        // ignore
      }
    }
    setScaleState(resolved);
    document.documentElement.dataset.textScale = resolved;

    // Capture PWA beforeinstallprompt globally without an inline <script> tag
    const win = window as unknown as Record<string, unknown>;
    if (win.__ohDeferredInstallPrompt === undefined) {
      win.__ohDeferredInstallPrompt = null;
    }
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      win.__ohDeferredInstallPrompt = e;
      window.dispatchEvent(new CustomEvent("onlinehome:beforeinstallprompt-ready"));
    };
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    return () => window.removeEventListener("beforeinstallprompt", onBeforeInstall);
  }, []);

  const setScale = useCallback((next: WebTextScale) => {
    setScaleState(next);
    if (typeof document !== "undefined") {
      document.documentElement.dataset.textScale = next;
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // ignore
    }
  }, []);

  return (
    <TextScaleContext.Provider value={{ scale, setScale, isEmbeddedApp }}>
      {children}
    </TextScaleContext.Provider>
  );
}

export function useTextScale() {
  return useContext(TextScaleContext);
}
