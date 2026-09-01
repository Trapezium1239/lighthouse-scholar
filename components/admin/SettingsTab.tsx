"use client";
import { getAuthSecret } from '@/lib/api';
import { useState, useCallback } from "react";

export function SettingsTab({ isSuper }: { isSuper: boolean }) {
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [features, setFeatures] = useState({
    registration: true,
    tutorUpload: true,
    socialPost: true,
    alerts: true,
    maintenance: false,
  });

  const handleMaintenance = useCallback(async (enabled: boolean) => {
    try {
      const secret = localStorage.getItem("superSecret") || "";
      if (!secret) return alert("Super only");
      const res = await fetch("/api/admin/maintenance", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${localStorage.getItem("superSecret")}` },
        body: JSON.stringify({ enabled })
      });
      if (!res.ok) throw new Error("Failed");
      alert(`Maintenance mode ${enabled ? "enabled" : "disabled"}`);
    } catch (e: any) { alert(e.message); }
  }, []);

  const handlePurgeCache = async () => {
    if (!confirm("Purge all caches? This will clear Vercel edge, Next.js, and Upstash.")) return;
    try {
      const res = await fetch("/api/admin/cache", { method: "POST", headers: { Authorization: `Bearer ${localStorage.getItem("superSecret")}` } });
      if (!res.ok) throw new Error("Failed");
      alert("Cache purged!");
    } catch (e: any) { alert(e.message); }
  };

  const handleRevalidate = async (path: string) => {
    try {
      const res = await fetch("/api/admin/revalidate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ path })
      });
      if (!res.ok) throw new Error("Failed");
      alert(`Revalidated ${path}`);
    } catch (e: any) { alert(e.message); }
  };

  return (
    <div style={{ padding: "24px" }}>
      <h2 style={{ fontSize: "1.3rem", fontWeight: 800, color: "#0B192C", marginBottom: "16px" }}>⚙️ System Settings</h2>

      <div style={{ background: "#fff", border: "1px solid #e5e7eb", borderRadius: "12px", padding: "16px", marginBottom: "16px" }}>
        <h3 style={{ fontSize: "1rem", fontWeight: 700, color: "#0B192C", marginBottom: "12px" }}>Feature Flags</h3>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "12px" }}>
          {Object.entries({
            registration: "Student Registration",
            tutorUpload: "Tutor Upload",
            socialPost: "Social Auto-Post",
            alerts: "Global Alerts",
            maintenance: "Maintenance Mode",
          }).map(([key, label]) => (
            <label key={key} style={{ display: "flex", alignItems: "center", gap: "8px", padding: "12px", background: "#f9fafb", borderRadius: "8px" }}>
              <input type="checkbox" checked={features[key as keyof typeof features]} onChange={e => {
                const val = e.target.checked;
                setFeatures(f => ({ ...f, [key]: val }));
                // Persist to Redis via API
                fetch("/api/admin/settings", {
                  method: "POST",
                  headers: { "Content-Type": "application/json", Authorization: `Bearer ${localStorage.getItem("superSecret") || ""}` },
                  body: JSON.stringify({ key, value: val })
                }).catch(() => {});
              }} />
              <span style={{ fontWeight: 500 }}>{label}</span>
            </label>
          ))}
        </div>
      </div>

      <div style={{ background: "#fff", border: "1px solid #e5e7eb", borderRadius: "12px", padding: "16px", marginBottom: "16px" }}>
        <h3 style={{ fontSize: "1rem", fontWeight: 700, color: "#0B192C", marginBottom: "12px" }}>Maintenance & Cache</h3>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", marginBottom: "12px" }}>
          <button onClick={handlePurgeCache} style={{ padding: "8px 16px", background: "#dc2626", color: "#fff", borderRadius: "8px", fontWeight: 600, border: "none" }}>🗑️ Purge All Caches</button>
          <button onClick={() => handleRevalidate("/")} style={{ padding: "8px 16px", background: "#3b82f6", color: "#fff", borderRadius: "8px", fontWeight: 600, border: "none" }}>🔄 Revalidate All</button>
          <button onClick={() => handleRevalidate("/register")} style={{ padding: "8px 16px", background: "#10b981", color: "#fff", borderRadius: "8px", fontWeight: 600, border: "none" }}>🔄 Revalidate /register</button>
        </div>
      </div>

      <div style={{ background: "#fff", border: "1px solid #e5e7eb", borderRadius: "12px", padding: "16px", marginBottom: "16px" }}>
        <h3 style={{ fontSize: "1rem", fontWeight: 700, color: "#0B192C", marginBottom: "12px" }}>Secrets Status</h3>
        <p style={{ fontSize: ".85rem", color: "#6b7280" }}>Environment variables (ADMIN_SECRET, SUPER_ADMIN_SECRET, UPSTASH_REDIS_REST_URL, TELEGRAM_BOT_TOKEN, FACEBOOK_PAGE_ACCESS_TOKEN, INSTAGRAM_BUSINESS_ID) are configured server-side and cannot be checked from the browser.</p>
      </div>
    </div>
  );
}