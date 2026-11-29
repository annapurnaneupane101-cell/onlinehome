"use client";

import { useEffect } from "react";
import { withBasePath } from "@/lib/jobsewa/utils";

const SYNC_INTERVAL_MS = 5 * 60_000;
const SESSION_SYNC_KEY = "jobsewa_last_bg_sync_ts";

/**
 * Silent background auto-sync daemon that keeps Supabase synchronized with
 * `ROOMSEWA_API_BASE_URL` using the server-side `.env` configuration.
 * Deferred until browser idle (8s fallback) + throttled via sessionStorage
 * so initial page paint and navigations remain instant.
 */
export function RoomSewaAutoSyncDaemon() {
  useEffect(() => {
    const triggerSync = () => {
      try {
        const lastTs = Number(sessionStorage.getItem(SESSION_SYNC_KEY) || "0");
        if (lastTs && Date.now() - lastTs < SYNC_INTERVAL_MS) {
          return;
        }
        sessionStorage.setItem(SESSION_SYNC_KEY, String(Date.now()));
      } catch {
        // Ignore storage restrictions
      }

      fetch(withBasePath("/api/roomsewa/sync"), { method: "POST" }).catch(() => {
        // Silent background sync
      });
    };

    let idleId: number | null = null;
    const initialTimer = setTimeout(() => {
      if (typeof window.requestIdleCallback === "function") {
        idleId = window.requestIdleCallback(triggerSync, { timeout: 5000 });
      } else {
        triggerSync();
      }
    }, 8_000);

    const interval = setInterval(triggerSync, SYNC_INTERVAL_MS);
    return () => {
      clearTimeout(initialTimer);
      clearInterval(interval);
      if (idleId !== null && typeof window.cancelIdleCallback === "function") {
        window.cancelIdleCallback(idleId);
      }
    };
  }, []);

  return null;
}
