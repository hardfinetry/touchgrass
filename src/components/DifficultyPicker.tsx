"use client";

import React from "react";
import { Footprints, MapPin, Loader2, ChevronRight } from "lucide-react";
import { DIFFICULTY_CONFIG, Difficulty } from "@/lib/types";

interface DifficultyPickerProps {
  loadingDifficulty: Difficulty | null;
  onChoose: (d: Difficulty) => void;
  gpsStatus: "locating" | "ready" | "fallback";
  error?: string | null;
}

const DIFFICULTIES: Difficulty[] = ["short", "medium", "long"];

export function DifficultyPicker({
  loadingDifficulty,
  onChoose,
  gpsStatus,
  error,
}: DifficultyPickerProps) {
  const isBusy = loadingDifficulty !== null;

  return (
    <section className="space-y-6">
      <div className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#2D5A3D]">
          Today&apos;s Walk
        </p>
        <h1 className="font-editorial text-3xl leading-tight font-semibold text-[#1C231C]">
          How far do you want to wander today?
        </h1>
        <p className="text-sm text-[#586357] leading-relaxed">
          Pick a distance and we&apos;ll immediately scout nearby Street View
          spots to pick the most interesting walkable corner.
        </p>
      </div>

      {/* GPS Status Pill */}
      <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#F2ECE1] border border-[#E5DDD0] text-xs text-[#586357]">
        <MapPin className="w-3.5 h-3.5 text-[#2D5A3D]" />
        {gpsStatus === "locating" && <span>Finding your starting location…</span>}
        {gpsStatus === "ready" && <span>GPS locked — ready to scout nearby</span>}
        {gpsStatus === "fallback" && (
          <span>Using Demo starting point (enable GPS anytime)</span>
        )}
      </div>

      {/* Difficulty Action Cards */}
      <div className="grid gap-3">
        {DIFFICULTIES.map((key) => {
          const cfg = DIFFICULTY_CONFIG[key];
          const isThisLoading = loadingDifficulty === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => onChoose(key)}
              disabled={isBusy}
              className={`w-full text-left p-4 rounded-2xl border transition-all flex items-center justify-between active:scale-[0.99] ${
                isThisLoading
                  ? "bg-white border-[#2D5A3D] ring-2 ring-[#2D5A3D]/15 shadow-sm"
                  : "bg-white/85 border-[#E5DDD0] hover:bg-white hover:border-[#2D5A3D] hover:shadow-xs disabled:opacity-55"
              }`}
            >
              <div className="flex items-center gap-3.5">
                <span
                  className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors ${
                    isThisLoading
                      ? "bg-[#2D5A3D] text-[#FAF7F2]"
                      : "bg-[#E5EFE8] text-[#2D5A3D]"
                  }`}
                >
                  {isThisLoading ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <Footprints className="w-5 h-5" />
                  )}
                </span>
                <div>
                  <div className="font-semibold text-[#1C231C] text-base">
                    {cfg.label}
                  </div>
                  <div className="text-xs text-[#586357]">
                    {isThisLoading
                      ? "Scouting nearby Street View spots…"
                      : `${cfg.subtitle} · ${cfg.estMinutes}`}
                  </div>
                </div>
              </div>
              {!isThisLoading && (
                <ChevronRight className="w-5 h-5 text-[#8A9488]" />
              )}
            </button>
          );
        })}
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-[#F9E9E1] border border-[#E7C2B0] text-sm text-[#8F3D1E]">
          {error}
        </div>
      )}
    </section>
  );
}
