"use client";

import React, { useRef, useState } from "react";
import { Camera, Upload, Loader2, CheckCircle2, AlertCircle } from "lucide-react";
import { Coords, VerifyPhotoResponse, WalkRecord } from "@/lib/types";

interface PhotoSubmitterProps {
  walk: WalkRecord;
  browserGps: Coords | null;
  onVerified: (result: VerifyPhotoResponse, photoDataUrl: string) => void;
}

/** Resize an image file client-side to max 1024px JPEG for fast upload & compact IndexedDB storage */
async function compressImageFile(file: File, maxDim = 1024): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const width = Math.round(img.width * scale);
        const height = Math.round(img.height * scale);
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Canvas not available"));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", 0.82));
      };
      img.onerror = () => reject(new Error("Could not decode image"));
      img.src = reader.result as string;
    };
    reader.onerror = () => reject(new Error("Could not read file"));
    reader.readAsDataURL(file);
  });
}

export function PhotoSubmitter({
  walk,
  browserGps,
  onVerified,
}: PhotoSubmitterProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [exifGps, setExifGps] = useState<Coords | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [lastAttempt, setLastAttempt] = useState<VerifyPhotoResponse | null>(
    null
  );
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setLastAttempt(null);

    try {
      // Attempt EXIF GPS extraction before compressing (fallback for camera roll uploads)
      try {
        const exifr = await import("exifr");
        const gps = await exifr.gps(file);
        if (
          gps &&
          typeof gps.latitude === "number" &&
          typeof gps.longitude === "number"
        ) {
          setExifGps({ lat: gps.latitude, lng: gps.longitude });
        } else {
          setExifGps(null);
        }
      } catch {
        setExifGps(null);
      }

      const compressed = await compressImageFile(file);
      setPreviewUrl(compressed);
    } catch {
      setError("Could not process that image. Please try another photo.");
    }
  };

  const handleSubmit = async () => {
    if (!previewUrl) return;
    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch("/api/challenge/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          streetViewUrl: walk.streetview_url,
          userPhotoDataUrl: previewUrl,
          targetLat: walk.target_lat,
          targetLng: walk.target_lng,
          browserGps,
          exifGps,
          isDemoWalk: walk.is_demo,
        }),
      });

      const data = (await res.json()) as VerifyPhotoResponse & {
        error?: string;
      };
      if (!res.ok) {
        setError(data.error || "Verification failed. Please try again.");
        return;
      }

      setLastAttempt(data);
      if (data.verified) {
        onVerified(data, previewUrl);
      }
    } catch {
      setError("Network error while verifying photo. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="p-4 rounded-2xl bg-white border border-[#E5DDD0] shadow-xs space-y-3.5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-semibold text-[#1C231C] text-base">
            Recreate the Angle
          </h2>
          <p className="text-xs text-[#586357]">
            Once you&apos;re there, snap a photo matching the Street View shot.
          </p>
        </div>
        {exifGps && (
          <span className="px-2 py-0.5 rounded-full bg-[#E5EFE8] text-[#2D5A3D] text-[10px] font-semibold">
            EXIF GPS found
          </span>
        )}
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleFileChange}
        className="hidden"
      />

      {!previewUrl ? (
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="w-full py-6 px-4 rounded-xl border-2 border-dashed border-[#D6CEC0] bg-[#FAF7F2] hover:border-[#2D5A3D] hover:bg-[#E5EFE8]/40 transition-colors flex flex-col items-center justify-center gap-2 text-[#2D5A3D]"
        >
          <span className="w-11 h-11 rounded-full bg-[#E5EFE8] flex items-center justify-center">
            <Camera className="w-5 h-5" />
          </span>
          <span className="text-sm font-semibold">
            Take or Upload Your Photo
          </span>
          <span className="text-xs text-[#586357]">
            Uses live GPS (or photo EXIF GPS if uploaded later)
          </span>
        </button>
      ) : (
        <div className="space-y-3">
          <div className="relative rounded-xl overflow-hidden border border-[#E5DDD0] aspect-[4/3] bg-[#EAE5DA]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={previewUrl}
              alt="Your recreation preview"
              className="w-full h-full object-cover"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="absolute bottom-2.5 right-2.5 px-3 py-1.5 rounded-full bg-[#1C231C]/80 text-[#FAF7F2] text-xs font-medium backdrop-blur-xs hover:bg-[#1C231C] inline-flex items-center gap-1.5"
            >
              <Upload className="w-3.5 h-3.5" />
              Retake
            </button>
          </div>

          <button
            type="button"
            onClick={handleSubmit}
            disabled={submitting}
            className="w-full py-3 px-4 rounded-xl bg-[#2D5A3D] hover:bg-[#234830] disabled:opacity-60 text-[#FAF7F2] font-semibold text-sm shadow-xs transition-all flex items-center justify-center gap-2"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Checking location &amp; angle…</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="w-4 h-4" />
                <span>Verify My Shot</span>
              </>
            )}
          </button>
        </div>
      )}

      {error && (
        <div className="p-3 rounded-xl bg-[#F9E9E1] border border-[#E7C2B0] text-xs text-[#8F3D1E] flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {lastAttempt && !lastAttempt.verified && (
        <div className="p-3.5 rounded-xl bg-[#FBF0DA] border border-[#E6CE9E] text-xs text-[#70490F] space-y-1">
          <div className="font-semibold flex items-center justify-between">
            <span>Not quite a match yet</span>
            {lastAttempt.proximityPassed && (
              <span>Angle score: {lastAttempt.score}/100</span>
            )}
          </div>
          <p className="leading-relaxed">{lastAttempt.feedback}</p>
        </div>
      )}
    </div>
  );
}
