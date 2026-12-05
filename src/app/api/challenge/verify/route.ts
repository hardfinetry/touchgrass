import { NextRequest, NextResponse } from "next/server";
import { Coords, VerifyPhotoResponse } from "@/lib/types";
import { haversineMeters } from "@/lib/geo";
import { isGeminiConfigured, verifyPhotoWithGemini } from "@/lib/gemini";

const PROXIMITY_LIMIT_M = 100;
const RELAXED_PROXIMITY_LIMIT_M = 150;

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      streetViewUrl?: string;
      userPhotoDataUrl?: string;
      targetLat?: number;
      targetLng?: number;
      browserGps?: Coords | null;
      exifGps?: Coords | null;
      isDemoWalk?: boolean;
    };

    if (
      !body.streetViewUrl ||
      !body.userPhotoDataUrl ||
      typeof body.targetLat !== "number" ||
      typeof body.targetLng !== "number"
    ) {
      return NextResponse.json(
        { error: "Missing photo or target coordinates." },
        { status: 400 }
      );
    }

    const target: Coords = { lat: body.targetLat, lng: body.targetLng };

    // Determine best available GPS (browser GPS primary, EXIF GPS fallback)
    let gpsSource: "browser" | "exif" | "none" = "none";
    let distanceMeters: number | null = null;
    let accuracy = 25;

    const browserDist = body.browserGps
      ? haversineMeters(body.browserGps, target)
      : null;
    const exifDist = body.exifGps
      ? haversineMeters(body.exifGps, target)
      : null;

    if (browserDist !== null && exifDist !== null) {
      // Prefer whichever is closer (handles uploading later from camera roll while at home)
      if (exifDist < browserDist) {
        distanceMeters = Math.round(exifDist);
        gpsSource = "exif";
      } else {
        distanceMeters = Math.round(browserDist);
        gpsSource = "browser";
        accuracy = body.browserGps?.accuracy ?? 25;
      }
    } else if (browserDist !== null) {
      distanceMeters = Math.round(browserDist);
      gpsSource = "browser";
      accuracy = body.browserGps?.accuracy ?? 25;
    } else if (exifDist !== null) {
      distanceMeters = Math.round(exifDist);
      gpsSource = "exif";
    }

    const limit =
      accuracy > 60 ? RELAXED_PROXIMITY_LIMIT_M : PROXIMITY_LIMIT_M;
    const proximityPassed =
      distanceMeters !== null ? distanceMeters <= limit : false;

    const demoMode = Boolean(body.isDemoWalk) || !isGeminiConfigured();

    // If they are clearly too far away, tell them before spending a Vision call
    if (!proximityPassed) {
      const payload: VerifyPhotoResponse = {
        verified: false,
        score: 0,
        feedback:
          distanceMeters !== null
            ? `You're still about ${distanceMeters}m away from the spot. Walk a bit closer (within ${PROXIMITY_LIMIT_M}m) and snap the photo again!`
            : "We couldn't read your GPS location or photo EXIF GPS. Enable location services to verify your arrival.",
        distanceMeters,
        gpsSource,
        proximityPassed: false,
        demoMode,
      };
      return NextResponse.json(payload);
    }

    // Run Gemini Vision angle comparison (or Demo fallback)
    const vision = demoMode
      ? {
          match: true,
          score: 84 + Math.floor(Math.random() * 13),
          feedback:
            "Spot on! Great framing and outdoor light — you've officially touched grass today.",
        }
      : await verifyPhotoWithGemini(body.streetViewUrl, body.userPhotoDataUrl);

    const payload: VerifyPhotoResponse = {
      verified: proximityPassed && vision.match,
      score: vision.score,
      feedback: vision.feedback,
      distanceMeters,
      gpsSource,
      proximityPassed: true,
      demoMode,
    };

    return NextResponse.json(payload);
  } catch (err) {
    console.error("Verify photo error:", err);
    return NextResponse.json(
      { error: "Failed to verify photo." },
      { status: 500 }
    );
  }
}
