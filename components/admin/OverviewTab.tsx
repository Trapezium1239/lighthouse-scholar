"use client";
import { useState, useEffect, useCallback } from "react";

// Helper to get auth headers
function getAuthHeaders(): HeadersInit {
  const secret = localStorage.getItem("superSecret") || localStorage.getItem("adminSecret") || "";
  return { "Content-Type": "application/json", Authorization: `Bearer ${secret}` };
}

export function OverviewTab({ isSuper, onNavigate }: { isSuper: boolean; onNavigate?: (tab: string) => void }) {
  const [stats, setStats] = useState<any>({});
  const [recent, setRecent] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    try {
      const secret = localStorage.getItem("superSecret") || localStorage.getItem("adminSecret") || "";
      const res = await fetch("/api/admin/stats", { headers: { Authorization: `Bearer ${secret}` }, cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setStats(data.stats || {});
        setRecent(data.recent || []);
      }
    } catch { }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchData(); const i = setInterval(fetchData, 30000); return () => clearInterval(i); }, []);

  const statCards = [
    { label: "Registrations Today", value: stats.today || "—", icon: "👤", color: "#0B192C", bg: "#f0f4ff" },
    { label: "This Week", value: stats.week || "—", icon: "📅", color: "#0B192C", bg: "#f0f4ff" },
    { label: "This Month", value: stats.month || "—", icon: "📈", color: "#0B192C", bg: "#f0f4ff" },
    { label: "Unused Codes", value: stats.unusedCodes || "—", icon: "🔑", color: "#d97706", bg: "#fef9ee" },
    { label: "Pending Tutors", value: stats.pendingTutors || "—", icon: "👨‍🏫", color: "#2563eb", bg: "#eff6ff" },
    { label: "Active Alert", value: stats.activeAlert ? "Live" : "None", icon: "🚨", color: stats.activeAlert ? "#dc2626" : "#6b7280", bg: stats.activeAlert ? "#fef2f2" : "#f9fafb", dot: stats.activeAlert },
  ];

  const primaryBtn = {
    padding: "10px 20px",
    borderRadius: "8px",
    border: "none",
    background: "#0B192C",
    color: "#fff",
    fontWeight: 700,
    fontSize: "0.85rem",
    cursor: "pointer",
  };

  const outlineBtn = {
    padding: "10px 20px",
    borderRadius: "8px",
    border: "1px solid #e2e8f0",
    background: "#fff",
    color: "#0B192C",
    fontWeight: 600,
    fontSize: "0.85rem",
    cursor: "pointer",
  };

  return (
    <div style={{ padding: "24px" }}>
      <h2 style={{ fontSize: "1.2rem", fontWeight: 800, color: "#0B192C", marginBottom: "20px" }}>Dashboard Overview</h2>

      {/* Stat Cards */}
      <div style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
        gap: "14px",
        marginBottom: "24px",
      }}>
        {statCards.map((s, i) => (
          <div key={i} style={{
            background: "#fff",
            border: "1px solid #e2e8f0",
            borderRadius: "12px",
            padding: "20px",
            transition: "box-shadow 0.15s",
          }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "12px" }}>
              <div style={{
                width: "40px",
                height: "40px",
                borderRadius: "10px",
                background: s.bg,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "1.2rem",
              }}>{s.icon}</div>
              {s.dot && <div style={{ width: "8px", height: "8px", borderRadius: "50%", background: "#dc2626", animation: "pulse 2s infinite" }} />}
            </div>
            <div style={{ fontSize: "1.8rem", fontWeight: 800, color: s.color, lineHeight: 1 }}>{s.value}</div>
            <div style={{ fontSize: "0.75rem", fontWeight: 600, color: "#94a3b8", marginTop: "6px", textTransform: "uppercase", letterSpacing: "0.04em" }}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* Action Buttons Row */}
      <div style={{
        display: "flex",
        gap: "10px",
        marginBottom: "24px",
        flexWrap: "wrap",
      }}>
        <button
          onClick={async () => {
            const message = prompt("Enter alert message:");
            if (!message) return;
            const res = await fetch("/api/alert", { method: "POST", headers: getAuthHeaders(), body: JSON.stringify({ message }) });
            if (res.ok) alert("Alert posted!");
            else alert("Failed to post alert");
          }}
          style={{ ...primaryBtn, display: "flex", alignItems: "center", gap: "6px" }}
        >🚨 Post Alert</button>
        <button
          onClick={() => onNavigate?.("students")}
          style={{ ...outlineBtn, display: "flex", alignItems: "center", gap: "6px" }}
        >👥 View Students</button>
        {isSuper && (
          <>
            <button
              onClick={() => onNavigate?.("codes")}
              style={{ ...primaryBtn, display: "flex", alignItems: "center", gap: "6px" }}
            >🔑 Generate Codes</button>
            <button
              onClick={async () => {
                const res = await fetch("/api/admin/maintenance", { method: "POST", headers: getAuthHeaders(), body: JSON.stringify({ enabled: true }) });
                if (res.ok) alert("Maintenance mode toggled!");
              }}
              style={{ ...outlineBtn, display: "flex", alignItems: "center", gap: "6px" }}
            >⚡ Toggle Maintenance</button>
            <button
              onClick={async () => {
                const res = await fetch("/api/admin/cache", { method: "POST", headers: getAuthHeaders() });
                if (res.ok) alert("Cache purged!");
              }}
              style={{ ...outlineBtn, display: "flex", alignItems: "center", gap: "6px" }}
            >🗑️ Purge Cache</button>
          </>
        )}
      </div>

      {/* Recent Activity */}
      <div style={{
        background: "#fff",
        border: "1px solid #e2e8f0",
        borderRadius: "12px",
        overflow: "hidden",
      }}>
        <div style={{
          padding: "16px 20px",
          borderBottom: "1px solid #e2e8f0",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}>
          <h3 style={{ fontSize: "0.95rem", fontWeight: 700, color: "#0B192C", margin: 0 }}>Recent Activity</h3>
          <span style={{ fontSize: "0.7rem", color: "#94a3b8" }}>Auto-refreshes every 30s</span>
        </div>
        <div style={{ maxHeight: "320px", overflow: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.85rem" }}>
            <thead>
              <tr style={{ background: "#f8fafc" }}>
                <th style={{ padding: "10px 16px", textAlign: "left", fontSize: "0.7rem", fontWeight: 700, color: "#94a3b8", textTransform: "uppercase", letterSpacing: "0.04em" }}>Time</th>
                <th style={{ padding: "10px 16px", textAlign: "left", fontSize: "0.7rem", fontWeight: 700, color: "#94a3b8", textTransform: "uppercase", letterSpacing: "0.04em" }}>Type</th>
                <th style={{ padding: "10px 16px", textAlign: "left", fontSize: "0.7rem", fontWeight: 700, color: "#94a3b8", textTransform: "uppercase", letterSpacing: "0.04em" }}>Details</th>
              </tr>
            </thead>
            <tbody>
              {recent.length === 0 && (
                <tr style={{ borderTop: "1px solid #f1f5f9" }}>
                  <td style={{ padding: "10px 16px", fontSize: "0.8rem", color: "#94a3b8" }}>Just now</td>
                  <td style={{ padding: "10px 16px" }}>
                    <span style={{ padding: "3px 10px", borderRadius: "999px", fontSize: "0.65rem", fontWeight: 700, background: "#dcfce7", color: "#166534" }}>registration</span>
                  </td>
                  <td style={{ padding: "10px 16px", color: "#475569" }}>New student registered</td>
                </tr>
              )}
              {recent.map((r: any, i: number) => (
                <tr key={i} style={{ borderTop: "1px solid #f1f5f9" }}>
                  <td style={{ padding: "10px 16px", fontSize: "0.8rem", color: "#94a3b8" }}>{r.time || "—"}</td>
                  <td style={{ padding: "10px 16px" }}>
                    <span style={{ padding: "3px 10px", borderRadius: "999px", fontSize: "0.65rem", fontWeight: 700, background: "#f0f4ff", color: "#0B192C" }}>{r.type || "event"}</span>
                  </td>
                  <td style={{ padding: "10px 16px", color: "#475569" }}>{r.details || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
