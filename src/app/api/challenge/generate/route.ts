import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import {
  DIFFICULTY_CONFIG,
  Difficulty,
  GenerateChallengeResponse,
  WalkRecord,
} from "@/lib/types";
import {
  getLocalDateString,
  haversineMeters,
  jitterRoughZone,
  randomPointInAnnulus,
} from "@/lib/geo";
import {
  fetchStreetViewDataUrl,
  isStreetViewConfigured,
  sampleStreetViewCandidates,
} from "@/lib/streetview";
import { curateBestSpot, isGeminiConfigured } from "@/lib/gemini";
import { pickRandomDemoSpot } from "@/lib/demo-assets";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      lat?: number;
      lng?: number;
      difficulty?: Difficulty;
      date?: string;
      forceDemo?: boolean;
    };

    const lat = Number(body.lat);
    const lng = Number(body.lng);
    const difficulty: Difficulty =
      body.difficulty && body.difficulty in DIFFICULTY_CONFIG
        ? body.difficulty
        : "short";

    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      return NextResponse.json(
        { error: "Valid starting latitude and longitude are required." },
        { status: 400 }
      );
    }

    const cfg = DIFFICULTY_CONFIG[difficulty];
    const origin = { lat, lng };
    const date = body.date || getLocalDateString();
    const useLiveStreetView = !body.forceDemo && isStreetViewConfigured();

    if (useLiveStreetView) {
      const candidates = await sampleStreetViewCandidates(
        origin,
        cfg.minMeters,
        cfg.maxMeters,
        4
      );

      if (candidates.length > 0) {
        const { bestIndex, curationNote } = await curateBestSpot(candidates);
        const winner = candidates[bestIndex];
        const streetViewUrl = await fetchStreetViewDataUrl(
          winner.panoId,
          winner.heading,
          "640x640"
        );
        const target = { lat: winner.lat, lng: winner.lng };
        const zoneCenter = jitterRoughZone(target, cfg.zoneRadiusMeters);

        const walk: WalkRecord = {
          id: crypto.randomUUID(),
          date,
          difficulty,
          status: "active",
          start_lat: lat,
          start_lng: lng,
          target_lat: target.lat,
          target_lng: target.lng,
          target_heading: winner.heading,
          zone_lat: zoneCenter.lat,
          zone_lng: zoneCenter.lng,
          zone_radius_m: cfg.zoneRadiusMeters,
          streetview_url: streetViewUrl,
          curation_note: curationNote,
          used_hint: false,
          is_demo: !isGeminiConfigured(),
          distance_walked_m: Math.round(haversineMeters(origin, target)),
          created_at: new Date().toISOString(),
        };

        const payload: GenerateChallengeResponse = {
          walk,
          demoMode: false,
        };
        return NextResponse.json(payload);
      }
      // If no panoramas found in a rural area, fall through cleanly to demo or return helpful error
      return NextResponse.json(
        {
          error:
            "No outdoor Google Street View panoramas were found in that radius. Try a longer walk distance or enable Demo Mode.",
        },
        { status: 404 }
      );
    }

    // Built-in Demo Mode fallback (no API keys required)
    const demoSpot = pickRandomDemoSpot();
    const target = randomPointInAnnulus(origin, cfg.minMeters, cfg.maxMeters);
    const zoneCenter = jitterRoughZone(target, cfg.zoneRadiusMeters);

    const walk: WalkRecord = {
      id: crypto.randomUUID(),
      date,
      difficulty,
      status: "active",
      start_lat: lat,
      start_lng: lng,
      target_lat: target.lat,
      target_lng: target.lng,
      target_heading: demoSpot.heading,
      zone_lat: zoneCenter.lat,
      zone_lng: zoneCenter.lng,
      zone_radius_m: cfg.zoneRadiusMeters,
      streetview_url: demoSpot.dataUrl,
      curation_note: demoSpot.curationNote,
      used_hint: false,
      is_demo: true,
      distance_walked_m: Math.round(haversineMeters(origin, target)),
      created_at: new Date().toISOString(),
    };

    const payload: GenerateChallengeResponse = {
      walk,
      demoMode: true,
    };
    return NextResponse.json(payload);
  } catch (err) {
    console.error("Error generating challenge:", err);
    return NextResponse.json(
      { error: "Failed to generate today's walk challenge." },
      { status: 500 }
    );
  }
}
