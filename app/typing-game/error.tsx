"use client";

import { useEffect } from "react";

export default function TypingGameError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("Unhandled typing-game error:", error);
  }, [error]);

  return (
    <main
      style={{
        minHeight: "100vh",
        background: "#0a0f1a",
        color: "#fff",
        fontFamily: "system-ui, sans-serif",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 24,
      }}
    >
      <div
        style={{
          background: "#101827",
          border: "1px solid #1f2937",
          borderRadius: 16,
          padding: 40,
          maxWidth: 420,
          width: "100%",
          textAlign: "center",
        }}
      >
        <div
          style={{
            width: 48,
            height: 48,
            borderRadius: 12,
            background: "rgba(220,38,38,0.15)",
            color: "#f87171",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            margin: "0 auto 20px",
          }}
        >
          <svg width="24" height="24" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
        </div>
        <h1 style={{ fontSize: "1.25rem", fontWeight: 800, letterSpacing: "0.08em", margin: "0 0 8px" }}>
          COURIER SYSTEMS FAULT
        </h1>
        <p style={{ color: "#9ca3af", fontSize: "0.9rem", margin: "0 0 24px" }}>
          {error.digest ? `Reference: ${error.digest}` : "An unexpected error halted the game."}
        </p>
        <button
          type="button"
          onClick={reset}
          style={{
            padding: "12px 24px",
            borderRadius: 10,
            border: "1px solid #374151",
            background: "#1f2937",
            color: "#fff",
            fontWeight: 700,
            fontSize: "0.85rem",
            letterSpacing: "0.06em",
            cursor: "pointer",
          }}
        >
          RESTART SYSTEM
        </button>
      </div>
    </main>
  );
}