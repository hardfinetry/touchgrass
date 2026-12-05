"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Flame, Trophy, Footprints, Compass } from "lucide-react";
import { DIFFICULTY_CONFIG, WalkRecord } from "@/lib/types";
import { calculateStreak, getAllWalksLocal } from "@/lib/storage";
import { formatDistance } from "@/lib/geo";
import { ShareCard } from "@/components/ShareCard";

export default function JournalPage() {
  const [walks, setWalks] = useState<WalkRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const all = await getAllWalksLocal();
        setWalks(all);
      } finally {
        setLoading(false);
      }
    };
    load();
    window.addEventListener("touchgrass:walks-updated", load);
    return () => window.removeEventListener("touchgrass:walks-updated", load);
  }, []);

  const completed = walks.filter((w) => w.status === "completed");
  const stats = calculateStreak(walks);

  return (
    <section className="space-y-6">
      <div className="space-y-1">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#2D5A3D]">
          Walk Journal
        </p>
        <h1 className="font-editorial text-3xl font-semibold text-[#1C231C]">
          Your outdoor log
        </h1>
      </div>

      {/* Streak & Stats Grid */}
      <div className="grid grid-cols-3 gap-2.5">
        <div className="p-3.5 rounded-2xl bg-white border border-[#E5DDD0] space-y-1">
          <div className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#C8643C]">
            <Flame className="w-3.5 h-3.5" />
            Streak
          </div>
          <div className="font-editorial text-2xl font-semibold text-[#1C231C]">
            {stats.current}d
          </div>
          <div className="text-[10px] text-[#586357]">
            Best: {stats.longest}d
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-white border border-[#E5DDD0] space-y-1">
          <div className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#2D5A3D]">
            <Trophy className="w-3.5 h-3.5" />
            Spots
          </div>
          <div className="font-editorial text-2xl font-semibold text-[#1C231C]">
            {stats.totalCompleted}
          </div>
          <div className="text-[10px] text-[#586357]">Completed</div>
        </div>

        <div className="p-3.5 rounded-2xl bg-white border border-[#E5DDD0] space-y-1">
          <div className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#586357]">
            <Footprints className="w-3.5 h-3.5" />
            Walked
          </div>
          <div className="font-editorial text-2xl font-semibold text-[#1C231C]">
            {formatDistance(stats.totalMeters)}
          </div>
          <div className="text-[10px] text-[#586357]">Total</div>
        </div>
      </div>

      {loading ? (
        <div className="py-12 text-center text-sm text-[#586357]">
          Loading your journal…
        </div>
      ) : completed.length === 0 ? (
        <div className="p-8 rounded-2xl bg-white border border-[#E5DDD0] text-center space-y-3">
          <span className="w-12 h-12 mx-auto rounded-2xl bg-[#E5EFE8] text-[#2D5A3D] flex items-center justify-center">
            <Compass className="w-6 h-6" />
          </span>
          <h2 className="font-editorial text-xl font-semibold text-[#1C231C]">
            No walks logged yet
          </h2>
          <p className="text-sm text-[#586357]">
            Complete today&apos;s Street View walk to start your side-by-side
            photo journal and build a streak.
          </p>
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#2D5A3D] text-[#FAF7F2] text-sm font-semibold hover:bg-[#234830] transition-colors"
          >
            Start Today&apos;s Walk
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {completed.map((walk) => (
            <article
              key={walk.id}
              className="p-4 rounded-2xl bg-white border border-[#E5DDD0] shadow-xs space-y-3.5"
            >
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-semibold text-sm text-[#1C231C]">
                    {walk.date}
                  </div>
                  <div className="text-xs text-[#586357]">
                    {DIFFICULTY_CONFIG[walk.difficulty].label} ·{" "}
                    {formatDistance(walk.distance_walked_m ?? 0)}
                    {walk.used_hint ? " · Pin revealed" : ""}
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-[#E5EFE8] text-[#2D5A3D] text-xs font-bold">
                  {walk.similarity_score ?? 0}% match
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="aspect-square rounded-xl overflow-hidden bg-[#EAE5DA] border border-[#E5DDD0] relative">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={walk.streetview_url}
                    alt="Street View target"
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute bottom-1.5 left-1.5 px-2 py-0.5 rounded bg-[#1C231C]/75 text-[#FAF7F2] text-[10px] font-medium">
                    Street View
                  </span>
                </div>
                <div className="aspect-square rounded-xl overflow-hidden bg-[#EAE5DA] border border-[#E5DDD0] relative">
                  {walk.user_photo_url && (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={walk.user_photo_url}
                      alt="Your recreated shot"
                      className="w-full h-full object-cover"
                    />
                  )}
                  <span className="absolute bottom-1.5 left-1.5 px-2 py-0.5 rounded bg-[#2D5A3D]/85 text-[#FAF7F2] text-[10px] font-medium">
                    Your Shot
                  </span>
                </div>
              </div>

              {walk.ai_feedback && (
                <p className="text-xs text-[#586357] italic leading-relaxed">
                  &ldquo;{walk.ai_feedback}&rdquo;
                </p>
              )}

              <ShareCard walk={walk} streak={stats.current} />
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
