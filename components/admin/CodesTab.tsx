"use client";
import { useState, useEffect, useCallback } from "react";

// Helper to get auth headers
function getAuthHeaders(): HeadersInit {
  const secret = localStorage.getItem("superSecret") || localStorage.getItem("adminSecret") || "";
  return { "Content-Type": "application/json", Authorization: `Bearer ${secret}` };
}

// Map API code object to component-friendly format
function mapCode(c: any) {
  return {
    code: c.Code || "",
    createdAt: c.CreatedAt || "",
    expiresAt: c.ExpiresAt || "",
    used: c.Used || false,
    isSuper: c.IsSuper || false,
    usedBy: c["UsedBy Phone"] || "",
  };
}

export function CodesTab() {
  const [codes, setCodes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const fetchCodes = useCallback(async () => {
    setLoading(true);
    try {
      const secret = localStorage.getItem("superSecret") || localStorage.getItem("adminSecret") || "";
      const res = await fetch("/api/admin/codes", { headers: { Authorization: `Bearer ${secret}` }, cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setCodes((data.codes || []).map(mapCode));
      }
    } catch { }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchCodes(); }, [fetchCodes]);

  const generateCodes = async (count: number, expiryHours: number) => {
    setGenerating(true);
    try {
      const res = await fetch("/api/admin/codes/generate", {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({ count, expiryHours })
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j.message || "Failed");
      setMsg(`Generated ${count} codes (expiry: ${expiryHours}h)`);
      setTimeout(() => { setMsg(null); fetchCodes(); }, 1500);
    } catch (e: any) { alert(e.message); }
    finally { setGenerating(false); }
  };

  const revokeCode = async (code: string) => {
    if (!confirm(`Revoke code ${code}?`)) return;
    try {
      const res = await fetch("/api/admin/codes/revoke", {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({ code })
      });
      if (!res.ok) throw new Error("Failed");
      alert("Code revoked");
      fetchCodes();
    } catch (e: any) { alert(e.message); }
  };

  const extendCode = async (code: string, hours: number) => {
    try {
      const res = await fetch("/api/admin/codes/extend", {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({ code, hours })
      });
      if (!res.ok) throw new Error("Failed");
      alert("Code extended");
      fetchCodes();
    } catch (e: any) { alert(e.message); }
  };

  const printCodes = async () => {
    const secret = localStorage.getItem("superSecret") || localStorage.getItem("adminSecret") || "";
    const res = await fetch("/api/admin/export/codes", { headers: { Authorization: `Bearer ${secret}` } });
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `unlock-codes-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div style={{ padding: "24px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
        <h2 style={{ fontSize: "1.3rem", fontWeight: 800, color: "#0B192C" }}>Unlock Codes Factory</h2>
        <div style={{ display: "flex", gap: "8px" }}>
          <button onClick={() => generateCodes(50, 24)} disabled={generating} style={{ padding: "8px 16px", background: "#0B192C", color: "#fff", borderRadius: "8px", fontWeight: 600, border: "none" }}>Generate 50 (24h)</button>
          <button onClick={() => generateCodes(100, 48)} disabled={generating} style={{ padding: "8px 16px", background: "#f59e0b", color: "#fff", borderRadius: "8px", fontWeight: 600, border: "none" }}>100 (48h)</button>
          <button onClick={() => generateCodes(500, 168)} disabled={generating} style={{ padding: "8px 16px", background: "#3b82f6", color: "#fff", borderRadius: "8px", fontWeight: 600, border: "none" }}>500 (7d)</button>
          <button onClick={printCodes} style={{ padding: "8px 16px", background: "#f3f4f6", color: "#374151", borderRadius: "8px", fontWeight: 600, border: "1px solid #e5e7eb" }}>Export CSV</button>
        </div>
      </div>

      {msg && <div style={{ padding: "8px 16px", background: "#dcfce7", color: "#166534", borderRadius: "8px", marginBottom: "12px", fontSize: "0.85rem" }}>{msg}</div>}

      <div style={{ background: "#fff", border: "1px solid #e5e7eb", borderRadius: "12px", overflow: "hidden" }}>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.85rem" }}>
            <thead>
              <tr style={{ background: "#f9fafb" }}>
                <th style={{ padding: "10px 12px", textAlign: "left", fontSize: "0.7rem", fontWeight: 700, color: "#6b7280", textTransform: "uppercase" }}>Code</th>
                <th style={{ padding: "10px 12px", textAlign: "left", fontSize: "0.7rem", fontWeight: 700, color: "#6b7280", textTransform: "uppercase" }}>Created</th>
                <th style={{ padding: "10px 12px", textAlign: "left", fontSize: "0.7rem", fontWeight: 700, color: "#6b7280", textTransform: "uppercase" }}>Expires</th>
                <th style={{ padding: "10px 12px", textAlign: "center", fontSize: "0.7rem", fontWeight: 700, color: "#6b7280", textTransform: "uppercase" }}>Status</th>
                <th style={{ padding: "10px 12px", textAlign: "left", fontSize: "0.7rem", fontWeight: 700, color: "#6b7280", textTransform: "uppercase" }}>Used By</th>
                <th style={{ padding: "10px 12px", textAlign: "center", fontSize: "0.7rem", fontWeight: 700, color: "#6b7280", textTransform: "uppercase" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {codes.length === 0 ? (
                <tr><td colSpan={6} style={{ padding: "24px", textAlign: "center", color: "#9ca3af" }}>No codes found</td></tr>
              ) : codes.map((c: any, i: number) => (
                <tr key={i} style={{ borderTop: "1px solid #f3f4f6" }}>
                  <td style={{ padding: "10px 12px", fontFamily: "monospace", fontSize: "0.8rem" }}>{c.code}</td>
                  <td style={{ padding: "10px 12px" }}>{c.createdAt ? new Date(c.createdAt).toLocaleString() : "—"}</td>
                  <td style={{ padding: "10px 12px" }}>{c.expiresAt ? new Date(c.expiresAt).toLocaleString() : "—"}</td>
                  <td style={{ textAlign: "center" }}><span style={{ padding: "2px 8px", borderRadius: "999px", fontSize: "0.65rem", fontWeight: 700, background: c.used ? "#dcfce7" : c.isSuper ? "#fef3c7" : "#dbeafe", color: c.used ? "#166534" : c.isSuper ? "#92400e" : "#1e40af" }}>{c.isSuper ? "SUPER" : c.used ? "Used" : "Unused"}</span></td>
                  <td style={{ padding: "10px 12px" }}>{c.usedBy || "—"}</td>
                  <td style={{ textAlign: "center" }}>
                    <div style={{ display: "flex", gap: "4px", justifyContent: "center" }}>
                      <button onClick={() => extendCode(c.code, 24)} style={{ padding: "4px 8px", background: "#fef3c7", borderRadius: "6px", fontSize: "0.7rem", fontWeight: 600 }}>Extend</button>
                      <button onClick={() => revokeCode(c.code)} style={{ padding: "4px 8px", background: "#fee2e2", color: "#991b1b", borderRadius: "6px", fontSize: "0.7rem", fontWeight: 600 }}>Revoke</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
