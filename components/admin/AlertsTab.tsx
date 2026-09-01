"use client";
import { useState, useEffect, useCallback } from "react";

export function AlertsTab({ isSuper }: { isSuper: boolean }) {
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [activeAlert, setActiveAlert] = useState<any>(null);
  const [sending, setSending] = useState(false);

  const fetchAlert = useCallback(async () => {
    try {
      const r = await fetch("/api/alert", { cache: "no-store" });
      const j = await r.json();
      if (j.active) { console.log(j); }
    } catch { }
  }, []);

  useEffect(() => { fetchAlert(); }, []);

  async function sendAlert() {
    if (!message.trim()) return;
    const secret = localStorage.getItem("superSecret") || localStorage.getItem("adminSecret") || "";
    if (!secret) { alert("Authenticate first via Team chat"); return; }
    try {
      const res = await fetch("/api/alert", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${secret}` }, body: JSON.stringify({ message: message.trim() }) });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error || "Failed");
      alert("✅ Alert live on every page for 24h!");
      // refresh
    } catch (e: any) { alert(e.message); }
  }

  return (
    <div style={{ padding: "24px" }}>
      <h2 style={{ fontSize: "1.3rem", fontWeight: 800, color: "#0B192C", marginBottom: "16px" }}>🚨 Global Alert — Everywhere, Hard to Ignore</h2>
      <p style={{ color: "#6b7280", fontSize: ".9rem" }}>Admin posts → shows on <strong>every page</strong>, reappears <strong>every 5 seconds</strong> for <strong>24 hours</strong>. Super can delete.</p>

      <div style={{ background: "#fff", border: "1.5px solid #e5e7eb", borderRadius: "16px", padding: "16px", marginTop: "16px" }}>
        <label style={{ fontSize: ".82rem", fontWeight: 700, display: "block" }}>Alert Message *</label>
        <textarea value={message} onChange={e => setMessage(e.target.value)} rows={4} maxLength={500} placeholder="e.g., URGENT: Registration closes today 5pm — pay now to secure your seat!" style={{ width: "100%", marginTop: "6px", padding: "12px", border: "1.5px solid #e5e7eb", borderRadius: "10px" }} />
        <button onClick={sendAlert} style={{ marginTop: "12px", width: "100%", padding: "12px", background: "#dc2626", color: "#fff", borderRadius: "10px", fontWeight: 800 }}>🚨 Send Alert Everywhere — 24h</button>
        <p style={{ fontSize: ".75rem", color: "#9ca3af", marginTop: "8px" }}>Admin: posts 24h alert. Super: posts + can delete. Only super can remove.</p>
      </div>
    </div>
  );
}