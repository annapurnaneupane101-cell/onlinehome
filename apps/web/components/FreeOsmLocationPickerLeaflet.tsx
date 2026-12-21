"use client";

import React, { useEffect, useRef } from "react";
import L, {
  type LeafletMouseEvent,
  type Map as LeafletMap,
  type Marker as LeafletMarker,
} from "leaflet";
import "leaflet/dist/leaflet.css";

interface FreeOsmLocationPickerLeafletProps {
  lat: number | null;
  lng: number | null;
  onSelect: (coords: { lat: number; lng: number }) => void;
  heightClass?: string;
}

const DEFAULT_CENTER: [number, number] = [27.6933, 85.2816]; // Kalanki, Kathmandu

const createPickerPinIcon = () =>
  L.divIcon({
    className: "osm-picker-pin",
    html: `
      <div style="display:flex;align-items:center;justify-content:center;width:44px;height:44px;">
        <svg xmlns="http://www.w3.org/2000/svg" width="42" height="42" viewBox="0 0 24 24" fill="#dc2626" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="filter:drop-shadow(0 4px 10px rgba(220,38,38,0.45));">
          <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/>
          <circle cx="12" cy="10" r="3" fill="#ffffff"/>
        </svg>
      </div>
    `,
    iconSize: [44, 44],
    iconAnchor: [22, 42],
  });

export default function FreeOsmLocationPickerLeaflet({
  lat,
  lng,
  onSelect,
  heightClass = "h-[260px] sm:h-[300px]",
}: FreeOsmLocationPickerLeafletProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const markerRef = useRef<LeafletMarker | null>(null);
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    if (mapRef.current) {
      mapRef.current.remove();
      mapRef.current = null;
      markerRef.current = null;
    }

    const anyContainer = container as HTMLDivElement & { _leaflet_id?: number | null };
    if (anyContainer._leaflet_id) {
      anyContainer._leaflet_id = null;
    }

    const startLat = typeof lat === "number" && Number.isFinite(lat) ? lat : DEFAULT_CENTER[0];
    const startLng = typeof lng === "number" && Number.isFinite(lng) ? lng : DEFAULT_CENTER[1];
    const hasInitialPin =
      typeof lat === "number" &&
      Number.isFinite(lat) &&
      typeof lng === "number" &&
      Number.isFinite(lng);

    const map = L.map(container, {
      center: [startLat, startLng],
      zoom: hasInitialPin ? 16 : 13,
      scrollWheelZoom: true,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "© OpenStreetMap contributors",
      maxZoom: 19,
    }).addTo(map);

    const placeMarker = (nextLat: number, nextLng: number) => {
      if (markerRef.current) {
        markerRef.current.setLatLng([nextLat, nextLng]);
      } else {
        const marker = L.marker([nextLat, nextLng], {
          draggable: true,
          icon: createPickerPinIcon(),
        }).addTo(map);
        marker.on("dragend", () => {
          const pos = marker.getLatLng();
          onSelectRef.current({
            lat: Number(pos.lat.toFixed(6)),
            lng: Number(pos.lng.toFixed(6)),
          });
        });
        markerRef.current = marker;
      }
    };

    if (hasInitialPin) {
      placeMarker(startLat, startLng);
    }

    map.on("click", (e: LeafletMouseEvent) => {
      const nextLat = Number(e.latlng.lat.toFixed(6));
      const nextLng = Number(e.latlng.lng.toFixed(6));
      placeMarker(nextLat, nextLng);
      onSelectRef.current({ lat: nextLat, lng: nextLng });
    });

    mapRef.current = map;

    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        markerRef.current = null;
      }
    };
    // Mount once; updates to lat/lng are synced in the effect below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (
      typeof lat !== "number" ||
      !Number.isFinite(lat) ||
      typeof lng !== "number" ||
      !Number.isFinite(lng)
    ) {
      return;
    }

    if (markerRef.current) {
      const current = markerRef.current.getLatLng();
      if (Math.abs(current.lat - lat) > 0.00001 || Math.abs(current.lng - lng) > 0.00001) {
        markerRef.current.setLatLng([lat, lng]);
        map.setView([lat, lng], Math.max(map.getZoom(), 15), { animate: true });
      }
    } else {
      const marker = L.marker([lat, lng], {
        draggable: true,
        icon: createPickerPinIcon(),
      }).addTo(map);
      marker.on("dragend", () => {
        const pos = marker.getLatLng();
        onSelectRef.current({
          lat: Number(pos.lat.toFixed(6)),
          lng: Number(pos.lng.toFixed(6)),
        });
      });
      markerRef.current = marker;
      map.setView([lat, lng], 16, { animate: true });
    }
  }, [lat, lng]);

  return (
    <div
      ref={containerRef}
      className={`w-full ${heightClass} rounded-xl overflow-hidden border border-slate-300 z-0`}
    />
  );
}
