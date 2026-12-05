"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Compass, BookOpen, Map as MapIcon, Flame, User, Sprout } from "lucide-react";
import { calculateStreak, getAllWalksLocal } from "@/lib/storage";
import { AuthModal } from "@/components/AuthModal";

interface AppShellProps {
  children: React.ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  const pathname = usePathname();
  const [streak, setStreak] = useState(0);
  const [authOpen, setAuthOpen] = useState(false);

  useEffect(() => {
    const refresh = async () => {
      try {
        const walks = await getAllWalksLocal();
        setStreak(calculateStreak(walks).current);
      } catch {
        // Ignore IDB errors during SSR/incognito
      }
    };
    refresh();
    window.addEventListener("touchgrass:walks-updated", refresh);
    return () => window.removeEventListener("touchgrass:walks-updated", refresh);
  }, []);

  const navItems = [
    { href: "/", label: "Today", icon: Compass },
    { href: "/journal", label: "Journal", icon: BookOpen },
    { href: "/map", label: "Explored", icon: MapIcon },
  ];

  return (
    <div className="min-h-dvh flex flex-col bg-[#FAF7F2] text-[#1C231C]">
      {/* Top Editorial Header */}
      <header className="sticky top-0 z-30 bg-[#FAF7F2]/90 backdrop-blur-md border-b border-[#E5DDD0]">
        <div className="max-w-lg mx-auto px-4 h-14 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 group">
            <span className="w-8 h-8 rounded-xl bg-[#2D5A3D] text-[#FAF7F2] flex items-center justify-center shadow-sm group-hover:bg-[#3F7A54] transition-colors">
              <Sprout className="w-4 h-4" />
            </span>
            <span className="font-editorial text-xl font-semibold tracking-tight text-[#1C231C]">
              TouchGrass
            </span>
          </Link>

          <div className="flex items-center gap-2">
            <Link
              href="/journal"
              className="inline-flex items-center gap-1.5 min-h-10 px-3 py-1.5 rounded-full bg-paper border border-border-soft text-xs font-semibold tabular-nums text-ink hover:bg-forest-soft transition-colors"
              title="Current daily walk streak"
            >
              <Flame
                className={`w-3.5 h-3.5 ${
                  streak > 0 ? "text-terracotta fill-terracotta" : "text-ink-muted"
                }`}
              />
              <span>{streak}d</span>
            </Link>

            <button
              type="button"
              onClick={() => setAuthOpen(true)}
              className="min-w-11 min-h-11 rounded-full bg-white border border-border-soft flex items-center justify-center text-ink-muted hover:text-forest hover:border-forest transition-colors"
              aria-label="Account and cloud sync"
            >
              <User className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-lg w-full mx-auto px-4 pt-5 pb-24">
        {children}
      </main>

      {/* Bottom Mobile Navigation */}
      <nav className="fixed bottom-0 inset-x-0 z-30 bg-[#FAF7F2]/95 backdrop-blur-md border-t border-[#E5DDD0] pb-[env(safe-area-inset-bottom)]">
        <div className="max-w-lg mx-auto px-6 h-16 flex items-center justify-around">
          {navItems.map(({ href, label, icon: Icon }) => {
            const active = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                className={`flex flex-col items-center gap-1 px-4 py-1.5 rounded-xl transition-colors ${
                  active
                    ? "text-[#2D5A3D] font-semibold"
                    : "text-[#586357] hover:text-[#1C231C]"
                }`}
              >
                <Icon className={`w-5 h-5 ${active ? "stroke-[2.25]" : "stroke-[1.75]"}`} />
                <span className="text-[11px] tracking-wide">{label}</span>
              </Link>
            );
          })}
        </div>
      </nav>

      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} />
    </div>
  );
}
