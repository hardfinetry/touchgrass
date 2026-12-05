"use client";

/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useEffect, useRef, useState } from "react";
import { Coords } from "@/lib/types";
import { loadGoogleMaps } from "@/lib/google-maps";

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
  const mapRef = useRef<any>(null);
  const mapsApiRef = useRef<any>(null);
  const userMarkerRef = useRef<any>(null);
  const targetMarkerRef = useRef<any>(null);
  const [mapReady, setMapReady] = useState(false);
  const [mapError, setMapError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function init() {
      if (!containerRef.current) return;
      try {
        const maps = await loadGoogleMaps();
        if (cancelled || !containerRef.current) return;
        mapsApiRef.current = maps;

        const map = new maps.Map(containerRef.current, {
          center: { lat: zoneCenter.lat, lng: zoneCenter.lng },
          zoom: 15,
          disableDefaultUI: true,
          zoomControl: true,
          gestureHandling: "greedy",
          clickableIcons: false,
        });

        const circle = new maps.Circle({
          map,
          center: { lat: zoneCenter.lat, lng: zoneCenter.lng },
          radius: zoneRadiusMeters,
          strokeColor: "#2D5A3D",
          strokeOpacity: 0.9,
          strokeWeight: 2,
          fillColor: "#3F7A54",
          fillOpacity: 0.18,
        });

        mapRef.current = map;

        const bounds = circle.getBounds();
        if (bounds) {
          if (userCoords) {
            bounds.extend({ lat: userCoords.lat, lng: userCoords.lng });
          }
          map.fitBounds(bounds, 36);
        }

        setMapError(null);
        setMapReady(true);
      } catch {
        if (!cancelled) {
          setMapError("Map unavailable (configure GOOGLE_MAPS_JS_API_KEY)");
        }
      }
    }

    init();

    return () => {
      cancelled = true;
      setMapReady(false);
      userMarkerRef.current?.setMap(null);
      targetMarkerRef.current?.setMap(null);
      userMarkerRef.current = null;
      targetMarkerRef.current = null;
      mapRef.current = null;
    };
    // Only re-init map when zone changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zoneCenter.lat, zoneCenter.lng, zoneRadiusMeters]);

  // Update live blue "You" dot
  useEffect(() => {
    const map = mapRef.current;
    const maps = mapsApiRef.current;
    if (!mapReady || !map || !maps || !userCoords) return;

    const pos = { lat: userCoords.lat, lng: userCoords.lng };
    if (!userMarkerRef.current) {
      userMarkerRef.current = new maps.Marker({
        map,
        position: pos,
        title: "You",
        zIndex: 20,
        icon: {
          path: maps.SymbolPath.CIRCLE,
          scale: 8,
          fillColor: "#2563EB",
          fillOpacity: 1,
          strokeColor: "#FFFFFF",
          strokeWeight: 3,
        },
      });
    } else {
      userMarkerRef.current.setPosition(pos);
    }
  }, [mapReady, userCoords]);

  // Update revealed terracotta exact-spot pin
  useEffect(() => {
    const map = mapRef.current;
    const maps = mapsApiRef.current;
    if (!mapReady || !map || !maps) return;

    if (revealedTarget) {
      const pos = { lat: revealedTarget.lat, lng: revealedTarget.lng };
      if (!targetMarkerRef.current) {
        targetMarkerRef.current = new maps.Marker({
          map,
          position: pos,
          title: "Exact Spot",
          zIndex: 30,
          icon: {
            path: maps.SymbolPath.CIRCLE,
            scale: 9,
            fillColor: "#C8643C",
            fillOpacity: 1,
            strokeColor: "#FFFFFF",
            strokeWeight: 3,
          },
        });
      } else {
        targetMarkerRef.current.setPosition(pos);
      }
    } else if (targetMarkerRef.current) {
      targetMarkerRef.current.setMap(null);
      targetMarkerRef.current = null;
    }
  }, [mapReady, revealedTarget]);

  return (
    <div className="relative rounded-2xl overflow-hidden border border-[#E5DDD0] shadow-xs bg-[#EAE5DA]">
      <div ref={containerRef} className="w-full h-64" />
      {mapError && (
        <div className="absolute inset-0 flex items-center justify-center p-4 text-center text-xs text-[#586357] bg-[#F2ECE1]">
          {mapError}
        </div>
      )}
      <div className="absolute top-3 left-3 z-10 px-2.5 py-1 rounded-full bg-[#FAF7F2]/92 backdrop-blur-xs border border-[#E5DDD0] text-[11px] font-medium text-[#1C231C] shadow-xs pointer-events-none">
        {revealedTarget ? "Exact pin revealed" : "Search inside the green zone"}
      </div>
    </div>
  );
}
