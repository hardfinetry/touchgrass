"use client";

/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useEffect, useRef, useState } from "react";
import { WalkRecord } from "@/lib/types";
import { loadGoogleMaps } from "@/lib/google-maps";

interface ExploredMapProps {
  walks: WalkRecord[];
  selectedId: string | null;
  onSelect: (walk: WalkRecord) => void;
}

export function ExploredMap({ walks, selectedId, onSelect }: ExploredMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [mapError, setMapError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const markers: any[] = [];

    async function init() {
      if (!containerRef.current) return;
      try {
        const maps = await loadGoogleMaps();
        if (cancelled || !containerRef.current) return;

        const defaultCenter =
          walks.length > 0
            ? { lat: walks[0].target_lat, lng: walks[0].target_lng }
            : { lat: 1.2897, lng: 103.8501 };

        const map = new maps.Map(containerRef.current, {
          center: defaultCenter,
          zoom: 14,
          disableDefaultUI: true,
          zoomControl: true,
          gestureHandling: "greedy",
        });

        const bounds = new maps.LatLngBounds();

        walks.forEach((walk) => {
          const isSelected = walk.id === selectedId;
          const pos = { lat: walk.target_lat, lng: walk.target_lng };
          const marker = new maps.Marker({
            map,
            position: pos,
            title: walk.date,
            zIndex: isSelected ? 20 : 10,
            icon: {
              path: maps.SymbolPath.CIRCLE,
              scale: isSelected ? 10 : 8,
              fillColor: isSelected ? "#C8643C" : "#2D5A3D",
              fillOpacity: 1,
              strokeColor: "#FFFFFF",
              strokeWeight: 3,
            },
          });

          marker.addListener("click", () => onSelect(walk));
          markers.push(marker);
          bounds.extend(pos);
        });

        if (walks.length > 1) {
          map.fitBounds(bounds, 48);
        }

        setMapError(null);
      } catch {
        if (!cancelled) {
          setMapError("Map unavailable (configure GOOGLE_MAPS_JS_API_KEY)");
        }
      }
    }

    init();

    return () => {
      cancelled = true;
      markers.forEach((m) => m.setMap(null));
    };
  }, [walks, selectedId, onSelect]);

  return (
    <div className="relative rounded-2xl overflow-hidden border border-[#E5DDD0] shadow-xs bg-[#EAE5DA]">
      <div ref={containerRef} className="w-full h-80" />
      {mapError && (
        <div className="absolute inset-0 flex items-center justify-center p-4 text-center text-xs text-[#586357] bg-[#F2ECE1]">
          {mapError}
        </div>
      )}
    </div>
  );
}
