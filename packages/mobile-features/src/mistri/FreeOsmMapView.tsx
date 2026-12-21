import React, { useMemo } from "react";
import { Linking, Platform, StyleSheet, Text, View } from "react-native";
import { WebView, type WebViewMessageEvent } from "react-native-webview";

export interface OsmMapMarker {
  id: string;
  lat: number;
  lng: number;
  label: string;
  sublabel?: string;
  kind: "customer" | "mistri" | "mistri-live" | "request";
}

/**
 * Opens Google's official 100% FREE Universal Maps Directions URL directly in the phone's
 * Google Maps app (zero API key, zero Google Cloud billing, full Nepal turn-by-turn voice nav).
 */
export async function openFreeGoogleMapsDirections(lat: number, lng: number): Promise<void> {
  const url = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
    `${lat},${lng}`,
  )}&travelmode=driving`;
  try {
    await Linking.openURL(url);
  } catch {
    const osmUrl = `https://www.openstreetmap.org/directions?to=${encodeURIComponent(`${lat},${lng}`)}`;
    await Linking.openURL(osmUrl).catch(() => null);
  }
}

function buildLeafletHtml(params: {
  centerLat: number;
  centerLng: number;
  zoom: number;
  markers: OsmMapMarker[];
  selectable: boolean;
  showApproxCircle?: { lat: number; lng: number; radiusMeters: number } | null;
  routeLine?: Array<[number, number]> | null;
}): string {
  const dataJson = JSON.stringify(params).replace(/</g, "\\u003c");

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <style>
    html, body, #map { margin: 0; padding: 0; width: 100%; height: 100%; background: #eef2f6; font-family: -apple-system, BlinkMacSystemFont, sans-serif; }
    .pin-badge {
      display: inline-flex; align-items: center; gap: 4px; padding: 4px 9px;
      border-radius: 999px; font-size: 11px; font-weight: 800; white-space: nowrap;
      border: 2px solid #ffffff; box-shadow: 0 4px 12px rgba(15,23,42,0.28);
    }
    .pin-customer { background: #dc2626; color: #ffffff; }
    .pin-mistri { background: #c2410c; color: #ffffff; }
    .pin-mistri-live { background: #047857; color: #ffffff; animation: pulse 1.6s infinite; }
    .pin-request { background: #0f2744; color: #ffffff; }
    @keyframes pulse {
      0% { box-shadow: 0 0 0 0 rgba(4,120,87,0.55); }
      70% { box-shadow: 0 0 0 12px rgba(4,120,87,0); }
      100% { box-shadow: 0 0 0 0 rgba(4,120,87,0); }
    }
  </style>
</head>
<body>
  <div id="map"></div>
  <script>
    (function () {
      var cfg = ${dataJson};
      var map = L.map("map", {
        center: [cfg.centerLat, cfg.centerLng],
        zoom: cfg.zoom,
        zoomControl: true,
        attributionControl: false
      });

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19
      }).addTo(map);

      var points = [];

      if (cfg.showApproxCircle) {
        L.circle([cfg.showApproxCircle.lat, cfg.showApproxCircle.lng], {
          radius: cfg.showApproxCircle.radiusMeters || 160,
          color: "#c2410c",
          weight: 2,
          fillColor: "#fb923c",
          fillOpacity: 0.22
        }).addTo(map);
        points.push([cfg.showApproxCircle.lat, cfg.showApproxCircle.lng]);
      }

      if (Array.isArray(cfg.routeLine) && cfg.routeLine.length >= 2) {
        L.polyline(cfg.routeLine, {
          color: "#047857",
          weight: 4,
          dashArray: "8, 8",
          opacity: 0.9
        }).addTo(map);
      }

      function makeIcon(kind, text) {
        var safe = String(text || "").replace(/</g, "&lt;").slice(0, 22);
        var cls = "pin-badge pin-" + (kind || "mistri");
        var iconEmoji = kind === "customer" ? "🏠" : kind === "mistri-live" ? "🛵" : kind === "request" ? "🔧" : "🛠️";
        return L.divIcon({
          className: "oh-osm-div-icon",
          html: '<div style="transform:translate(-50%,-100%);display:flex;flex-direction:column;align-items:center;"><div class="' + cls + '">' + iconEmoji + ' ' + safe + '</div><div style="width:0;height:0;border-left:6px solid transparent;border-right:6px solid transparent;border-top:7px solid #ffffff;"></div></div>',
          iconSize: [0, 0],
          iconAnchor: [0, 0]
        });
      }

      var pickedMarker = null;

      (cfg.markers || []).forEach(function (m) {
        if (typeof m.lat !== "number" || typeof m.lng !== "number") return;
        points.push([m.lat, m.lng]);
        var marker = L.marker([m.lat, m.lng], {
          draggable: Boolean(cfg.selectable && m.kind === "customer"),
          icon: makeIcon(m.kind, m.label)
        }).addTo(map);

        if (m.sublabel) {
          marker.bindPopup("<strong>" + String(m.label || "").replace(/</g, "&lt;") + "</strong><br/><small>" + String(m.sublabel).replace(/</g, "&lt;") + "</small>");
        }

        if (cfg.selectable && m.kind === "customer") {
          pickedMarker = marker;
          marker.on("dragend", function () {
            var p = marker.getLatLng();
            if (window.ReactNativeWebView) {
              window.ReactNativeWebView.postMessage(JSON.stringify({ type: "pick", lat: Number(p.lat.toFixed(6)), lng: Number(p.lng.toFixed(6)) }));
            }
          });
        }
      });

      if (cfg.selectable) {
        map.on("click", function (e) {
          var lat = Number(e.latlng.lat.toFixed(6));
          var lng = Number(e.latlng.lng.toFixed(6));
          if (pickedMarker) {
            pickedMarker.setLatLng([lat, lng]);
          } else {
            pickedMarker = L.marker([lat, lng], {
              draggable: true,
              icon: makeIcon("customer", "Pin")
            }).addTo(map);
          }
          if (window.ReactNativeWebView) {
            window.ReactNativeWebView.postMessage(JSON.stringify({ type: "pick", lat: lat, lng: lng }));
          }
        });
      }

      if (points.length >= 2 && !cfg.selectable) {
        try {
          map.fitBounds(L.latLngBounds(points), { padding: [36, 36], maxZoom: 16 });
        } catch (e) {}
      }
    })();
  </script>
</body>
</html>`;
}

export function FreeOsmMapView({
  centerLat = 27.6933,
  centerLng = 85.2816,
  zoom = 14,
  height = 220,
  markers = [],
  selectable = false,
  showApproxCircle = null,
  routeLine = null,
  onPickLocation,
}: {
  centerLat?: number;
  centerLng?: number;
  zoom?: number;
  height?: number;
  markers?: OsmMapMarker[];
  selectable?: boolean;
  showApproxCircle?: { lat: number; lng: number; radiusMeters: number } | null;
  routeLine?: Array<[number, number]> | null;
  onPickLocation?: (coords: { lat: number; lng: number }) => void;
}) {
  const html = useMemo(
    () =>
      buildLeafletHtml({
        centerLat,
        centerLng,
        zoom,
        markers,
        selectable,
        showApproxCircle,
        routeLine,
      }),
    [centerLat, centerLng, zoom, markers, selectable, showApproxCircle, routeLine],
  );

  const handleMessage = (event: WebViewMessageEvent) => {
    if (!onPickLocation) return;
    try {
      const parsed = JSON.parse(event.nativeEvent.data) as {
        type?: string;
        lat?: number;
        lng?: number;
      };
      if (
        parsed.type === "pick" &&
        typeof parsed.lat === "number" &&
        typeof parsed.lng === "number" &&
        Number.isFinite(parsed.lat) &&
        Number.isFinite(parsed.lng)
      ) {
        onPickLocation({ lat: parsed.lat, lng: parsed.lng });
      }
    } catch {
      // Ignore malformed messages
    }
  };

  if (Platform.OS === "web") {
    return (
      <View style={[styles.webFallback, { height }]}>
        <Text style={styles.webFallbackText}>
          OpenStreetMap ({centerLat.toFixed(4)}, {centerLng.toFixed(4)}) · {markers.length} pin(s)
        </Text>
      </View>
    );
  }

  return (
    <View style={[styles.wrap, { height }]}>
      <WebView
        originWhitelist={["*"]}
        source={{ html, baseUrl: "https://onlinehome.com.np" }}
        onMessage={handleMessage}
        javaScriptEnabled
        domStorageEnabled
        scrollEnabled={false}
        nestedScrollEnabled
        style={styles.webview}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: "100%",
    borderRadius: 16,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#e5d9d0",
    backgroundColor: "#eef2f6",
  },
  webview: {
    flex: 1,
    backgroundColor: "transparent",
  },
  webFallback: {
    width: "100%",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#e5d9d0",
    backgroundColor: "#f3ece7",
    alignItems: "center",
    justifyContent: "center",
    padding: 12,
  },
  webFallbackText: {
    color: "#57534e",
    fontSize: 13,
    fontWeight: "700",
  },
});
