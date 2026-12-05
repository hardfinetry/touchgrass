"use client";

import React, { useState } from "react";
import { Wrench, ChevronDown, ChevronUp, Footprints, LocateFixed } from "lucide-react";
import { Coords } from "@/lib/types";
import { bearingDegrees, destinationPoint, haversineMeters } from "@/lib/geo";

interface DevGpsControlsProps {
  currentCoords: Coords;
  targetCoords: Coords;
  isSimulated: boolean;
  onToggleSimulated: (enabled: boolean) => void;
  onUpdateCoords: (coords: Coords) => void;
}

export function DevGpsControls({
  currentCoords,
  targetCoords,
  isSimulated,
  onToggleSimulated,
  onUpdateCoords,
}: DevGpsControlsProps) {
  const [open, setOpen] = useState(false);

  const stepCloser = () => {
    const dist = haversineMeters(currentCoords, targetCoords);
    if (dist <= 25) return;
    const step = Math.min(dist * 0.45, Math.max(80, dist - 20));
    const bearing = bearingDegrees(currentCoords, targetCoords);
    onToggleSimulated(true);
    onUpdateCoords(destinationPoint(currentCoords, step, bearing));
  };

  const teleportToSpot = () => {
    // Land 15m away from exact target so proximity check passes realistically
    const nearby = destinationPoint(targetCoords, 15, Math.random() * 360);
    onToggleSimulated(true);
    onUpdateCoords(nearby);
  };

  return (
    <div className="rounded-2xl border border-dashed border-[#C7BEB0] bg-[#F2ECE1]/70 overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full px-3.5 py-2.5 flex items-center justify-between text-xs font-semibold text-[#586357] hover:text-[#1C231C]"
      >
        <span className="inline-flex items-center gap-1.5">
          <Wrench className="w-3.5 h-3.5" />
          Dev / Demo GPS Simulator
          {isSimulated && (
            <span className="ml-1 px-1.5 py-0.5 rounded bg-[#2D5A3D] text-[#FAF7F2] text-[10px]">
              ACTIVE
            </span>
          )}
        </span>
        {open ? (
          <ChevronUp className="w-4 h-4" />
        ) : (
          <ChevronDown className="w-4 h-4" />
        )}
      </button>

      {open && (
        <div className="px-3.5 pb-3.5 pt-1 space-y-2.5 border-t border-[#E5DDD0]">
          <p className="text-[11px] text-[#586357]">
            Testing on desktop? Simulate walking toward today&apos;s spot to test
            the hot/cold radar and GPS proximity check.
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={stepCloser}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-[#D8CFC0] text-xs font-medium text-[#1C231C] hover:border-[#2D5A3D]"
            >
              <Footprints className="w-3.5 h-3.5 text-[#2D5A3D]" />
              Walk Closer
            </button>
            <button
              type="button"
              onClick={teleportToSpot}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#2D5A3D] text-xs font-medium text-[#FAF7F2] hover:bg-[#234830]"
            >
              <LocateFixed className="w-3.5 h-3.5" />
              Arrive at Spot (~15m)
            </button>
            {isSimulated && (
              <button
                type="button"
                onClick={() => onToggleSimulated(false)}
                className="px-2.5 py-1.5 rounded-xl text-xs text-[#586357] hover:text-[#1C231C] underline"
              >
                Use Real GPS
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
