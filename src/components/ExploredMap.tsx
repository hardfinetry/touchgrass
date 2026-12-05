"use client";

import React, { useEffect, useRef } from "react";
import type L from "leaflet";
import { WalkRecord } from "@/lib/types";

interface ExploredMapProps {
  walks: WalkRecord[];
  selectedId: string | null;
  onSelect: (walk: WalkRecord) => void;
}

export function ExploredMap({ walks, selectedId, onSelect }: ExploredMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function init() {
      if (!containerRef.current) return;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }

      const leaflet = (await import("leaflet")).default;
      if (cancelled || !containerRef.current) return;

      const defaultCenter: [number, number] =
        walks.length > 0
          ? [walks[0].target_lat, walks[0].target_lng]
          : [37.7694, -122.4862];

      const map = leaflet.map(containerRef.current, {
        center: defaultCenter,
        zoom: 14,
        zoomControl: false,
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

      const bounds = leaflet.latLngBounds([]);

      walks.forEach((walk) => {
        const isSelected = walk.id === selectedId;
        const marker = leaflet
          .circleMarker([walk.target_lat, walk.target_lng], {
            radius: isSelected ? 11 : 8,
            color: "#FFFFFF",
            weight: 3,
            fillColor: isSelected ? "#C8643C" : "#2D5A3D",
            fillOpacity: 1,
          })
          .addTo(map);

        marker.on("click", () => onSelect(walk));
        bounds.extend([walk.target_lat, walk.target_lng]);
      });

      if (walks.length > 1) {
        map.fitBounds(bounds.pad(0.25), { maxZoom: 15 });
      }

      mapRef.current = map;
    }

    init();

    return () => {
      cancelled = true;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, [walks, selectedId, onSelect]);

  return (
    <div className="rounded-2xl overflow-hidden border border-[#E5DDD0] shadow-xs bg-[#EAE5DA]">
      <div ref={containerRef} className="w-full h-80" />
    </div>
  );
}
