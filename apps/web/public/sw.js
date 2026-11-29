// Lightweight, Turbopack-native Service Worker for OnlineHome + JobSewa
// Supports PWA installability, offline fallback, static asset caching, and Web Push notifications.

const CACHE_VERSION = "oh-js-v4";
const OFFLINE_URL = "/offline";
const PRECACHE_URLS = [
  OFFLINE_URL,
  "/logo.png",
  "/jobsewa-logo@3x.png",
  "/icons/onlinehome-icon-192x192.png",
  "/icons/icon512_maskable.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_VERSION)
      .then((cache) => cache.addAll(PRECACHE_URLS).catch(() => undefined))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_VERSION)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/") || url.pathname.startsWith("/_next/webpack-hmr")) {
    return;
  }

  // Never cache unhashed dev chunks on localhost (prevents React hydration mismatches in next dev)
  const isLocalDev =
    url.hostname === "localhost" ||
    url.hostname === "127.0.0.1" ||
    url.hostname.endsWith(".localhost");
  if (isLocalDev && url.pathname.startsWith("/_next/")) {
    return;
  }

  // Navigation requests: network-first with /offline fallback
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(async () => {
        const cachedOffline = await caches.match(OFFLINE_URL);
        return (
          cachedOffline ||
          new Response("You are offline. Please check your internet connection.", {
            status: 503,
            headers: { "Content-Type": "text/plain; charset=utf-8" },
          })
        );
      }),
    );
    return;
  }

  // Immutable hashed Next.js static bundles & local icons/fonts: cache-first
  if (
    url.pathname.startsWith("/_next/static/") ||
    /\.(woff2?|png|jpe?g|webp|avif|svg|ico)$/i.test(url.pathname)
  ) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request)
          .then((response) => {
            if (response && response.status === 200 && response.type === "basic") {
              const copy = response.clone();
              caches
                .open(CACHE_VERSION)
                .then((cache) => cache.put(request, copy))
                .catch(() => undefined);
            }
            return response;
          })
          .catch(() => cached || Response.error());
      }),
    );
  }
});

// Web Push notifications (OnlineHome + JobSewa Alerts)
self.addEventListener("push", (event) => {
  if (!event.data) return;

  const host = self.location.hostname.toLowerCase();
  const isJobSewaDomain =
    host === "jobsewa.org" ||
    host === "www.jobsewa.org" ||
    host.endsWith(".jobsewa.org") ||
    host === "jobsewa.localhost";

  let data = {
    title: isJobSewaDomain ? "Job Sewa Alert" : "OnlineHome Alert",
    body: "You have a new update.",
    url: "/",
    tag: isJobSewaDomain ? "jobsewa-alert" : "onlinehome-alert",
  };

  try {
    const parsed = event.data.json();
    data = { ...data, ...parsed };
  } catch {
    data.body = event.data.text() || data.body;
  }

  const defaultIcon = isJobSewaDomain
    ? "/icons/icon-192x192.png"
    : "/icons/onlinehome-icon-192x192.png";

  event.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.body,
      icon: defaultIcon,
      badge: defaultIcon,
      tag: data.tag,
      renotify: true,
      data: { url: data.url || "/" },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const rawUrl = (event.notification.data && event.notification.data.url) || "/";

  // Normalize /jobs/* to /* if notification clicked on jobsewa.org
  const host = self.location.hostname.toLowerCase();
  const isJobSewaDomain =
    host === "jobsewa.org" ||
    host === "www.jobsewa.org" ||
    host.endsWith(".jobsewa.org") ||
    host === "jobsewa.localhost";

  let targetUrl = rawUrl;
  if (isJobSewaDomain && typeof rawUrl === "string") {
    if (rawUrl === "/jobs" || rawUrl === "/jobs/") targetUrl = "/";
    else if (rawUrl.startsWith("/jobs/")) targetUrl = rawUrl.slice(5);
  }

  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((clientsList) => {
        for (const client of clientsList) {
          if ("focus" in client) {
            client.navigate(targetUrl).catch(() => undefined);
            return client.focus();
          }
        }
        return self.clients.openWindow(targetUrl);
      }),
  );
});
