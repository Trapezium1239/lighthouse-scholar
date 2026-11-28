import { useState } from "react";
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'The Cyber-Courier: Typing Game | Lighthouse Intel Academy',
  description: 'Precision typing simulator with mechanical audio synthesis, river-stream horizons, and adaptive muscle-memory drills',
};

export default function TypingGameLayout({ children }: { children: React.ReactNode }) {
  // Detect if running on a touch device (small screen or touch-capable)
  const [touchMode, setTouchMode] = useState(
    typeof window !== "undefined" && window.innerWidth < 640
  );

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-slate-800/80 bg-slate-950/90 sticky top-0 z-20">
        <div className="max-w-7xl mx-auto flex items-center justify-between px-6 py-3">
          <div className="flex items-center gap-3">
            <a
              href="/"
              className="flex items-center gap-2 text-cyan-400 hover:text-slate-100 transition-colors"
              aria-label="Back to Academy"
            >
              <Icon name="arrowLeft" className="h-5 w-5" />
              <span className="font-mono text-sm font-bold">Lighthouse Academy</span>
            </a>
            <a
              href="/typing-game-dashboard"
              className="flex items-center gap-2 text-slate-300 hover:text-cyan-400 transition-colors"
              aria-label="Analytics Dashboard"
            >
              <Icon name="dashboard" className="h-5 w-5" />
              <span className="font-mono text-sm">Dashboard</span>
            </a>
            <a
              href="/typing-game/leaderboard"
              className="flex items-center gap-2 text-slate-300 hover:text-cyan-400 transition-colors"
              aria-label="Leaderboard"
            >
              <Icon name="trophy" className="h-5 w-5" />
              <span className="font-mono text-sm">Leaderboard</span>
            </a>
          </div>

          {/* Touch-friendly mode toggle for mobile */}
          {typeof window !== "undefined" && window.innerWidth < 640 && (
            <button
              onClick={() => setTouchMode(!touchMode)}
              aria-label={touchMode ? "Switch to keyboard mode" : "Switch to touch mode"}
              className="rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                touchMode ? "bg-amber-500/20 text-amber-300" : "bg-slate-800/80 text-slate-300"
              }"
            >
              {touchMode ? "👆 Touch Mode" : "⌨️ Keyboard Mode"}
            </button>
          )}
        </div>
      </header>

      <main className="pt-6 max-w-3xl mx-auto px-4">
        {children}
      </main>

      {/* Mobile touch controls hint - always visible on small screens */}
      {typeof window !== "undefined" && window.innerWidth < 640 && (
        <div className="mt-4 p-3 bg-slate-800/50 rounded-xl text-center text-slate-400 text-sm">
          <kbd className="rounded border border-slate-700 px-2 py-1">SPACE / ENTER to submit</kbd>
          <kbd className="rounded border border-slate-700 px-2 py-1 ml-2">TAB to restart</kbd>
          <kbd className="rounded border border-slate-700 px-2 py-1 ml-2">Drag word area</kbd>
        </div>
      )}
    </div>
  );
}