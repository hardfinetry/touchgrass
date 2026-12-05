"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { MapPin } from "lucide-react";
import { DIFFICULTY_CONFIG, WalkRecord } from "@/lib/types";
import { getAllWalksLocal } from "@/lib/storage";
import { formatDistance } from "@/lib/geo";
import { ExploredMap } from "@/components/ExploredMap";

export default function ExploredMapPage() {
  const [completed, setCompleted] = useState<WalkRecord[]>([]);
  const [selected, setSelected] = useState<WalkRecord | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const all = await getAllWalksLocal();
        const done = all.filter((w) => w.status === "completed");
        setCompleted(done);
        setSelected((prev) => prev ?? done[0] ?? null);
      } finally {
        setLoading(false);
      }
    };
    load();
    window.addEventListener("touchgrass:walks-updated", load);
    return () => window.removeEventListener("touchgrass:walks-updated", load);
  }, []);

  return (
    <section className="space-y-5">
      <div className="space-y-1">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#2D5A3D]">
          Explored Neighborhood
        </p>
        <h1 className="font-editorial text-3xl font-semibold text-[#1C231C]">
          Places you&apos;ve walked
        </h1>
        <p className="text-sm text-[#586357]">
          Every completed Street View spot drops a permanent pin on your map.
        </p>
      </div>

      {loading ? (
        <div className="py-12 text-center text-sm text-[#586357]">
          Loading explored map…
        </div>
      ) : (
        <>
          <ExploredMap
            walks={completed}
            selectedId={selected?.id ?? null}
            onSelect={(walk) => setSelected(walk)}
          />

          {completed.length === 0 ? (
            <div className="p-6 rounded-2xl bg-white border border-[#E5DDD0] text-center space-y-2.5">
              <MapPin className="w-6 h-6 mx-auto text-[#2D5A3D]" />
              <p className="text-sm text-[#586357]">
                No pins yet — complete today&apos;s walk to plant your first
                flag!
              </p>
              <Link
                href="/"
                className="inline-block px-4 py-2 rounded-xl bg-[#2D5A3D] text-[#FAF7F2] text-xs font-semibold"
              >
                Go to Today&apos;s Walk
              </Link>
            </div>
          ) : (
            selected && (
              <div className="p-4 rounded-2xl bg-white border border-[#E5DDD0] shadow-xs space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-semibold text-sm text-[#1C231C]">
                      {selected.date}
                    </div>
                    <div className="text-xs text-[#586357]">
                      {DIFFICULTY_CONFIG[selected.difficulty].label} ·{" "}
                      {formatDistance(selected.distance_walked_m ?? 0)}
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-[#E5EFE8] text-[#2D5A3D] text-xs font-bold">
                    {selected.similarity_score ?? 0}% match
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div className="aspect-[4/3] rounded-xl overflow-hidden bg-[#EAE5DA] border border-[#E5DDD0]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={selected.streetview_url}
                      alt="Street View spot"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="aspect-[4/3] rounded-xl overflow-hidden bg-[#EAE5DA] border border-[#E5DDD0]">
                    {selected.user_photo_url && (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={selected.user_photo_url}
                        alt="Your photo"
                        className="w-full h-full object-cover"
                      />
                    )}
                  </div>
                </div>
              </div>
            )
          )}
        </>
      )}
    </section>
  );
}
