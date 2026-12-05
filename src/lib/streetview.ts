import { Coords } from "./types";
import { randomPointInAnnulus } from "./geo";

export interface StreetViewCandidate {
  panoId: string;
  lat: number;
  lng: number;
  heading: number;
  thumbnailDataUrl: string;
}

export function isStreetViewConfigured(): boolean {
  if (process.env.NEXT_PUBLIC_DEMO_MODE === "true") return false;
  return Boolean(process.env.GOOGLE_MAPS_API_KEY?.trim());
}

/** Query the free Street View Metadata API to check if an official outdoor panorama exists near a point */
async function fetchMetadata(
  point: Coords,
  apiKey: string
): Promise<{ panoId: string; lat: number; lng: number } | null> {
  const url = new URL("https://maps.googleapis.com/maps/api/streetview/metadata");
  url.searchParams.set("location", `${point.lat},${point.lng}`);
  url.searchParams.set("radius", "120");
  url.searchParams.set("source", "outdoor");
  url.searchParams.set("key", apiKey);

  const res = await fetch(url.toString(), { cache: "no-store" });
  if (!res.ok) return null;

  const data = (await res.json()) as {
    status: string;
    pano_id?: string;
    copyright?: string;
    location?: { lat: number; lng: number };
  };

  if (data.status !== "OK" || !data.pano_id || !data.location) {
    return null;
  }

  // Prefer official Google street imagery over random user photospheres
  if (data.copyright && !data.copyright.toLowerCase().includes("google")) {
    return null;
  }

  return {
    panoId: data.pano_id,
    lat: data.location.lat,
    lng: data.location.lng,
  };
}

/** Fetch a Street View Static image server-side and return it as a base64 data URL (keeps API key secret) */
export async function fetchStreetViewDataUrl(
  panoId: string,
  heading: number,
  size: "400x300" | "640x640" = "640x640"
): Promise<string> {
  const apiKey = process.env.GOOGLE_MAPS_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("GOOGLE_MAPS_API_KEY is not configured");
  }

  const url = new URL("https://maps.googleapis.com/maps/api/streetview");
  url.searchParams.set("pano", panoId);
  url.searchParams.set("size", size);
  url.searchParams.set("heading", String(Math.round(heading)));
  url.searchParams.set("pitch", "4");
  url.searchParams.set("fov", "85");
  url.searchParams.set("return_error_code", "true");
  url.searchParams.set("key", apiKey);

  const res = await fetch(url.toString(), { cache: "no-store" });
  if (!res.ok) {
    throw new Error(`Street View Static API failed (${res.status})`);
  }

  const arrayBuffer = await res.arrayBuffer();
  const base64 = Buffer.from(arrayBuffer).toString("base64");
  return `data:image/jpeg;base64,${base64}`;
}

/** Sample 3-5 distinct outdoor Street View candidates within [minMeters, maxMeters] of origin */
export async function sampleStreetViewCandidates(
  origin: Coords,
  minMeters: number,
  maxMeters: number,
  desiredCount = 4
): Promise<StreetViewCandidate[]> {
  const apiKey = process.env.GOOGLE_MAPS_API_KEY?.trim();
  if (!apiKey) return [];

  const seenPanoIds = new Set<string>();
  const metas: Array<{ panoId: string; lat: number; lng: number; heading: number }> = [];

  // Probe up to 14 random points in the annulus in small parallel batches
  for (let batch = 0; batch < 3 && metas.length < desiredCount; batch++) {
    const probes = Array.from({ length: 5 }, () =>
      randomPointInAnnulus(origin, minMeters, maxMeters)
    );
    const results = await Promise.all(probes.map((p) => fetchMetadata(p, apiKey)));

    for (const meta of results) {
      if (!meta || seenPanoIds.has(meta.panoId)) continue;
      seenPanoIds.add(meta.panoId);
      metas.push({
        ...meta,
        heading: Math.floor(Math.random() * 360),
      });
      if (metas.length >= desiredCount) break;
    }
  }

  // Fetch compact 400x300 thumbnails for Gemini curation
  const candidates = await Promise.all(
    metas.map(async (m) => {
      try {
        const thumbnailDataUrl = await fetchStreetViewDataUrl(
          m.panoId,
          m.heading,
          "400x300"
        );
        return { ...m, thumbnailDataUrl };
      } catch {
        return null;
      }
    })
  );

  return candidates.filter((c): c is StreetViewCandidate => c !== null);
}
