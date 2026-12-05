"use client";

import React from "react";
import { Flame, Eye, Navigation } from "lucide-react";
import { formatDistance, getRadarState } from "@/lib/geo";

interface WalkRadarProps {
  distanceMeters: number | null;
  initialDistanceMeters: number;
  usedHint: boolean;
  onRevealHint: () => void;
}

const TONE_STYLES = {
  freezing: {
    badge: "bg-[#E7EFF4] text-[#2F5B78]",
    bar: "bg-[#5B8FB0]",
  },
  cold: {
    badge: "bg-[#E7F0EE] text-[#2E645C]",
    bar: "bg-[#4D8F85]",
  },
  cool: {
    badge: "bg-[#E5EFE8] text-[#2D5A3D]",
    bar: "bg-[#3F7A54]",
  },
  warm: {
    badge: "bg-[#FBF0DA] text-[#9A6316]",
    bar: "bg-[#D99636]",
  },
  hot: {
    badge: "bg-[#F9E9E1] text-[#A84822]",
    bar: "bg-[#C8643C]",
  },
  arrived: {
    badge: "bg-[#2D5A3D] text-[#FAF7F2]",
    bar: "bg-[#2D5A3D]",
  },
};

export function WalkRadar({
  distanceMeters,
  initialDistanceMeters,
  usedHint,
  onRevealHint,
}: WalkRadarProps) {
  const radar =
    distanceMeters !== null
      ? getRadarState(distanceMeters, initialDistanceMeters)
      : null;

  const styles = radar ? TONE_STYLES[radar.tone] : TONE_STYLES.cool;

  return (
    <div className="p-4 rounded-2xl bg-white border border-[#E5DDD0] shadow-xs space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${styles.badge}`}
          >
            <Flame className="w-3.5 h-3.5" />
            {radar ? radar.label : "Locating…"}
          </span>
          {distanceMeters !== null && (
            <span className="text-xs font-medium text-[#586357] inline-flex items-center gap-1">
              <Navigation className="w-3 h-3" />
              ~{formatDistance(distanceMeters)} away
            </span>
          )}
        </div>

        {!usedHint ? (
          <button
            type="button"
            onClick={onRevealHint}
            className="inline-flex items-center gap-1.5 min-h-11 px-3 -mr-2 rounded-xl text-xs font-semibold text-ink-muted hover:text-terracotta-text hover:bg-paper transition-colors"
          >
            <Eye className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reveal pin</span>
          </button>
        ) : (
          <span className="text-xs font-semibold text-terracotta-text">
            Pin revealed
          </span>
        )}
      </div>

      {/* Warmth Meter */}
      <div className="w-full h-2 rounded-full bg-[#F2ECE1] overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-500 ${styles.bar}`}
          style={{ width: `${radar ? radar.percent : 15}%` }}
        />
      </div>

      <p className="text-xs text-[#586357] leading-relaxed">
        {radar
          ? radar.sublabel
          : "Waiting for your phone's GPS signal to measure distance."}
      </p>
    </div>
  );
}
