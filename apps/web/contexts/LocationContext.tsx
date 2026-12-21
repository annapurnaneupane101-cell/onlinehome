"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  calculateDistanceKm,
  CITY_CHANGE_THRESHOLD_KM,
  type ReverseGeocodeDto,
  type UserLocationSnapshot,
} from "@onlinehome/schemas";
import { useAuth } from "@/contexts/AuthContext";
import { useLocale } from "@/contexts/LocaleContext";
import { LocationPromptModal } from "@/components/LocationPromptModal";

const LOCATION_STORAGE_KEY = "oh_visitor_location_v1";
const LOCATION_PROMPTED_KEY = "oh_visitor_location_prompted_v1";
const CITY_MOVE_CHECKED_SESSION_KEY = "oh_city_move_checked_v1";

export interface CityMoveCandidate {
  snapshot: UserLocationSnapshot;
  distanceKm: number;
}

interface LocationContextValue {
  location: UserLocationSnapshot | null;
  detecting: boolean;
  error: string | null;
  modalOpen: boolean;
  bannerVisible: boolean;
  cityMoveCandidate: CityMoveCandidate | null;
  openModal: () => void;
  closeModal: () => void;
  dismissBanner: () => void;
  acceptCityMove: () => void;
  dismissCityMove: () => void;
  detectExactLocation: () => Promise<UserLocationSnapshot | null>;
  setManualLocation: (area: {
    areaName: string;
    fullAddress?: string;
    city?: string | null;
    latitude: number;
    longitude: number;
    locationId?: number | null;
  }) => Promise<UserLocationSnapshot>;
  clearError: () => void;
}

const LocationContext = createContext<LocationContextValue | undefined>(undefined);

export function useVisitorLocation(): LocationContextValue {
  const ctx = useContext(LocationContext);
  if (!ctx) {
    throw new Error("useVisitorLocation must be used within a LocationProvider");
  }
  return ctx;
}

function readStoredLocation(): UserLocationSnapshot | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(LOCATION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<UserLocationSnapshot>;
    if (
      typeof parsed.latitude === "number" &&
      typeof parsed.longitude === "number" &&
      typeof parsed.areaName === "string" &&
      parsed.areaName.trim().length > 0
    ) {
      return {
        latitude: parsed.latitude,
        longitude: parsed.longitude,
        areaName: parsed.areaName,
        fullAddress: parsed.fullAddress || parsed.areaName,
        city: parsed.city ?? null,
        locationId: parsed.locationId ?? null,
        source: parsed.source || "manual",
        updatedAt: parsed.updatedAt || new Date().toISOString(),
      };
    }
  } catch {}
  return null;
}

function persistLocation(snapshot: UserLocationSnapshot) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LOCATION_STORAGE_KEY, JSON.stringify(snapshot));
    window.localStorage.setItem(LOCATION_PROMPTED_KEY, "1");
  } catch {}
}

export function LocationProvider({ children }: { children: React.ReactNode }) {
  const { user, authMe } = useAuth();
  const { locale, dict } = useLocale();

  const [location, setLocation] = useState<UserLocationSnapshot | null>(null);
  const [detecting, setDetecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [bannerVisible, setBannerVisible] = useState(false);
  const [cityMoveCandidate, setCityMoveCandidate] =
    useState<CityMoveCandidate | null>(null);

  const hydratedRef = useRef(false);
  const cityMoveCheckedRef = useRef(false);
  const lastSyncedStampRef = useRef<string | null>(null);

  const syncLocationToProfile = useCallback(
    async (snapshot: UserLocationSnapshot) => {
      if (!user) return;
      const stamp = `${user.id}:${snapshot.latitude.toFixed(4)}:${snapshot.longitude.toFixed(4)}:${snapshot.fullAddress}`;
      if (lastSyncedStampRef.current === stamp) return;
      lastSyncedStampRef.current = stamp;
      try {
        await fetch("/api/v1/auth/me", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({
            latitude: snapshot.latitude,
            longitude: snapshot.longitude,
            address: snapshot.fullAddress,
            locationPermission: snapshot.source === "gps",
          }),
        });
      } catch {
        // Non-blocking background sync
      }
    },
    [user],
  );

  // Hydrate cached location on client mount and schedule non-blocking first-visit prompt
  useEffect(() => {
    if (hydratedRef.current) return;
    hydratedRef.current = true;

    const cached = readStoredLocation();
    if (cached) {
      setLocation(cached);
      return;
    }

    let prompted = false;
    try {
      prompted = window.localStorage.getItem(LOCATION_PROMPTED_KEY) === "1";
    } catch {}

    if (!prompted) {
      const timer = window.setTimeout(() => {
        setBannerVisible(true);
      }, 1800);
      return () => window.clearTimeout(timer);
    }
  }, []);

  // Bidirectional sync with signed-in user's Supabase profile
  useEffect(() => {
    if (!user || !authMe) return;

    if (location) {
      void syncLocationToProfile(location);
      return;
    }

    if (
      typeof authMe.latitude === "number" &&
      typeof authMe.longitude === "number" &&
      authMe.address
    ) {
      const fromProfile: UserLocationSnapshot = {
        latitude: authMe.latitude,
        longitude: authMe.longitude,
        areaName: authMe.address.split(",")[0]?.trim() || authMe.address,
        fullAddress: authMe.address,
        city: null,
        locationId: null,
        source: "profile",
        updatedAt: authMe.locationUpdatedAt || new Date().toISOString(),
      };
      setLocation(fromProfile);
      persistLocation(fromProfile);
      setBannerVisible(false);
    }
  }, [user, authMe, location, syncLocationToProfile]);

  // Silent foreground 15 km / city-change check for returning visitors who ALREADY granted location permission
  useEffect(() => {
    if (!location || cityMoveCheckedRef.current) return;
    if (typeof window === "undefined" || !("geolocation" in navigator)) return;
    try {
      if (window.sessionStorage.getItem(CITY_MOVE_CHECKED_SESSION_KEY) === "1") {
        cityMoveCheckedRef.current = true;
        return;
      }
    } catch {}

    cityMoveCheckedRef.current = true;
    let cancelled = false;

    const checkCityChange = async () => {
      try {
        if (!navigator.permissions?.query) return;
        const perm = await navigator.permissions.query({
          name: "geolocation" as PermissionName,
        });
        if (perm.state !== "granted" || cancelled) return;

        try {
          window.sessionStorage.setItem(CITY_MOVE_CHECKED_SESSION_KEY, "1");
        } catch {}

        const coords = await new Promise<GeolocationCoordinates>((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(
            (pos) => resolve(pos.coords),
            (err) => reject(err),
            { enableHighAccuracy: false, timeout: 8000, maximumAge: 120000 },
          );
        });
        if (cancelled) return;

        const distKm = calculateDistanceKm(
          location.latitude,
          location.longitude,
          coords.latitude,
          coords.longitude,
        );
        if (distKm < 5) return;

        let areaName = `${coords.latitude.toFixed(4)}, ${coords.longitude.toFixed(4)}`;
        let fullAddress = areaName;
        let city: string | null = null;
        let locationId: number | null = null;

        try {
          const res = await fetch(
            `/api/v1/locations/reverse?lat=${encodeURIComponent(String(coords.latitude))}&lng=${encodeURIComponent(String(coords.longitude))}&lang=${locale}`,
            { credentials: "include" },
          );
          if (res.ok) {
            const json = (await res.json()) as { ok?: boolean; data?: ReverseGeocodeDto };
            if (json.ok && json.data) {
              areaName = json.data.areaName || areaName;
              fullAddress = json.data.fullAddress || areaName;
              city = json.data.city ?? null;
              locationId = json.data.locationId ?? null;
            }
          }
        } catch {}

        if (cancelled) return;

        const prevCity = (location.city || "").trim().toLowerCase();
        const nextCity = (city || "").trim().toLowerCase();
        const cityChanged = Boolean(prevCity && nextCity && prevCity !== nextCity);

        if (distKm >= CITY_CHANGE_THRESHOLD_KM || cityChanged) {
          setCityMoveCandidate({
            distanceKm: Math.round(distKm),
            snapshot: {
              latitude: coords.latitude,
              longitude: coords.longitude,
              areaName,
              fullAddress,
              city,
              locationId,
              source: "gps",
              updatedAt: new Date().toISOString(),
            },
          });
        }
      } catch {
        // Silent foreground check — never nag on failure
      }
    };

    void checkCityChange();
    return () => {
      cancelled = true;
    };
  }, [location, locale]);

  const dismissBanner = useCallback(() => {
    setBannerVisible(false);
    try {
      window.localStorage.setItem(LOCATION_PROMPTED_KEY, "1");
    } catch {}
  }, []);

  const acceptCityMove = useCallback(() => {
    if (!cityMoveCandidate) return;
    const next = cityMoveCandidate.snapshot;
    setLocation(next);
    persistLocation(next);
    setCityMoveCandidate(null);
    void syncLocationToProfile(next);
  }, [cityMoveCandidate, syncLocationToProfile]);

  const dismissCityMove = useCallback(() => {
    setCityMoveCandidate(null);
  }, []);

  const openModal = useCallback(() => {
    setError(null);
    setBannerVisible(false);
    setModalOpen(true);
  }, []);

  const closeModal = useCallback(() => {
    setModalOpen(false);
    try {
      window.localStorage.setItem(LOCATION_PROMPTED_KEY, "1");
    } catch {}
  }, []);

  const setManualLocation = useCallback(
    async (area: {
      areaName: string;
      fullAddress?: string;
      city?: string | null;
      latitude: number;
      longitude: number;
      locationId?: number | null;
    }) => {
      const snapshot: UserLocationSnapshot = {
        latitude: area.latitude,
        longitude: area.longitude,
        areaName: area.areaName.trim(),
        fullAddress: (area.fullAddress || area.areaName).trim(),
        city: area.city ?? null,
        locationId: area.locationId ?? null,
        source: "manual",
        updatedAt: new Date().toISOString(),
      };
      setLocation(snapshot);
      persistLocation(snapshot);
      setError(null);
      setBannerVisible(false);
      setModalOpen(false);
      void syncLocationToProfile(snapshot);
      return snapshot;
    },
    [syncLocationToProfile],
  );

  const detectExactLocation = useCallback(async (): Promise<UserLocationSnapshot | null> => {
    if (typeof window === "undefined" || !("geolocation" in navigator)) {
      setError(dict.location.unavailable);
      return null;
    }

    setDetecting(true);
    setError(null);

    try {
      const coords = await new Promise<GeolocationCoordinates>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(
          (pos) => resolve(pos.coords),
          (err) => reject(err),
          {
            enableHighAccuracy: true,
            timeout: 10000,
            maximumAge: 60000,
          },
        );
      });

      const lat = coords.latitude;
      const lng = coords.longitude;

      let areaName = `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
      let fullAddress = areaName;
      let city: string | null = null;
      let locationId: number | null = null;

      try {
        const res = await fetch(
          `/api/v1/locations/reverse?lat=${encodeURIComponent(String(lat))}&lng=${encodeURIComponent(String(lng))}&lang=${locale}`,
          { credentials: "include" },
        );
        if (res.ok) {
          const json = (await res.json()) as { ok?: boolean; data?: ReverseGeocodeDto };
          if (json.ok && json.data) {
            areaName = json.data.areaName || areaName;
            fullAddress = json.data.fullAddress || areaName;
            city = json.data.city ?? null;
            locationId = json.data.locationId ?? null;
          }
        }
      } catch {
        // Keep coordinate fallback cleanly
      }

      const snapshot: UserLocationSnapshot = {
        latitude: lat,
        longitude: lng,
        areaName,
        fullAddress,
        city,
        locationId,
        source: "gps",
        updatedAt: new Date().toISOString(),
      };

      setLocation(snapshot);
      persistLocation(snapshot);
      setBannerVisible(false);
      setModalOpen(false);
      void syncLocationToProfile(snapshot);
      return snapshot;
    } catch (err: unknown) {
      const geoCode =
        err && typeof err === "object" && "code" in err
          ? Number((err as { code?: number }).code)
          : 0;
      if (geoCode === 1) {
        setError(dict.location.permissionDenied);
      } else {
        setError(dict.location.unavailable);
      }
      setModalOpen(true);
      return null;
    } finally {
      setDetecting(false);
    }
  }, [dict.location.permissionDenied, dict.location.unavailable, locale, syncLocationToProfile]);

  const clearError = useCallback(() => setError(null), []);

  const value = useMemo<LocationContextValue>(
    () => ({
      location,
      detecting,
      error,
      modalOpen,
      bannerVisible,
      cityMoveCandidate,
      openModal,
      closeModal,
      dismissBanner,
      acceptCityMove,
      dismissCityMove,
      detectExactLocation,
      setManualLocation,
      clearError,
    }),
    [
      location,
      detecting,
      error,
      modalOpen,
      bannerVisible,
      cityMoveCandidate,
      openModal,
      closeModal,
      dismissBanner,
      acceptCityMove,
      dismissCityMove,
      detectExactLocation,
      setManualLocation,
      clearError,
    ],
  );

  return (
    <LocationContext.Provider value={value}>
      {children}
      <LocationPromptModal />
    </LocationContext.Provider>
  );
}
