export type Difficulty = "short" | "medium" | "long";

export type WalkStatus = "active" | "completed";

export interface Coords {
  lat: number;
  lng: number;
  accuracy?: number;
}

export interface WalkRecord {
  id: string;
  user_id?: string | null;
  date: string; // YYYY-MM-DD local date
  difficulty: Difficulty;
  status: WalkStatus;
  start_lat: number;
  start_lng: number;
  target_lat: number;
  target_lng: number;
  target_heading: number;
  zone_lat: number;
  zone_lng: number;
  zone_radius_m: number;
  streetview_url: string;
  curation_note: string;
  used_hint: boolean;
  is_demo?: boolean;
  user_photo_url?: string;
  similarity_score?: number;
  ai_feedback?: string;
  distance_walked_m?: number;
  completed_at?: string;
  created_at: string;
}

export interface GenerateChallengeResponse {
  walk: WalkRecord;
  demoMode: boolean;
}

export interface VerifyPhotoResponse {
  verified: boolean;
  score: number;
  feedback: string;
  distanceMeters: number | null;
  gpsSource: "browser" | "exif" | "none";
  proximityPassed: boolean;
  demoMode: boolean;
}

export const DIFFICULTY_CONFIG: Record<
  Difficulty,
  {
    label: string;
    subtitle: string;
    minMeters: number;
    maxMeters: number;
    zoneRadiusMeters: number;
    estMinutes: string;
  }
> = {
  short: {
    label: "Short Stroll",
    subtitle: "~500m away",
    minMeters: 300,
    maxMeters: 650,
    zoneRadiusMeters: 120,
    estMinutes: "6–10 min",
  },
  medium: {
    label: "Neighborhood Loop",
    subtitle: "~1.5km away",
    minMeters: 1100,
    maxMeters: 1800,
    zoneRadiusMeters: 170,
    estMinutes: "18–25 min",
  },
  long: {
    label: "Long Ramble",
    subtitle: "~3km away",
    minMeters: 2300,
    maxMeters: 3400,
    zoneRadiusMeters: 220,
    estMinutes: "35–45 min",
  },
};
