"use client";
import { useState, useEffect, useCallback } from "react";
import { getAuthSecret } from "@/lib/api";
import { Icon } from "@/components/ui/icon";

interface LogEntry {
  id: string;
  time: string;
  type: string;
  actor: string;
  details: string;
}

export function SystemLogTab() {
  const [log, setLog] = useState<LogEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchLog = useCallback(async () => {
    setLoading(true);
    try {
      const secret = getAuthSecret();
      const res = await fetch("/api/admin/log", { headers: { Authorization: `Bearer ${secret}` }, cache: "no-store" });
      if (res.ok) {
        const j = await res.json();
        setLog(j.log || []);
      }
    } catch (err) { console.error("SystemLogTab load/mutation failed", err); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchLog(); const i = setInterval(fetchLog, 20000); return () => clearInterval(i); }, [fetchLog]);

  const typeColor = (t: string) => {
    if (t === "alert") return { bg: "#fef2f2", c: "#991b1b" };
    if (t === "maintenance") return { bg: "#fef3c7", c: "#92400e" };
    if (t === "codes") return { bg: "#eff6ff", c: "#1e40af" };
    if (t === "settings") return { bg: "#f3f4f6", c: "#374151" };
    if (t === "roster") return { bg: "#dcfce7", c: "#166534" };
    return { bg: "#f0f4ff", c: "#0B192C" };
  };

  return (
    <div style={{ padding: "24px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px", flexWrap: "wrap", gap: 8 }}>
        <h2 style={{ fontSize: "1.3rem", fontWeight: 800, color: "#0B192C" }}><Icon name="shield" className="mr-2" />System Activity Log</h2>
        <button
          onClick={fetchLog}
          style={{ padding: "8px 16px", background: "#0B192C", color: "#fff", borderRadius: "8px", fontWeight: 600, border: "none" }}
        >Refresh</button>
      </div>
      <p style={{ fontSize: "0.8rem", color: "#6b7280", marginBottom: "12px" }}>
        Every significant action (alerts, code batches, student edits, roster changes, settings) is recorded here so you never need backend access to see what happened.
      </p>
      <div style={{ background: "#fff", border: "1px solid #e5e7eb", borderRadius: "12px", overflow: "hidden" }}>
        {loading && log.length === 0 ? (
          <div style={{ padding: "24px", textAlign: "center", color: "#6b7280" }}>Loading...</div>
        ) : log.length === 0 ? (
          <div style={{ padding: "48px", textAlign: "center", color: "#9ca3af" }}>No activity recorded yet.</div>
        ) : (
          <div style={{ maxHeight: "70vh", overflow: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.85rem" }}>
              <thead>
                <tr style={{ background: "#f9fafb" }}>
                  <th style={{ padding: "10px 12px", textAlign: "left", fontSize: "0.7rem", fontWeight: 700, color: "#6b7280", textTransform: "uppercase" }}>Time</th>
                  <th style={{ padding: "10px 12px", textAlign: "left", fontSize: "0.7rem", fontWeight: 700, color: "#6b7280", textTransform: "uppercase" }}>Type</th>
                  <th style={{ padding: "10px 12px", textAlign: "left", fontSize: "0.7rem", fontWeight: 700, color: "#6b7280", textTransform: "uppercase" }}>Actor</th>
                  <th style={{ padding: "10px 12px", textAlign: "left", fontSize: "0.7rem", fontWeight: 700, color: "#6b7280", textTransform: "uppercase" }}>Details</th>
                </tr>
              </thead>
              <tbody>
                {log.map((e) => {
                  const tc = typeColor(e.type);
                  return (
                    <tr key={e.id} style={{ borderTop: "1px solid #f3f4f6" }}>
                      <td style={{ padding: "10px 12px", fontSize: "0.8rem", color: "#6b7280", whiteSpace: "nowrap" }}>{new Date(e.time).toLocaleString()}</td>
                      <td style={{ padding: "10px 12px" }}>
                        <span style={{ padding: "3px 10px", borderRadius: "999px", fontSize: "0.65rem", fontWeight: 700, background: tc.bg, color: tc.c }}>{e.type}</span>
                      </td>
                      <td style={{ padding: "10px 12px", fontWeight: 600 }}>{e.actor}</td>
                      <td style={{ padding: "10px 12px", color: "#475569" }}>{e.details}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}