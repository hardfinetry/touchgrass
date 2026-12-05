"use client";

import React, { useState } from "react";
import { Share2, Download, Check } from "lucide-react";
import { DIFFICULTY_CONFIG, WalkRecord } from "@/lib/types";
import { formatDistance } from "@/lib/geo";

interface ShareCardProps {
  walk: WalkRecord;
  streak: number;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function drawRoundedCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number
) {
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.clip();

  const imgRatio = img.width / img.height;
  const boxRatio = w / h;
  let drawW = w;
  let drawH = h;
  let drawX = x;
  let drawY = y;

  if (imgRatio > boxRatio) {
    drawW = h * imgRatio;
    drawX = x - (drawW - w) / 2;
  } else {
    drawH = w / imgRatio;
    drawY = y - (drawH - h) / 2;
  }
  ctx.drawImage(img, drawX, drawY, drawW, drawH);
  ctx.restore();
}

export function ShareCard({ walk, streak }: ShareCardProps) {
  const [busy, setBusy] = useState(false);
  const [shared, setShared] = useState(false);

  const renderCardBlob = async (): Promise<Blob> => {
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1080;
    const ctx = canvas.getContext("2d")!;

    // Fresh botanical daylight background
    ctx.fillStyle = "#F4F7F4";
    ctx.fillRect(0, 0, 1080, 1080);

    // Subtle frame
    ctx.strokeStyle = "#D8E2D8";
    ctx.lineWidth = 4;
    ctx.strokeRect(36, 36, 1008, 1008);

    // Brand header
    ctx.fillStyle = "#2D5A3D";
    ctx.font = "600 28px Georgia, serif";
    ctx.fillText("TouchGrass", 72, 106);

    ctx.fillStyle = "#586357";
    ctx.font = "500 24px system-ui, sans-serif";
    ctx.textAlign = "right";
    ctx.fillText(walk.date, 1008, 106);
    ctx.textAlign = "left";

    // Headline
    ctx.fillStyle = "#1C231C";
    ctx.font = "600 44px Georgia, serif";
    ctx.fillText("Touched grass today.", 72, 174);

    // Side-by-side photos
    const refImg = await loadImage(walk.streetview_url);
    drawRoundedCover(ctx, refImg, 72, 224, 452, 480, 28);

    if (walk.user_photo_url) {
      const userImg = await loadImage(walk.user_photo_url);
      drawRoundedCover(ctx, userImg, 556, 224, 452, 480, 28);
    }

    // Photo labels
    ctx.fillStyle = "#586357";
    ctx.font = "600 20px system-ui, sans-serif";
    ctx.fillText("STREET VIEW TARGET", 72, 742);
    ctx.fillText("MY REAL PHOTO", 556, 742);

    // Stat pills row
    const stats = [
      { label: "ANGLE MATCH", value: `${walk.similarity_score ?? 0}%` },
      {
        label: "WALK DISTANCE",
        value: formatDistance(walk.distance_walked_m ?? 0),
      },
      { label: "STREAK", value: `${streak}d` },
      { label: "MODE", value: DIFFICULTY_CONFIG[walk.difficulty].label },
    ];

    stats.forEach((st, idx) => {
      const x = 72 + idx * 240;
      ctx.fillStyle = "#F2ECE1";
      ctx.beginPath();
      ctx.roundRect(x, 790, 220, 128, 22);
      ctx.fill();

      ctx.fillStyle = "#586357";
      ctx.font = "600 16px system-ui, sans-serif";
      ctx.fillText(st.label, x + 22, 834);

      ctx.fillStyle = "#1C231C";
      ctx.font = "700 30px system-ui, sans-serif";
      ctx.fillText(st.value, x + 22, 886);
    });

    // Footer quote
    ctx.fillStyle = "#586357";
    ctx.font = "italic 22px Georgia, serif";
    ctx.fillText(
      (walk.ai_feedback || "Found the spot and matched the shot.").slice(0, 76),
      72,
      988
    );

    return new Promise((resolve, reject) => {
      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error("Blob failed"))),
        "image/png"
      );
    });
  };

  const handleShareOrDownload = async (preferShare: boolean) => {
    setBusy(true);
    try {
      const blob = await renderCardBlob();
      const file = new File([blob], `touchgrass-${walk.date}.png`, {
        type: "image/png",
      });

      if (
        preferShare &&
        typeof navigator !== "undefined" &&
        "share" in navigator &&
        navigator.canShare?.({ files: [file] })
      ) {
        await navigator.share({
          title: `TouchGrass — ${walk.date}`,
          text: `Touched grass today! ${walk.similarity_score ?? 0}% angle match on a ${DIFFICULTY_CONFIG[walk.difficulty].label}.`,
          files: [file],
        });
      } else {
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `touchgrass-${walk.date}.png`;
        a.click();
        URL.revokeObjectURL(url);
      }
      setShared(true);
      setTimeout(() => setShared(false), 2500);
    } catch {
      // User canceled share sheet or canvas error
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex gap-2.5">
      <button
        type="button"
        onClick={() => handleShareOrDownload(true)}
        disabled={busy}
        className="flex-1 py-3 px-4 rounded-xl bg-[#2D5A3D] hover:bg-[#234830] disabled:opacity-60 text-[#FAF7F2] font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
      >
        {shared ? (
          <>
            <Check className="w-4 h-4" />
            <span>Card Ready!</span>
          </>
        ) : (
          <>
            <Share2 className="w-4 h-4" />
            <span>Share Result Card</span>
          </>
        )}
      </button>
      <button
        type="button"
        onClick={() => handleShareOrDownload(false)}
        disabled={busy}
        aria-label="Download result card PNG"
        className="py-3 px-4 rounded-xl bg-white border border-[#E5DDD0] hover:border-[#2D5A3D] text-[#1C231C] flex items-center justify-center transition-colors"
      >
        <Download className="w-4 h-4" />
      </button>
    </div>
  );
}
