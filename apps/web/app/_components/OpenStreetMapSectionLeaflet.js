import React, { useEffect, useState, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { computeApproximateCoordinates } from "@onlinehome/schemas";

const createApproxBadgeIcon = (areaLabel) => {
  const safeLabel = String(areaLabel || "Approximate Area").replace(/</g, "&lt;");
  return L.divIcon({
    className: "approx-map-badge",
    html: `
      <div style="display:flex;align-items:center;justify-content:center;width:160px;margin-left:-80px;margin-top:-18px;">
        <div style="background:#047857;color:#ffffff;padding:6px 12px;border-radius:999px;font-size:12px;font-weight:800;box-shadow:0 6px 18px rgba(4,120,87,0.35);border:2px solid #ffffff;white-space:nowrap;">
          ~ Approx. ${safeLabel.slice(0, 18)}
        </div>
      </div>
    `,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  });
};

const createCustomIcon = (phoneNumber) => {
  return L.divIcon({
    className: "custom-map-pin",
    html: `
      <div style="color: blue; display: flex; flex-direction: column; align-items: center; justify-content: center; width: 60px; height: 80px; position: relative;">
        <svg 
          xmlns="http://www.w3.org/2000/svg" 
          width="40" height="40" viewBox="0 0 24 24" fill="none" 
          stroke="currentColor" stroke-width="2" 
          stroke-linecap="round" stroke-linejoin="round" 
          style="color: blue; position: absolute; top: 0; left: 50%; transform: translateX(-50%);">
          <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/>
          <circle cx="12" cy="10" r="3"/>
        </svg>
        <div 
          style="position: absolute; bottom: 0; left: 50%; transform: translateX(-50%);
          background-color: #4CAF50; border-radius: 50%; width: 40px; height: 40px;
          display: flex; align-items: center; justify-content: center; cursor: pointer;"
          onclick="window.location.href = 'tel:${phoneNumber}'"
        >
          <svg 
            xmlns="http://www.w3.org/2000/svg" 
            width="24" height="24" viewBox="0 0 24 24" fill="none" 
            stroke="white" stroke-width="2" stroke-linecap="round" 
            stroke-linejoin="round">
            <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>
          </svg>
        </div>
      </div>
    `,
    iconSize: [60, 80],
    iconAnchor: [30, 80],
  });
};

function OpenStreetMapSection({ coordinates, listing, approximateMode = false }) {
  const [map, setMap] = useState(null);
  const [dragEnabled, setDragEnabled] = useState(false);
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);

  const containerStyle = {
    width: "100%",
    borderRadius: 1,
  };

  const enableDragOnDoubleClick = (mapInstance) => {
    mapInstance.doubleClickZoom.disable();
    mapInstance.on("dblclick", () => {
      if (!dragEnabled) {
        mapInstance.dragging.enable();
        setDragEnabled(true);
      }
    });
  };

  const showSingleTouchMessage = (mapInstance) => {
    const dragMessage = L.DomUtil.create("div", "map-drag-message");
    dragMessage.textContent =
      "Use + -- button to zoom, 2 fingers / double-click to move the map,Find Property in the Map.";

    Object.assign(dragMessage.style, {
      position: "absolute",
      top: "0px",
      left: "3.1rem",
      backgroundColor: "darkBlue",
      color: "#F3F4F6",
      padding: "5px 5px",
      borderRadius: "5px",
      fontSize: "15px",
      zIndex: 1000,
      lineHeight: "1.5rem",
      whiteSpace: "normal",
      fontWeight: "bold",
      width: "16rem",
      display: "block",
    });

    const zoomControlContainer = mapInstance
      .getContainer()
      .querySelector(".leaflet-control-zoom");
    if (zoomControlContainer) {
      zoomControlContainer.appendChild(dragMessage);

      const zoomButtons = zoomControlContainer.querySelectorAll("a");
      zoomButtons.forEach((button) => {
        Object.assign(button.style, {
          width: "50px",
          height: "60px",
          fontSize: "49px",
          lineHeight: "60px",
          left: "1px",
          top: "-1rem",
        });
      });
    }

    mapInstance.on("touchstart", (e) => {
      if (e.touches.length === 1) {
        dragMessage.style.display = "block";
        mapInstance.dragging.disable();
      } else if (e.touches.length === 2) {
        dragMessage.style.display = "none";
        mapInstance.dragging.enable();
      }
    });

    mapInstance.on("touchend", () => {
      mapInstance.dragging.disable();
    });
  };

  useEffect(() => {
    // Clear any existing map
    if (mapInstanceRef.current) {
      mapInstanceRef.current.remove();
      mapInstanceRef.current = null;
    }

    // Wait for container to be available
    const container = mapContainerRef.current;
    if (!container) return;

    // Guard against React 19 Strict Mode double-mount leaving a stale Leaflet ID on the DOM node
    if (container._leaflet_id) {
      container._leaflet_id = null;
    }

    // Initialize map with cache-busting
    const timestamp = Date.now();
    const mapInstance = L.map(container, {
      center: [27.6931, 85.2807], // Default center
      zoom: 12,
      dragging: false,
      doubleClickZoom: true,
      scrollWheelZoom: false,
      // Add cache-busting options
      updateWhenIdle: true,
      updateWhenZooming: false,
    });

    // Add tile layer with cache-busting parameters
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "©Contribute to OpenStreetMap, ",
      // Add cache-busting parameters
      version: timestamp,
      maxZoom: 19,
      subdomains: "abc",
      // Prevent caching
      noWrap: false,
      bounds: null,
    }).addTo(mapInstance);

    enableDragOnDoubleClick(mapInstance);
    showSingleTouchMessage(mapInstance);

    mapInstanceRef.current = mapInstance;
    setMap(mapInstance);

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  // Handle coordinates and listing updates
  useEffect(() => {
    if (!map || !listing || listing.length === 0) return;

    const layers = [];
    const coordinatePoints = [];
    const useApprox = approximateMode || listing.length === 1;

    listing.forEach((item) => {
      let rawCoords = item.coordinates;
      if (typeof rawCoords === "string") {
        try {
          rawCoords = JSON.parse(rawCoords);
        } catch {
          rawCoords = null;
        }
      }
      const lat = Number(rawCoords?.lat ?? rawCoords?.latitude);
      const lng = Number(rawCoords?.lng ?? rawCoords?.longitude);
      if (Number.isFinite(lat) && Number.isFinite(lng)) {
        if (useApprox) {
          const approx = computeApproximateCoordinates(lat, lng, item.id || item.address || "oh");
          coordinatePoints.push([approx.lat, approx.lng]);

          const circle = L.circle([approx.lat, approx.lng], {
            radius: approx.radiusMeters,
            color: "#059669",
            weight: 2.5,
            fillColor: "#10b981",
            fillOpacity: 0.22,
          }).addTo(map);

          const areaName = (item.address || "Neighborhood").split(",")[0];
          const badge = L.marker([approx.lat, approx.lng], {
            icon: createApproxBadgeIcon(areaName),
          }).addTo(map);

          badge.bindPopup(`
            <div style="font-size:13px;line-height:1.4;">
              <strong style="color:#065f46;">Approximate Area Shown on Purpose</strong><br/>
              <span>${areaName} (~450m privacy zone)</span><br/>
              <small style="color:#475569;">Exact house address is shared after OnlineHome verification.</small>
            </div>
          `);

          layers.push(circle, badge);
        } else {
          coordinatePoints.push([lat, lng]);
          const marker = L.marker([lat, lng], {
            icon: createCustomIcon("+9779851331644"),
          }).addTo(map);

          marker.bindPopup(`
            <div>
              <h3>${item.post_title || item.title || "Property"}</h3>
              <p>${item.address || "Approximate area"}</p>
            </div>
          `);

          layers.push(marker);
        }
      }
    });

    // If we have coordinates, center the map
    if (coordinatePoints.length > 0) {
      if (coordinatePoints.length === 1) {
        map.setView(coordinatePoints[0], useApprox ? 14 : 12);
      } else {
        const bounds = L.latLngBounds(coordinatePoints);
        map.fitBounds(bounds, {
          padding: [50, 50],
          maxZoom: 13,
        });
      }
    }

    // Cleanup function to remove layers
    return () => {
      layers.forEach((layer) => map.removeLayer(layer));
    };
  }, [map, listing, approximateMode]);

  return (
    <div className="flex flex-col h-full">
      <h3 className="text-center text-white bg-emerald-900 text-sm sm:text-base font-bold py-2 px-3">
        {approximateMode || listing?.length === 1
          ? "Approximate Area (~450m Privacy Circle) · Exact Location Shared After Verification"
          : "Explore Verified Properties on Map"}
      </h3>
      <div
        ref={mapContainerRef}
        className="flex-1 overflow-hidden relative"
        style={{
          width: "100%",
          height: "calc(100% - 40px)",
          borderRadius: "1px",
        }}
      ></div>
    </div>
  );
}

export default OpenStreetMapSection;
