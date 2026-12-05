import { Coords } from "./types";

const EARTH_RADIUS_M = 6371000;

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

function toDeg(rad: number): number {
  return (rad * 180) / Math.PI;
}

/** Haversine distance in meters between two lat/lng points */
export function haversineMeters(a: Coords, b: Coords): number {
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);

  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat + Math.cos(lat1) * Math.cos(lat2) * sinLng * sinLng;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Move from origin by distanceMeters along bearingDeg (0 = North, 90 = East) */
export function destinationPoint(
  origin: Coords,
  distanceMeters: number,
  bearingDeg: number
): Coords {
  const angDist = distanceMeters / EARTH_RADIUS_M;
  const bearing = toRad(bearingDeg);
  const lat1 = toRad(origin.lat);
  const lng1 = toRad(origin.lng);

  const lat2 = Math.asin(
    Math.sin(lat1) * Math.cos(angDist) +
      Math.cos(lat1) * Math.sin(angDist) * Math.cos(bearing)
  );
  const lng2 =
    lng1 +
    Math.atan2(
      Math.sin(bearing) * Math.sin(angDist) * Math.cos(lat1),
      Math.cos(angDist) - Math.sin(lat1) * Math.sin(lat2)
    );

  return {
    lat: toDeg(lat2),
    lng: ((toDeg(lng2) + 540) % 360) - 180,
  };
}

/** Bearing in degrees (0-360) from point a to point b */
export function bearingDegrees(a: Coords, b: Coords): number {
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const dLng = toRad(b.lng - a.lng);
  const y = Math.sin(dLng) * Math.cos(lat2);
  const x =
    Math.cos(lat1) * Math.sin(lat2) -
    Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);
  return (toDeg(Math.atan2(y, x)) + 360) % 360;
}

/** Uniformly sample a random point inside an annulus [minMeters, maxMeters] */
export function randomPointInAnnulus(
  origin: Coords,
  minMeters: number,
  maxMeters: number
): Coords {
  const u = Math.random();
  const minSq = minMeters * minMeters;
  const maxSq = maxMeters * maxMeters;
  const dist = Math.sqrt(u * (maxSq - minSq) + minSq);
  const bearing = Math.random() * 360;
  return destinationPoint(origin, dist, bearing);
}

/** Jitter a rough zone center so the true target lies somewhere inside the circle (not dead center) */
export function jitterRoughZone(
  target: Coords,
  zoneRadiusMeters: number
): Coords {
  const offset = zoneRadiusMeters * (0.25 + Math.random() * 0.45);
  const bearing = Math.random() * 360;
  return destinationPoint(target, offset, bearing);
}

export interface RadarState {
  label: string;
  sublabel: string;
  tone: "freezing" | "cold" | "cool" | "warm" | "hot" | "arrived";
  percent: number; // 0..100 warmth meter
}

export function getRadarState(
  distanceMeters: number,
  initialDistanceMeters: number
): RadarState {
  if (distanceMeters <= 75) {
    return {
      label: "Right Here!",
      sublabel: "Look around and line up the Street View angle.",
      tone: "arrived",
      percent: 100,
    };
  }
  if (distanceMeters <= 160) {
    return {
      label: "Red Hot",
      sublabel: "You're practically on top of it — scan the street!",
      tone: "hot",
      percent: 88,
    };
  }
  if (distanceMeters <= 350) {
    return {
      label: "Getting Warm",
      sublabel: "Inside the neighborhood zone. Keep your eyes peeled.",
      tone: "warm",
      percent: 70,
    };
  }
  if (distanceMeters <= 750) {
    return {
      label: "Cool",
      sublabel: "Making progress — head toward the green zone.",
      tone: "cool",
      percent: 48,
    };
  }
  if (distanceMeters <= Math.max(1400, initialDistanceMeters * 0.85)) {
    return {
      label: "Chilly",
      sublabel: "Enjoy the stroll — you've got some ground to cover.",
      tone: "cold",
      percent: 28,
    };
  }
  return {
    label: "Freezing",
    sublabel: "Far from the spot — start heading toward the zone!",
    tone: "freezing",
    percent: 12,
  };
}

export function formatDistance(meters: number): string {
  if (meters < 1000) {
    return `${Math.round(meters)} m`;
  }
  return `${(meters / 1000).toFixed(2)} km`;
}

export function getLocalDateString(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}
