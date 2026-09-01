"use client";
import { useEffect, useState, useCallback, useRef } from "react";

type AlertData = { active: boolean; message?: string; createdAt?: string; expiresAt?: string; remainingMs?: number };

/**
 * Visitor-facing alert display.
 * Drops down as a slim banner from the top of every page while an alert is
 * live (max 24h). Never blocks content or interaction. Can be minimized to a
 * small pulsing pill (bottom-left) that is easy to spot but stays out of the
 * way — click it to re-open the banner.
 */
export default function AlertOverlay() {
  const [alert, setAlert] = useState<AlertData | null>(null);
  const [minimized, setMinimized] = useState(false);
  const [now, setNow] = useState(Date.now());
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const fetchAlert = useCallback(async () => {
    try {
      const res = await fetch("/api/alert", { cache: "no-store" });
      const data = await res.json() as AlertData;
      setAlert(data.active && data.message ? data : null);
    } catch { /* keep previous state on network hiccup */ }
  }, []);

  useEffect(() => {
    fetchAlert();
    pollRef.current = setInterval(fetchAlert, 30000); // pick up new/expired alerts
    const tick = setInterval(() => setNow(Date.now()), 30000); // refresh countdown
    return () => { if (pollRef.current) clearInterval(pollRef.current); clearInterval(tick); };
  }, [fetchAlert]);

  if (!alert?.active || !alert.message) return null;

  const remainingMs = alert.expiresAt ? new Date(alert.expiresAt).getTime() - now : 0;
  const hoursLeft = Math.max(0, Math.floor(remainingMs / 3600000));
  const minsLeft = Math.max(0, Math.floor((remainingMs % 3600000) / 60000));
  const liveLabel = hoursLeft > 0 ? `Live for ${hoursLeft}h ${minsLeft}m` : `Live for ${minsLeft}m`;

  // Minimized: small pulsing pill, bottom-left (chat bubble is bottom-right)
  if (minimized) {
    return (
      <button
        onClick={() => setMinimized(false)}
        aria-label="Show announcement"
        style={{
          position: "fixed", bottom: 20, left: 20, width: 46, height: 46,
          borderRadius: "50%", border: "2px solid #fff",
          background: "linear-gradient(135deg,#dc2626,#b91c1c)", color: "#fff",
          fontSize: "1.15rem", cursor: "pointer", zIndex: 900,
          boxShadow: "0 6px 18px rgba(220,38,38,0.45)",
        }}
      >
        📢
        <span style={{
          position: "absolute", top: -2, right: -2, width: 12, height: 12,
          borderRadius: "50%", background: "#fbbf24", border: "2px solid #fff",
        }} />
      </button>
    );
  }

  // Expanded: slim drop-down banner, top of screen, non-blocking
  return (
    <div style={{ position: "fixed", top: 0, left: 0, right: 0, zIndex: 900 }}>
      <style>{`@keyframes alertDrop{from{transform:translateY(-100%);opacity:0}to{transform:translateY(0);opacity:1}}`}</style>
      <div
        style={{
          animation: "alertDrop 0.45s ease-out",
          background: "linear-gradient(90deg,#b91c1c,#dc2626,#b91c1c)",
          color: "#fff",
          boxShadow: "0 4px 18px rgba(0,0,0,0.25)",
          borderBottom: "2px solid rgba(255,255,255,0.25)",
        }}
      >
        <div style={{ maxWidth: 1200, margin: "0 auto", padding: "10px 44px 10px 16px", display: "flex", alignItems: "center", gap: 12, position: "relative" }}>
          <span style={{ fontSize: "1.3rem", flexShrink: 0 }}>📢</span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: "0.6rem", fontWeight: 900, letterSpacing: "0.14em", opacity: 0.85, textTransform: "uppercase" }}>
              Announcement · {liveLabel}
            </div>
            <div style={{ fontWeight: 700, fontSize: "0.9rem", lineHeight: 1.35, whiteSpace: "pre-wrap", wordBreak: "break-word" }}>
              {alert.message}
            </div>
          </div>
          <button
            onClick={() => setMinimized(true)}
            aria-label="Minimize announcement"
            style={{
              position: "absolute", top: 8, right: 10, width: 28, height: 28,
              borderRadius: "50%", border: "none", background: "rgba(255,255,255,0.18)",
              color: "#fff", fontSize: "0.85rem", cursor: "pointer", flexShrink: 0,
            }}
          >
            ✕
          </button>
        </div>
      </div>
    </div>
  );
}
