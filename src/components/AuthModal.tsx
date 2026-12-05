"use client";

import React, { useEffect, useRef, useState } from "react";
import { X, Cloud, LogOut, RefreshCw, Check, Mail } from "lucide-react";
import type { User } from "@supabase/supabase-js";
import {
  getSupabaseBrowserClient,
  isSupabaseConfigured,
} from "@/lib/supabase/client";
import { getAllWalksLocal, saveWalkLocal } from "@/lib/storage";
import { WalkRecord } from "@/lib/types";

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
}

export function AuthModal({ open, onClose }: AuthModalProps) {
  const configured = isSupabaseConfigured();
  const [user, setUser] = useState<User | null>(null);
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    closeBtnRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      previousFocusRef.current?.focus();
    };
  }, [open, onClose]);

  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    supabase.auth.getUser().then(({ data }) => {
      setUser(data.user ?? null);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  if (!open) return null;

  const handleMagicLink = async (e: React.FormEvent) => {
    e.preventDefault();
    const supabase = getSupabaseBrowserClient();
    if (!supabase || !email.trim()) return;
    setStatusMsg(null);
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo: window.location.origin },
    });
    if (error) {
      setStatusMsg(error.message);
    } else {
      setSent(true);
    }
  };

  const handleSync = async () => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase || !user) return;
    setSyncing(true);
    setStatusMsg(null);
    try {
      // 1. Push local walks up to Supabase
      const localWalks = await getAllWalksLocal();
      if (localWalks.length > 0) {
        const rows = localWalks.map((w) => ({
          ...w,
          user_id: user.id,
        }));
        const { error: upsertErr } = await supabase
          .from("walks")
          .upsert(rows, { onConflict: "id" });
        if (upsertErr) throw upsertErr;
      }

      // 2. Pull any walks from other devices down to IndexedDB
      const { data: remoteWalks, error: fetchErr } = await supabase
        .from("walks")
        .select("*")
        .eq("user_id", user.id);
      if (fetchErr) throw fetchErr;

      for (const rw of (remoteWalks ?? []) as WalkRecord[]) {
        await saveWalkLocal(rw);
      }

      setStatusMsg(
        `Synced! ${Math.max(localWalks.length, remoteWalks?.length ?? 0)} walk(s) backed up.`
      );
    } catch (err) {
      setStatusMsg(
        err instanceof Error ? err.message : "Could not sync walks right now."
      );
    } finally {
      setSyncing(false);
    }
  };

  const handleSignOut = async () => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    await supabase.auth.signOut();
    setUser(null);
    setStatusMsg("Signed out — your local journal remains on this device.");
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-ink/45 backdrop-blur-xs flex items-end sm:items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-modal-title"
        className="w-full max-w-md rounded-3xl bg-cream border border-border-soft p-6 space-y-4 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Cloud className="w-5 h-5 text-forest" aria-hidden="true" />
            <h2
              id="auth-modal-title"
              className="font-editorial text-xl font-semibold text-ink"
            >
              Account &amp; Sync
            </h2>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="min-w-11 min-h-11 -mr-2 rounded-full text-ink-muted hover:bg-paper flex items-center justify-center transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {!configured ? (
          <div className="space-y-3 text-sm text-[#586357] leading-relaxed">
            <p>
              You&apos;re currently in <strong>Guest Mode</strong> — all of your
              walks, photos, and streaks are saved locally in your browser.
            </p>
            <div className="p-3.5 rounded-xl bg-[#F2ECE1] border border-[#E5DDD0] text-xs space-y-1">
              <p className="font-semibold text-[#1C231C]">
                Want cross-device cloud sync?
              </p>
              <p>
                Add <code className="font-mono">NEXT_PUBLIC_SUPABASE_URL</code>{" "}
                and{" "}
                <code className="font-mono">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>{" "}
                to <code className="font-mono">.env.local</code> and run{" "}
                <code className="font-mono">supabase/schema.sql</code>.
              </p>
            </div>
          </div>
        ) : user ? (
          <div className="space-y-4">
            <div className="p-3.5 rounded-xl bg-white border border-[#E5DDD0] text-xs space-y-0.5">
              <div className="text-[#586357]">Signed in as</div>
              <div className="font-semibold text-[#1C231C] text-sm">
                {user.email}
              </div>
            </div>

            <button
              type="button"
              onClick={handleSync}
              disabled={syncing}
              className="w-full py-3 px-4 rounded-xl bg-[#2D5A3D] hover:bg-[#234830] disabled:opacity-60 text-[#FAF7F2] font-semibold text-sm flex items-center justify-center gap-2"
            >
              <RefreshCw className={`w-4 h-4 ${syncing ? "animate-spin" : ""}`} />
              <span>{syncing ? "Syncing…" : "Sync Journal with Cloud"}</span>
            </button>

            <button
              type="button"
              onClick={handleSignOut}
              className="w-full py-2.5 px-4 rounded-xl bg-white border border-[#E5DDD0] text-xs font-semibold text-[#586357] hover:text-[#1C231C] flex items-center justify-center gap-1.5"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign out
            </button>
          </div>
        ) : sent ? (
          <div className="p-4 rounded-2xl bg-[#E5EFE8] text-[#244A32] text-sm flex items-start gap-2.5">
            <Check className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              Check your inbox! We sent a magic sign-in link to{" "}
              <strong>{email}</strong>.
            </span>
          </div>
        ) : (
          <form onSubmit={handleMagicLink} className="space-y-3">
            <p className="text-xs text-[#586357] leading-relaxed">
              Sign in with a magic email link to back up your walks and streaks
              across devices. Signing in is completely optional.
            </p>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#D8CFC0] text-sm focus:outline-none focus:border-[#2D5A3D]"
            />
            <button
              type="submit"
              className="w-full py-3 px-4 rounded-xl bg-[#2D5A3D] hover:bg-[#234830] text-[#FAF7F2] font-semibold text-sm flex items-center justify-center gap-2"
            >
              <Mail className="w-4 h-4" />
              <span>Send Magic Link</span>
            </button>
          </form>
        )}

        {statusMsg && (
          <p className="text-xs text-[#2D5A3D] font-medium">{statusMsg}</p>
        )}
      </div>
    </div>
  );
}
