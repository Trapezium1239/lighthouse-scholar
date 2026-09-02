"use client";
import { useState, useEffect, useCallback } from "react";
import { getAuthHeaders, getAuthSecret } from "@/lib/api";

export function OverviewTab({ isSuper, onNavigate }: { isSuper: boolean; onNavigate?: (tab: string) => void }) {
  const [stats, setStats] = useState<any>({});
  const [recent, setRecent] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [genCodes, setGenCodes] = useState<any[]>([]);
  const [generating, setGenerating] = useState(false);
  const [codesMsg, setCodesMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      const secret = getAuthSecret();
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

  const generate50 = async () => {
    setGenerating(true);
    setCodesMsg(null);
    try {
      const res = await fetch("/api/admin/codes/generate", {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({ count: 50, expiryHours: 24 }),
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j.message || "Failed");
      setGenCodes(j.codes || []);
      setCodesMsg(`✅ Generated ${(j.codes || []).length} new 18-digit codes (expire in 24h). Share these — each unlocks one registration form.`);
      fetchData();
    } catch (e: any) { setCodesMsg("❌ " + (e.message || "Failed to generate")); }
    finally { setGenerating(false); }
  };

  const downloadCodesCsv = () => {
    if (genCodes.length === 0) return;
    const rows = genCodes.map((c) => `${c.Code},${c.ExpiresAt || ""}`).join("\n");
    const blob = new Blob([`Code,ExpiresAt\n${rows}\n`], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `unlock-codes-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const copyCodes = async () => {
    if (genCodes.length === 0) return;
    try {
      await navigator.clipboard.writeText(genCodes.map((c) => c.Code).join("\n"));
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch { }
  };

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

      {/* Unlock Codes quick generator — right on the Super Admin landing */}
      {isSuper && (
        <div style={{
          background: "linear-gradient(135deg, #fef3c7, #fde68a)",
          border: "2px solid #f59e0b",
          borderRadius: "14px",
          padding: "18px 20px",
          marginBottom: "20px",
        }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
            <div>
              <h3 style={{ fontSize: "1rem", fontWeight: 800, color: "#78350f", margin: 0 }}>🔑 Unlock Registration Codes (18-digit)</h3>
              <p style={{ fontSize: "0.8rem", color: "#92400e", margin: "4px 0 0" }}>Each code unlocks ONE registration form. Expire in 24h.</p>
            </div>
            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
              <button
                onClick={generate50}
                disabled={generating}
                style={{
                  padding: "10px 20px",
                  borderRadius: "8px",
                  border: "none",
                  background: "#0B192C",
                  color: "#fff",
                  fontWeight: 800,
                  fontSize: "0.9rem",
                  cursor: "pointer",
                  opacity: generating ? 0.6 : 1,
                }}
              >{generating ? "Generating…" : "⚡ Generate 50 Codes"}</button>
              <button onClick={() => onNavigate?.("codes")} style={{ padding: "10px 16px", borderRadius: "8px", border: "1px solid #d97706", background: "#fff", color: "#78350f", fontWeight: 600, fontSize: "0.85rem", cursor: "pointer" }}>Full Codes Tab →</button>
            </div>
          </div>

          {codesMsg && <div style={{ marginTop: "10px", fontSize: "0.85rem", fontWeight: 600, color: "#78350f" }}>{codesMsg}</div>}

          {genCodes.length > 0 && (
            <div style={{ marginTop: "12px" }}>
              <div style={{ display: "flex", gap: "8px", marginBottom: "8px", flexWrap: "wrap" }}>
                <button onClick={copyCodes} style={{ padding: "8px 14px", borderRadius: "8px", border: "none", background: "#16a34a", color: "#fff", fontWeight: 700, fontSize: "0.8rem", cursor: "pointer" }}>{copied ? "✓ Copied!" : "📋 Copy All Codes"}</button>
                <button onClick={downloadCodesCsv} style={{ padding: "8px 14px", borderRadius: "8px", border: "1px solid #d97706", background: "#fff", color: "#78350f", fontWeight: 700, fontSize: "0.8rem", cursor: "pointer" }}>⬇️ Download CSV</button>
              </div>
              <textarea
                readOnly
                spellCheck={false}
                value={genCodes.map((c) => c.Code).join("\n")}
                onFocus={(e) => e.currentTarget.select()}
                style={{
                  width: "100%",
                  minHeight: "140px",
                  maxHeight: "240px",
                  fontFamily: "monospace",
                  fontSize: "0.85rem",
                  lineHeight: 1.65,
                  padding: "10px 12px",
                  border: "1px solid #d97706",
                  borderRadius: "10px",
                  background: "#fff",
                  color: "#0B192C",
                  boxSizing: "border-box",
                }}
              />
              <p style={{ fontSize: "0.75rem", color: "#92400e", margin: "6px 0 0" }}>Click the box to select all → Ctrl+C to copy.</p>
            </div>
          )}
        </div>
      )}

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
