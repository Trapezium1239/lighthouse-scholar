"use client";
import { useState, useEffect, useCallback } from "react";

export function OverviewTab({ isSuper }: { isSuper: boolean }) {
  const [stats, setStats] = useState<any>({});
  const [recent, setRecent] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/stats", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setStats(data.stats || {});
        setRecent(data.recent || []);
      }
    } catch { }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchData(); const i = setInterval(fetchData, 30000); return () => clearInterval(i); }, []);

  const actions = [
    { label: "Generate 50 Codes", action: () => window.location.href = "/admin?tab=codes", variant: "primary", super: true },
    { label: "Post Alert", action: () => window.location.href = "/admin?tab=alerts", variant: "primary" },
    { label: "Toggle Maintenance", action: async () => { await fetch("/api/admin/maintenance", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ enabled: true }) }); }, variant: "secondary", super: true },
    { label: "Purge Cache", action: async () => { await fetch("/api/admin/cache", { method: "POST" }); }, variant: "secondary", super: true },
  ];

  const statCards = [
    { label: "Registrations Today", value: stats.today || "-", icon: "👤", color: "#0B192C" },
    { label: "This Week", value: stats.week || "-", icon: "📅", color: "#0B192C" },
    { label: "This Month", value: stats.month || "-", icon: "📈", color: "#0B192C" },
    { label: "Unused Codes", value: stats.unusedCodes || "-", icon: "🔑", color: "#f59e0b" },
    { label: "Pending Tutors", value: stats.pendingTutors || "-", icon: "👨‍🏫", color: "#3b82f6" },
    { label: "Active Alert", value: stats.activeAlert ? "🟢 Live" : "⚪ None", icon: "🚨", color: stats.activeAlert ? "#dc2626" : "#6b7280" },
  ];

  const btnStyle = (v: string) => ({
    padding: "8px 16px", borderRadius: "8px", fontWeight: 600, fontSize: "0.85rem",
    backgroundColor: v === "primary" ? "#0B192C" : "#f3f4f6",
    color: v === "primary" ? "#fff" : "#374151",
    border: "none", cursor: "pointer"
  });

  return (
    <div style={{ padding: "24px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
        <h2 style={{ fontSize: "1.3rem", fontWeight: 800, color: "#0B192C" }}>Dashboard Overview</h2>
        <div style={{ display: "flex", gap: "8px" }}>
          {actions.map((a, i) => (
            <button key={i} onClick={a.action} style={btnStyle(a.variant)}>{a.label}</button>
          ))}
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "12px", marginBottom: "24px" }}>
        {statCards.map((s, i) => (
          <div key={i} style={{ background: "#fff", border: "1px solid #e5e7eb", borderRadius: "12px", padding: "16px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "8px" }}>
              <span style={{ fontSize: "1.5rem" }}>{s.icon}</span>
              <span style={{ fontSize: "0.75rem", fontWeight: 600, color: "#6b7280", textTransform: "uppercase", letterSpacing: "0.05em" }}>{s.label}</span>
            </div>
            <div style={{ fontSize: "2rem", fontWeight: 800, color: s.color }}>{s.value}</div>
          </div>
        ))}
      </div>

      <div style={{ background: "#fff", border: "1px solid #e5e7eb", borderRadius: "12px", overflow: "hidden" }}>
        <div style={{ padding: "16px", borderBottom: "1px solid #e5e7eb", display: "flex", justifyContent: "space-between" }}>
          <h3 style={{ fontSize: "1rem", fontWeight: 700, color: "#0B192C" }}>Recent Activity</h3>
        </div>
        <div style={{ maxHeight: "300px", overflow: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.85rem" }}>
            <thead>
              <tr style={{ background: "#f9fafb" }}>
                <th style={{ padding: "10px 12px", textAlign: "left", fontSize: "0.7rem", fontWeight: 700, color: "#6b7280", textTransform: "uppercase" }}>Time</th>
                <th style={{ padding: "10px 12px", textAlign: "left", fontSize: "0.7rem", fontWeight: 700, color: "#6b7280", textTransform: "uppercase" }}>Type</th>
                <th style={{ padding: "10px 12px", textAlign: "left", fontSize: "0.7rem", fontWeight: 700, color: "#6b7280", textTransform: "uppercase" }}>Details</th>
              </tr>
            </thead>
            <tbody>
              <tr style={{ borderTop: "1px solid #f3f4f6" }}>
                <td style={{ padding: "10px 12px", fontSize: "0.8rem", color: "#6b7280" }}>Just now</td>
                <td style={{ padding: "10px 12px" }}>
                  <span style={{ padding: "2px 8px", borderRadius: "999px", fontSize: "0.65rem", fontWeight: 700, background: "#dcfce7", color: "#166534" }}>registration</span>
                </td>
                <td style={{ padding: "10px 12px", color: "#374151" }}>New student registered</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}