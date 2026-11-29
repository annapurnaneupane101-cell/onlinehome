"use client";

import { useEffect } from "react";

const BASE_URL = "https://app.chatwoot.com";

/**
 * Loads Chatwoot lazily after the browser is idle or on first user interaction,
 * keeping initial page paint, LCP, and TBT completely unaffected.
 */
export default function ChatwootWidget() {
  useEffect(() => {
    if (typeof window === "undefined" || window.chatwootSDK) return;

    let loaded = false;
    let idleHandle = null;
    let timeoutHandle = null;

    const loadChatwoot = () => {
      if (loaded || window.chatwootSDK) return;
      loaded = true;
      cleanupListeners();

      window.chatwootSettings = {
        position: "right",
        type: "expanded_bubble",
        launcherTitle: "हामीसँग सिधा कुरा गर्नुहोस्",
      };

      const script = document.createElement("script");
      script.src = `${BASE_URL}/packs/js/sdk.js`;
      script.defer = true;
      script.async = true;
      script.onload = () => {
        window.chatwootSDK?.run({
          websiteToken: "WqrqeuHEXrscRRXdiDJGoDa4",
          baseUrl: BASE_URL,
        });
      };

      document.head.appendChild(script);
    };

    const cleanupListeners = () => {
      window.removeEventListener("pointerdown", loadChatwoot);
      window.removeEventListener("scroll", loadChatwoot);
      window.removeEventListener("keydown", loadChatwoot);
      if (timeoutHandle) clearTimeout(timeoutHandle);
      if (idleHandle && typeof window.cancelIdleCallback === "function") {
        window.cancelIdleCallback(idleHandle);
      }
    };

    window.addEventListener("pointerdown", loadChatwoot, { passive: true, once: true });
    window.addEventListener("scroll", loadChatwoot, { passive: true, once: true });
    window.addEventListener("keydown", loadChatwoot, { passive: true, once: true });

    if (typeof window.requestIdleCallback === "function") {
      idleHandle = window.requestIdleCallback(loadChatwoot, { timeout: 4500 });
    } else {
      timeoutHandle = setTimeout(loadChatwoot, 4000);
    }

    return () => {
      cleanupListeners();
    };
  }, []);

  return null;
}
