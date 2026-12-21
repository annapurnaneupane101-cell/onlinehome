"use client";

import React, { useEffect, useRef } from "react";
import L, { type LayerGroup, type Map as LeafletMap } from "leaflet";
import "leaflet/dist/leaflet.css";
import type { ServiceBookingDto, ServiceProviderDto } from "@onlinehome/schemas";

interface AdminMaintenanceLiveMapLeafletProps {
  bookings: ServiceBookingDto[];
  providers: ServiceProviderDto[];
  selectedBookingId?: string | null;
  onSelectBooking?: (bookingId: string) => void;
}

const KATHMANDU_CENTER: [number, number] = [27.6933, 85.2816]; // Kalanki, Kathmandu

function escapeHtml(raw: string | null | undefined): string {
  return String(raw ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function createMistriPin(isOnline: boolean, label: string) {
  const bg = isOnline ? "#15803d" : "#64748b";
  const ring = isOnline ? "rgba(22,163,74,0.35)" : "rgba(100,116,139,0.2)";
  return L.divIcon({
    className: "admin-mistri-pin",
    html: `
      <div style="display:flex;align-items:center;gap:4px;transform:translate(-50%,-50%);white-space:nowrap;">
        <div style="width:32px;height:32px;border-radius:9999px;background:${bg};border:2.5px solid #ffffff;box-shadow:0 0 0 4px ${ring}, 0 4px 10px rgba(0,0,0,0.25);display:flex;align-items:center;justify-content:center;color:#ffffff;font-size:15px;">
          🔧
        </div>
        <span style="background:#ffffff;color:#0f172a;font-size:11px;font-weight:800;padding:2px 7px;border-radius:9999px;border:1px solid #cbd5e1;box-shadow:0 2px 6px rgba(0,0,0,0.12);">${escapeHtml(label)}</span>
      </div>
    `,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
  });
}

function createBookingPin(booking: ServiceBookingDto, isSelected: boolean) {
  const isEmergency = booking.urgency === "EMERGENCY";
  const isFallback = Boolean(booking.kalankiFallbackAlertedAt);
  const isActiveDispatch = ["EN_ROUTE", "ARRIVED", "IN_PROGRESS", "ASSIGNED", "CONFIRMED"].includes(
    booking.status,
  );
  const bg =
    isEmergency || isFallback
      ? "#dc2626"
      : isActiveDispatch
        ? "#2563eb"
        : "#ea580c";
  const scale = isSelected ? "scale(1.18)" : "scale(1)";
  const icon = isEmergency ? "🚨" : isActiveDispatch ? "🏠" : "📍";

  return L.divIcon({
    className: "admin-booking-pin",
    html: `
      <div style="display:flex;flex-direction:column;align-items:center;transform:${scale};">
        <div style="width:36px;height:36px;border-radius:9999px;background:${bg};border:3px solid #ffffff;box-shadow:0 4px 12px rgba(0,0,0,0.3);display:flex;align-items:center;justify-content:center;font-size:16px;">
          ${icon}
        </div>
        <div style="margin-top:2px;background:#0f172a;color:#ffffff;font-size:10px;font-weight:800;padding:1px 6px;border-radius:9999px;white-space:nowrap;">
          ${escapeHtml(booking.bookingCode)}
        </div>
      </div>
    `,
    iconSize: [36, 48],
    iconAnchor: [18, 22],
  });
}

export default function AdminMaintenanceLiveMapLeaflet({
  bookings,
  providers,
  selectedBookingId,
  onSelectBooking,
}: AdminMaintenanceLiveMapLeafletProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const layerGroupRef = useRef<LayerGroup | null>(null);
  const hasFittedBoundsRef = useRef(false);
  const onSelectRef = useRef(onSelectBooking);
  onSelectRef.current = onSelectBooking;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    if (mapRef.current) {
      mapRef.current.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    }

    const anyContainer = container as HTMLDivElement & { _leaflet_id?: number | null };
    if (anyContainer._leaflet_id) {
      anyContainer._leaflet_id = null;
    }

    const map = L.map(container, {
      center: KATHMANDU_CENTER,
      zoom: 12,
      scrollWheelZoom: true,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "© OpenStreetMap contributors (Free Map)",
      maxZoom: 19,
    }).addTo(map);

    const group = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = group;

    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        layerGroupRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();
    const boundsPoints: Array<[number, number]> = [];

    // 1. Plot Approved Mistris with coordinates (online highlighted green)
    for (const p of providers) {
      if (
        p.approvalStatus !== "APPROVED" ||
        typeof p.currentLat !== "number" ||
        typeof p.currentLng !== "number" ||
        !Number.isFinite(p.currentLat) ||
        !Number.isFinite(p.currentLng)
      ) {
        continue;
      }
      if (!p.isOnline) continue;

      boundsPoints.push([p.currentLat, p.currentLng]);
      const shortName = p.fullName.split(" ")[0] || p.fullName;
      const cleanPhone = (p.phone || "").replace(/\D/g, "");
      const waPhone = cleanPhone.startsWith("977") ? cleanPhone : `977${cleanPhone}`;
      const marker = L.marker([p.currentLat, p.currentLng], {
        icon: createMistriPin(true, shortName),
      });

      marker.bindPopup(`
        <div style="min-width:200px;font-family:system-ui,sans-serif;font-size:12px;line-height:1.45;">
          <div style="font-weight:800;font-size:13px;color:#0f172a;">🔧 ${escapeHtml(p.fullName)}</div>
          <div style="color:#15803d;font-weight:700;margin-top:2px;">● ONLINE · ★ ${p.avgRating.toFixed(1)} (${p.completedJobsCount} jobs)</div>
          <div style="color:#475569;margin-top:2px;">${escapeHtml(p.serviceArea || p.city || "Nepal")} · ${p.serviceRadiusKm} km radius</div>
          ${
            p.phone
              ? `<div style="margin-top:6px;display:flex;gap:6px;">
                  <a href="tel:${escapeHtml(p.phone)}" style="background:#0f2744;color:#fff;padding:4px 8px;border-radius:6px;text-decoration:none;font-weight:700;">Call ${escapeHtml(p.phone)}</a>
                  <a href="https://wa.me/${escapeHtml(waPhone)}" target="_blank" rel="noreferrer" style="background:#16a34a;color:#fff;padding:4px 8px;border-radius:6px;text-decoration:none;font-weight:700;">WhatsApp</a>
                </div>`
              : ""
          }
        </div>
      `);
      marker.addTo(group);
    }

    // 2. Plot Active / Open Bookings (exact customer coordinates visible to Kalanki Admin!)
    for (const b of bookings) {
      if (b.status === "COMPLETED" || b.status === "CANCELLED") continue;
      const lat = b.latitude ?? b.publicLatitude;
      const lng = b.longitude ?? b.publicLongitude;
      if (typeof lat !== "number" || typeof lng !== "number" || !Number.isFinite(lat) || !Number.isFinite(lng)) {
        continue;
      }

      boundsPoints.push([lat, lng]);
      const isSelected = selectedBookingId === b.id;
      const navUrl = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&travelmode=driving`;
      const marker = L.marker([lat, lng], {
        icon: createBookingPin(b, isSelected),
      });

      marker.on("click", () => {
        onSelectRef.current?.(b.id);
      });

      marker.bindPopup(`
        <div style="min-width:220px;font-family:system-ui,sans-serif;font-size:12px;line-height:1.45;">
          <div style="display:flex;justify-content:space-between;gap:8px;align-items:center;">
            <span style="font-weight:800;color:#0f172a;">${escapeHtml(b.bookingCode)}</span>
            <span style="background:#f1f5f9;color:#0f172a;padding:1px 6px;border-radius:999px;font-size:10px;font-weight:800;">${escapeHtml(b.status)}</span>
          </div>
          <div style="font-weight:800;color:#c2410c;margin-top:3px;">${escapeHtml(b.categoryName)} (${escapeHtml(b.urgency)})</div>
          <div style="color:#334155;margin-top:2px;">${escapeHtml(b.issueTitle)}</div>
          <div style="color:#475569;margin-top:4px;"><strong>${escapeHtml(b.contactName)}</strong> · ${escapeHtml(b.contactPhone)}</div>
          <div style="color:#64748b;">${escapeHtml(b.address)}</div>
          ${
            b.kalankiFallbackAlertedAt
              ? `<div style="margin-top:4px;background:#fef2f2;color:#b91c1c;padding:3px 6px;border-radius:6px;font-weight:700;">⚠️ 3-min Kalanki Fallback Alerted</div>`
              : ""
          }
          <div style="margin-top:6px;display:flex;gap:6px;flex-wrap:wrap;">
            <a href="tel:${escapeHtml(b.contactPhone)}" style="background:#0f2744;color:#fff;padding:4px 8px;border-radius:6px;text-decoration:none;font-weight:700;">Call Customer</a>
            <a href="${navUrl}" target="_blank" rel="noreferrer" style="background:#c2410c;color:#fff;padding:4px 8px;border-radius:6px;text-decoration:none;font-weight:700;">Google Maps ↗</a>
          </div>
        </div>
      `);
      marker.addTo(group);

      // Draw live route dashed line if Mistri is live-pinging on the way
      if (
        typeof b.providerLiveLat === "number" &&
        typeof b.providerLiveLng === "number" &&
        Number.isFinite(b.providerLiveLat) &&
        Number.isFinite(b.providerLiveLng)
      ) {
        L.polyline(
          [
            [b.providerLiveLat, b.providerLiveLng],
            [lat, lng],
          ],
          {
            color: "#c2410c",
            weight: 3,
            dashArray: "7, 7",
          },
        ).addTo(group);
      }
    }

    if (!hasFittedBoundsRef.current && boundsPoints.length > 0) {
      hasFittedBoundsRef.current = true;
      if (boundsPoints.length === 1) {
        map.setView(boundsPoints[0], 14);
      } else {
        map.fitBounds(L.latLngBounds(boundsPoints), { padding: [36, 36], maxZoom: 15 });
      }
    }
  }, [bookings, providers, selectedBookingId]);

  return (
    <div
      ref={containerRef}
      className="w-full h-[360px] sm:h-[420px] rounded-2xl overflow-hidden border border-slate-200 z-0"
    />
  );
}
