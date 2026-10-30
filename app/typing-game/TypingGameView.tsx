"use client";

import { useEffect, useState } from "react";
import TypingGame from "./TypingGame";

const MOBILE_UA = /Mobile|Android|iPhone|iPad|iPod|Kindle|Fuchsia|Opera Mini|webOS/i;

export default function TypingGameView({ serverMobile }: { serverMobile: boolean }) {
  const [mobile, setMobile] = useState(serverMobile);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    if (typeof window === "undefined") return;
    const viaUA = MOBILE_UA.test(navigator.userAgent);
    let viaPointer = false;
    try {
      viaPointer = window.matchMedia("(pointer: coarse)").matches;
    } catch {}
    setMobile(serverMobile || viaUA || viaPointer);
  }, [serverMobile]);

  if (!mounted) {
    return (
      <main className="flex min-h-screen w-full items-center justify-center bg-slate-950 text-slate-400">
        <div className="flex items-center gap-3 font-mono text-sm">
          <span className="inline-block h-3 w-3 animate-ping rounded-full bg-cyan-400" />
          INITIALIZING CYBERSPACE...
        </div>
      </main>
    );
  }

  if (mobile) {
    return (
      <main className="relative flex min-h-screen min-w-full flex-col items-center justify-center overflow-hidden bg-gradient-to-b from-slate-950 via-black to-slate-950 px-6 text-slate-100">
        {/* Ambient background glow */}
        <div className="absolute inset-0 -z-10 overflow-hidden">
          <div className="absolute left-1/2 top-1/3 -translate-x-1/2 -translate-y-1/2 h-96 w-96 rounded-full bg-amber-500/10 blur-[120px]" />
          <div className="absolute right-1/4 bottom-1/4 h-80 w-80 rounded-full bg-cyan-500/10 blur-[100px]" />
          <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e293b0f_1px,transparent_1px),linear-gradient(to_bottom,#1e293b0f_1px,transparent_1px)] bg-[size:4rem_4rem]" />
        </div>

        <div className="relative z-10 max-w-md text-center">
          <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-2xl border border-amber-500/30 bg-amber-500/10 shadow-[0_0_30px_rgba(245,158,11,0.2)]">
            <span className="text-4xl">⌨️</span>
          </div>

          <div className="inline-block rounded-full border border-amber-400/30 bg-amber-400/10 px-3 py-1 font-mono text-xs uppercase tracking-widest text-amber-300">
            Hardware Gate
          </div>

          <h1 className="mt-4 font-mono text-3xl font-black tracking-tight text-white sm:text-4xl">
            PHYSICAL KEYBOARD <span className="text-amber-400">REQUIRED</span>
          </h1>

          <p className="mt-4 text-sm leading-relaxed text-slate-300">
            CyberType requires tactile mechanical precision, low-latency microsecond key registrations, and physical home-row positioning.
          </p>

          <div className="mt-6 rounded-xl border border-slate-800 bg-slate-900/60 p-4 text-left font-mono text-xs text-slate-400 backdrop-blur-sm">
            <div className="flex items-center gap-2 text-amber-300">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
              <span>Recommended Resolution: &ge; 1024px</span>
            </div>
            <div className="mt-2 flex items-center gap-2 text-cyan-300">
              <span className="h-1.5 w-1.5 rounded-full bg-cyan-400" />
              <span>Features: Web Audio Synthesizer, 60% HUD, Analytics</span>
            </div>
          </div>

          <p className="mt-8 font-mono text-xs text-slate-500">
            Open on your laptop or workstation to experience the game.
          </p>
        </div>
      </main>
    );
  }

  return <TypingGame />;
}
