"use client";

import React from "react";
import { Footprints, MapPin, Sparkles, Loader2 } from "lucide-react";
import { DIFFICULTY_CONFIG, Difficulty } from "@/lib/types";

interface DifficultyPickerProps {
  selected: Difficulty;
  onSelect: (d: Difficulty) => void;
  onGenerate: () => void;
  loading: boolean;
  gpsStatus: "locating" | "ready" | "fallback";
  error?: string | null;
}

const DIFFICULTIES: Difficulty[] = ["short", "medium", "long"];

export function DifficultyPicker({
  selected,
  onSelect,
  onGenerate,
  loading,
  gpsStatus,
  error,
}: DifficultyPickerProps) {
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
          We&apos;ll scout a few nearby Street View spots and pick the most
          interesting walkable corner for you to find and photograph.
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

      {/* Difficulty Cards */}
      <div className="grid gap-3">
        {DIFFICULTIES.map((key) => {
          const cfg = DIFFICULTY_CONFIG[key];
          const isSelected = selected === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => onSelect(key)}
              disabled={loading}
              className={`w-full text-left p-4 rounded-2xl border transition-all flex items-center justify-between ${
                isSelected
                  ? "bg-white border-[#2D5A3D] ring-2 ring-[#2D5A3D]/15 shadow-sm"
                  : "bg-white/70 border-[#E5DDD0] hover:bg-white hover:border-[#C7BEB0]"
              }`}
            >
              <div className="flex items-center gap-3.5">
                <span
                  className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                    isSelected
                      ? "bg-[#2D5A3D] text-[#FAF7F2]"
                      : "bg-[#F2ECE1] text-[#586357]"
                  }`}
                >
                  <Footprints className="w-5 h-5" />
                </span>
                <div>
                  <div className="font-semibold text-[#1C231C] text-base">
                    {cfg.label}
                  </div>
                  <div className="text-xs text-[#586357]">
                    {cfg.subtitle} · {cfg.estMinutes}
                  </div>
                </div>
              </div>
              <span
                className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                  isSelected ? "border-[#2D5A3D]" : "border-[#CFC6B8]"
                }`}
              >
                {isSelected && (
                  <span className="w-2.5 h-2.5 rounded-full bg-[#2D5A3D]" />
                )}
              </span>
            </button>
          );
        })}
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-[#F9E9E1] border border-[#E7C2B0] text-sm text-[#8F3D1E]">
          {error}
        </div>
      )}

      <button
        type="button"
        onClick={onGenerate}
        disabled={loading}
        className="w-full py-3.5 px-5 rounded-2xl bg-[#2D5A3D] hover:bg-[#234830] active:scale-[0.99] disabled:opacity-60 text-[#FAF7F2] font-semibold text-base shadow-sm transition-all flex items-center justify-center gap-2"
      >
        {loading ? (
          <>
            <Loader2 className="w-5 h-5 animate-spin" />
            <span>Scouting nearby spots…</span>
          </>
        ) : (
          <>
            <Sparkles className="w-4 h-4" />
            <span>Generate Today&apos;s Spot</span>
          </>
        )}
      </button>
    </section>
  );
}
