"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Sparkles,
  CheckCircle2,
  RotateCcw,
  BookOpen,
  Compass,
  Info,
} from "lucide-react";
import {
  Coords,
  DIFFICULTY_CONFIG,
  Difficulty,
  GenerateChallengeResponse,
  VerifyPhotoResponse,
  WalkRecord,
} from "@/lib/types";
import { formatDistance, getLocalDateString, haversineMeters } from "@/lib/geo";
import {
  calculateStreak,
  deleteWalkLocal,
  getAllWalksLocal,
  getTodayWalkLocal,
  saveWalkLocal,
} from "@/lib/storage";
import { DifficultyPicker } from "@/components/DifficultyPicker";
import { ZoneMap } from "@/components/ZoneMap";
import { WalkRadar } from "@/components/WalkRadar";
import { PhotoSubmitter } from "@/components/PhotoSubmitter";
import { DevGpsControls } from "@/components/DevGpsControls";
import { ShareCard } from "@/components/ShareCard";

// Walkable default starting coordinates (Golden Gate Park / SF) when GPS is unavailable in Demo Mode
const DEMO_DEFAULT_COORDS: Coords = { lat: 37.7694, lng: -122.4862 };

export default function TodayPage() {
  const [loadingInitial, setLoadingInitial] = useState(true);
  const [walk, setWalk] = useState<WalkRecord | null>(null);
  const [streak, setStreak] = useState(0);
  const [loadingDifficulty, setLoadingDifficulty] = useState<Difficulty | null>(
    null
  );
  const [genError, setGenError] = useState<string | null>(null);

  const hasGeolocation =
    typeof navigator !== "undefined" && "geolocation" in navigator;

  // Live or simulated GPS
  const [gpsStatus, setGpsStatus] = useState<"locating" | "ready" | "fallback">(
    hasGeolocation ? "locating" : "fallback"
  );
  const [realCoords, setRealCoords] = useState<Coords | null>(
    hasGeolocation ? null : DEMO_DEFAULT_COORDS
  );
  const [simEnabled, setSimEnabled] = useState(false);
  const [simCoords, setSimCoords] = useState<Coords | null>(null);

  const activeCoords = simEnabled && simCoords ? simCoords : realCoords;

  // Load today's walk from IndexedDB
  useEffect(() => {
    async function hydrate() {
      try {
        const [todayWalk, allWalks] = await Promise.all([
          getTodayWalkLocal(),
          getAllWalksLocal(),
        ]);
        setWalk(todayWalk);
        setStreak(calculateStreak(allWalks).current);
      } finally {
        setLoadingInitial(false);
      }
    }
    hydrate();
  }, []);

  // Watch browser geolocation
  useEffect(() => {
    if (!hasGeolocation) return;

    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        setRealCoords({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
        });
        setGpsStatus("ready");
      },
      () => {
        // Fallback so Demo Mode works smoothly on desktop without GPS permission
        setRealCoords((prev) => prev ?? DEMO_DEFAULT_COORDS);
        setGpsStatus("fallback");
      },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 10000 }
    );

    return () => navigator.geolocation.clearWatch(watchId);
  }, [hasGeolocation]);

  const handleGenerate = async (chosenDifficulty: Difficulty) => {
    setLoadingDifficulty(chosenDifficulty);
    setGenError(null);
    const origin = activeCoords ?? DEMO_DEFAULT_COORDS;

    try {
      const res = await fetch("/api/challenge/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lat: origin.lat,
          lng: origin.lng,
          difficulty: chosenDifficulty,
          date: getLocalDateString(),
        }),
      });

      const data = (await res.json()) as GenerateChallengeResponse & {
        error?: string;
      };
      if (!res.ok) {
        setGenError(data.error || "Could not generate today's walk.");
        return;
      }

      await saveWalkLocal(data.walk);
      setWalk(data.walk);
    } catch {
      setGenError("Network error while generating your walk.");
    } finally {
      setLoadingDifficulty(null);
    }
  };

  const handleRevealHint = async () => {
    if (!walk || walk.used_hint) return;
    const updated: WalkRecord = { ...walk, used_hint: true };
    setWalk(updated);
    await saveWalkLocal(updated);
    fetch("/api/challenge/reveal", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ walkId: walk.id }),
    }).catch(() => {});
  };

  const handleVerified = async (
    result: VerifyPhotoResponse,
    photoDataUrl: string
  ) => {
    if (!walk) return;
    const updated: WalkRecord = {
      ...walk,
      status: "completed",
      user_photo_url: photoDataUrl,
      similarity_score: result.score,
      ai_feedback: result.feedback,
      completed_at: new Date().toISOString(),
    };
    await saveWalkLocal(updated);
    setWalk(updated);
    const allWalks = await getAllWalksLocal();
    setStreak(calculateStreak(allWalks).current);
  };

  const handleResetToday = async () => {
    if (!walk) return;
    await deleteWalkLocal(walk.id);
    setWalk(null);
    setSimEnabled(false);
    setSimCoords(null);
  };

  if (loadingInitial) {
    return (
      <div className="py-20 text-center text-sm text-[#586357]">
        Loading today&apos;s walk…
      </div>
    );
  }

  // State 1: Pick difficulty & instantly generate today's spot
  if (!walk) {
    return (
      <DifficultyPicker
        loadingDifficulty={loadingDifficulty}
        onChoose={handleGenerate}
        gpsStatus={gpsStatus}
        error={genError}
      />
    );
  }

  const targetCoords: Coords = { lat: walk.target_lat, lng: walk.target_lng };
  const liveDistance = activeCoords
    ? haversineMeters(activeCoords, targetCoords)
    : null;
  const initialDistance =
    walk.distance_walked_m ??
    haversineMeters({ lat: walk.start_lat, lng: walk.start_lng }, targetCoords);

  // State 3: Completed celebratory view
  if (walk.status === "completed") {
    return (
      <section className="space-y-5">
        <div className="p-5 rounded-2xl bg-[#2D5A3D] text-[#FAF7F2] space-y-2 shadow-sm">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/15 text-xs font-semibold">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Today&apos;s Walk Complete</span>
          </div>
          <h1 className="font-editorial text-2xl font-semibold">
            You touched grass today!
          </h1>
          <p className="text-sm text-[#E5EFE8] leading-relaxed">
            {walk.ai_feedback}
          </p>
        </div>

        {/* Side-by-side comparison */}
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <div className="aspect-square rounded-2xl overflow-hidden border border-[#E5DDD0] bg-[#EAE5DA]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={walk.streetview_url}
                alt="Street View target"
                className="w-full h-full object-cover"
              />
            </div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#586357] text-center">
              Street View Target
            </p>
          </div>
          <div className="space-y-1.5">
            <div className="aspect-square rounded-2xl overflow-hidden border border-[#E5DDD0] bg-[#EAE5DA]">
              {walk.user_photo_url && (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={walk.user_photo_url}
                  alt="Your recreated photo"
                  className="w-full h-full object-cover"
                />
              )}
            </div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#2D5A3D] text-center">
              Your Real Shot
            </p>
          </div>
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-3 gap-2.5">
          <div className="p-3 rounded-2xl bg-white border border-border-soft text-center">
            <div className="text-xs font-semibold text-ink-muted">
              Match
            </div>
            <div className="font-editorial text-2xl font-semibold tabular-nums text-forest">
              {walk.similarity_score ?? 0}%
            </div>
          </div>
          <div className="p-3 rounded-2xl bg-white border border-border-soft text-center">
            <div className="text-xs font-semibold text-ink-muted">
              Distance
            </div>
            <div className="font-editorial text-2xl font-semibold tabular-nums text-ink">
              {formatDistance(walk.distance_walked_m ?? 0)}
            </div>
          </div>
          <div className="p-3 rounded-2xl bg-white border border-border-soft text-center">
            <div className="text-xs font-semibold text-ink-muted">
              Streak
            </div>
            <div className="font-editorial text-2xl font-semibold tabular-nums text-terracotta-text">
              {streak}d
            </div>
          </div>
        </div>

        <ShareCard walk={walk} streak={streak} />

        <div className="flex items-center justify-between pt-2">
          <Link
            href="/journal"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2D5A3D] hover:underline"
          >
            <BookOpen className="w-3.5 h-3.5" />
            View Walk Journal
          </Link>
          <button
            type="button"
            onClick={handleResetToday}
            className="inline-flex items-center gap-1 text-xs text-[#586357] hover:text-[#1C231C]"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Try another walk
          </button>
        </div>
      </section>
    );
  }

  // State 2: Active Hunt
  return (
    <section className="space-y-4">
      <div className="flex items-start justify-between gap-2">
        <div className="space-y-0.5">
          <h1 className="font-editorial text-2xl font-semibold text-balance text-ink">
            Find this spot &amp; match the shot
          </h1>
          <p className="text-xs font-medium text-forest inline-flex items-center gap-1">
            <Compass className="w-3.5 h-3.5" aria-hidden="true" />
            {DIFFICULTY_CONFIG[walk.difficulty].label}
          </p>
        </div>
        <button
          type="button"
          onClick={handleResetToday}
          className="min-w-11 min-h-11 -mr-1.5 rounded-xl text-ink-muted hover:bg-paper hover:text-ink flex items-center justify-center transition-colors"
          title="Pick a different distance"
          aria-label="Reset today's challenge"
        >
          <RotateCcw className="w-4 h-4" />
        </button>
      </div>

      {walk.is_demo && (
        <div className="px-3.5 py-2.5 rounded-xl bg-[#E5EFE8] border border-[#C6DFCD] text-xs text-[#244A32] flex items-start gap-2">
          <Info className="w-4 h-4 shrink-0 mt-0.5" />
          <span>
            <strong>Demo Mode active</strong> (add{" "}
            <code className="font-mono text-[11px]">GOOGLE_MAPS_API_KEY</code>{" "}
            &amp; <code className="font-mono text-[11px]">GEMINI_API_KEY</code>{" "}
            in <code className="font-mono text-[11px]">.env.local</code> for
            live Street View). Use the GPS Simulator below to test from your
            desk.
          </span>
        </div>
      )}

      {/* Target Street View Card */}
      <div className="rounded-2xl overflow-hidden bg-white border border-[#E5DDD0] shadow-xs">
        <div className="aspect-[4/3] w-full bg-[#EAE5DA] relative">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={walk.streetview_url}
            alt="Daily Street View target"
            className="w-full h-full object-cover"
          />
          <span className="absolute bottom-3 left-3 px-2.5 py-1 rounded-full bg-[#1C231C]/75 text-[#FAF7F2] text-[11px] font-medium backdrop-blur-xs">
            Heading {Math.round(walk.target_heading)}°
          </span>
        </div>
        <div className="p-3.5 flex items-start gap-2.5">
          <Sparkles className="w-4 h-4 text-[#2D5A3D] shrink-0 mt-0.5" />
          <p className="text-xs text-[#586357] leading-relaxed">
            {walk.curation_note}
          </p>
        </div>
      </div>

      {/* Hot/Cold Radar */}
      <WalkRadar
        distanceMeters={liveDistance}
        initialDistanceMeters={initialDistance}
        usedHint={walk.used_hint}
        onRevealHint={handleRevealHint}
      />

      {/* Leaflet Rough Zone Map */}
      <ZoneMap
        zoneCenter={{ lat: walk.zone_lat, lng: walk.zone_lng }}
        zoneRadiusMeters={walk.zone_radius_m}
        userCoords={activeCoords}
        revealedTarget={walk.used_hint ? targetCoords : null}
      />

      {/* Photo Submission & Verification */}
      <PhotoSubmitter
        walk={walk}
        browserGps={activeCoords}
        onVerified={handleVerified}
      />

      {/* Dev / Demo GPS Simulator */}
      <DevGpsControls
        currentCoords={activeCoords ?? DEMO_DEFAULT_COORDS}
        targetCoords={targetCoords}
        isSimulated={simEnabled}
        onToggleSimulated={(enabled) => {
          setSimEnabled(enabled);
          if (enabled && !simCoords) {
            setSimCoords(realCoords ?? DEMO_DEFAULT_COORDS);
          }
        }}
        onUpdateCoords={(coords) => setSimCoords(coords)}
      />
    </section>
  );
}
