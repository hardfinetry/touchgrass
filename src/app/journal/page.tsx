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
        <h1 className="font-editorial text-3xl font-semibold text-balance text-ink">
          Your walk journal
        </h1>
      </div>

      {/* Streak & Stats Grid */}
      <div className="grid grid-cols-3 gap-2.5">
        <div className="p-3.5 rounded-2xl bg-white border border-border-soft space-y-1">
          <div className="inline-flex items-center gap-1 text-xs font-semibold text-terracotta-text">
            <Flame className="w-3.5 h-3.5" aria-hidden="true" />
            Streak
          </div>
          <div className="font-editorial text-2xl font-semibold tabular-nums text-ink">
            {stats.current}d
          </div>
          <div className="text-xs text-ink-muted">
            Best: {stats.longest}d
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-white border border-border-soft space-y-1">
          <div className="inline-flex items-center gap-1 text-xs font-semibold text-forest">
            <Trophy className="w-3.5 h-3.5" />
            Spots
          </div>
          <div className="font-editorial text-2xl font-semibold tabular-nums text-ink">
            {stats.totalCompleted}
          </div>
          <div className="text-xs text-ink-muted">Completed</div>
        </div>

        <div className="p-3.5 rounded-2xl bg-white border border-border-soft space-y-1">
          <div className="inline-flex items-center gap-1 text-xs font-semibold text-ink-muted">
            <Footprints className="w-3.5 h-3.5" />
            Walked
          </div>
          <div className="font-editorial text-2xl font-semibold tabular-nums text-ink">
            {formatDistance(stats.totalMeters)}
          </div>
          <div className="text-xs text-ink-muted">Total</div>
        </div>
      </div>

      {loading ? (
        <div className="py-12 text-center text-sm text-[#586357]">
          Loading your journal…
        </div>
      ) : completed.length === 0 ? (
        <div className="p-6 rounded-2xl bg-white border border-border-soft space-y-3">
          <h2 className="font-editorial text-xl font-semibold text-ink inline-flex items-center gap-2">
            <Compass className="w-5 h-5 text-forest" aria-hidden="true" />
            <span>No walks logged yet</span>
          </h2>
          <p className="text-sm text-ink-muted leading-relaxed">
            Complete today&apos;s Street View walk to start your side-by-side
            photo journal and build a streak.
          </p>
          <Link
            href="/"
            className="inline-flex items-center justify-center min-h-11 px-5 py-2.5 rounded-xl bg-forest text-cream text-sm font-semibold hover:bg-forest-dark transition-colors"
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
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute bottom-1.5 left-1.5 px-2 py-0.5 rounded bg-ink/80 text-cream text-xs font-medium">
                    Street View
                  </span>
                </div>
                <div className="aspect-square rounded-xl overflow-hidden bg-[#EAE5DA] border border-border-soft relative">
                  {walk.user_photo_url && (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={walk.user_photo_url}
                      alt="Your recreated shot"
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover"
                    />
                  )}
                  <span className="absolute bottom-1.5 left-1.5 px-2 py-0.5 rounded bg-forest/90 text-cream text-xs font-medium">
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
