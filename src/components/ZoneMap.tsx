"use client";

import React, { useEffect, useRef, useState } from "react";
import type L from "leaflet";
import { Coords } from "@/lib/types";

interface ZoneMapProps {
  zoneCenter: Coords;
  zoneRadiusMeters: number;
  userCoords: Coords | null;
  revealedTarget?: Coords | null;
}

export function ZoneMap({
  zoneCenter,
  zoneRadiusMeters,
  userCoords,
  revealedTarget,
}: ZoneMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const leafletRef = useRef<typeof L | null>(null);
  const userMarkerRef = useRef<L.CircleMarker | null>(null);
  const targetMarkerRef = useRef<L.CircleMarker | null>(null);
  const zoneCircleRef = useRef<L.Circle | null>(null);
  const [mapReady, setMapReady] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function init() {
      if (!containerRef.current || mapRef.current) return;
      const leaflet = (await import("leaflet")).default;
      if (cancelled || !containerRef.current) return;
      leafletRef.current = leaflet;

      const map = leaflet.map(containerRef.current, {
        center: [zoneCenter.lat, zoneCenter.lng],
        zoom: 15,
        zoomControl: false,
        attributionControl: true,
      });

      leaflet
        .tileLayer(
          "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png",
          {
            attribution: "&copy; OpenStreetMap &copy; CARTO",
            maxZoom: 19,
          }
        )
        .addTo(map);

      const circle = leaflet
        .circle([zoneCenter.lat, zoneCenter.lng], {
          radius: zoneRadiusMeters,
          color: "#2D5A3D",
          weight: 2,
          dashArray: "6 6",
          fillColor: "#3F7A54",
          fillOpacity: 0.18,
        })
        .addTo(map);

      zoneCircleRef.current = circle;
      mapRef.current = map;

      // Fit bounds around zone (and user if available)
      const bounds = circle.getBounds();
      if (userCoords) {
        bounds.extend([userCoords.lat, userCoords.lng]);
      }
      map.fitBounds(bounds.pad(0.25), { maxZoom: 16 });
      setTimeout(() => map.invalidateSize(), 150);
      setMapReady(true);
    }

    init();

    return () => {
      cancelled = true;
      setMapReady(false);
      userMarkerRef.current = null;
      targetMarkerRef.current = null;
      zoneCircleRef.current = null;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
    // Only re-init map when zone changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zoneCenter.lat, zoneCenter.lng, zoneRadiusMeters]);

  // Update live user dot
  useEffect(() => {
    const map = mapRef.current;
    const leaflet = leafletRef.current;
    if (!mapReady || !map || !leaflet || !userCoords) return;

    if (!userMarkerRef.current) {
      userMarkerRef.current = leaflet
        .circleMarker([userCoords.lat, userCoords.lng], {
          radius: 8,
          color: "#FFFFFF",
          weight: 3,
          fillColor: "#2563EB",
          fillOpacity: 1,
        })
        .addTo(map)
        .bindTooltip("You", { direction: "top", offset: [0, -8] });
    } else {
      userMarkerRef.current.setLatLng([userCoords.lat, userCoords.lng]);
    }
  }, [mapReady, userCoords]);

  // Update revealed exact target pin
  useEffect(() => {
    const map = mapRef.current;
    const leaflet = leafletRef.current;
    if (!mapReady || !map || !leaflet) return;

    if (revealedTarget) {
      if (!targetMarkerRef.current) {
        targetMarkerRef.current = leaflet
          .circleMarker([revealedTarget.lat, revealedTarget.lng], {
            radius: 9,
            color: "#FFFFFF",
            weight: 3,
            fillColor: "#C8643C",
            fillOpacity: 1,
          })
          .addTo(map)
          .bindTooltip("Exact Spot", { direction: "top", offset: [0, -8] });
      } else {
        targetMarkerRef.current.setLatLng([
          revealedTarget.lat,
          revealedTarget.lng,
        ]);
      }
    } else if (targetMarkerRef.current) {
      targetMarkerRef.current.remove();
      targetMarkerRef.current = null;
    }
  }, [mapReady, revealedTarget]);

  return (
    <div className="relative rounded-2xl overflow-hidden border border-[#E5DDD0] shadow-xs bg-[#EAE5DA]">
      <div ref={containerRef} className="w-full h-60" />
      <div className="absolute top-3 left-3 z-[400] px-2.5 py-1 rounded-full bg-[#FAF7F2]/92 backdrop-blur-xs border border-[#E5DDD0] text-[11px] font-medium text-[#1C231C] shadow-xs">
        {revealedTarget ? "Exact pin revealed" : "Search inside the green zone"}
      </div>
    </div>
  );
}
