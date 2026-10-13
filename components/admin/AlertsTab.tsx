"use client";
import { getAuthSecret } from '@/lib/api';
import { Icon } from "@/components/ui/icon";
import { useState, useEffect, useCallback } from "react";

interface Alert {
  message: string;
  createdAt: string;
  expiresAt: string;
  createdBy: string;
}

export function AlertsTab({ isSuper }: { isSuper: boolean }) {
  const [message, setMessage] = useState("");
  const [activeAlert, setActiveAlert] = useState<Alert | null>(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);

  const fetchAlert = useCallback(async () => {
    setLoading(true);
    try {
      const r = await fetch("/api/alert", { cache: "no-store" });
      const j = await r.json();
      if (j.active) {
        setActiveAlert({ message: j.message, createdAt: j.createdAt, expiresAt: j.expiresAt, createdBy: j.createdBy });
      } else {
        setActiveAlert(null);
      }
    } catch (err) { console.error("AlertsTab load/mutation failed", err); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchAlert(); }, [fetchAlert]);

  async function sendAlert() {
    if (!message.trim()) return;
    const secret = getAuthSecret();
    if (!secret) { alert("Authenticate first"); return; }
    setSending(true);
    try {
      const res = await fetch("/api/alert", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${secret}` },
        body: JSON.stringify({ message: message.trim() }),
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error || "Failed");
      setMessage("");
      setMsg("Alert sent — visible on every page for 24h");
      fetchAlert();
      setTimeout(() => setMsg(null), 3000);
    } catch (e: any) { alert(e.message); }
    finally { setSending(false); }
  }

  async function deleteAlert() {
    if (!confirm("Delete the active alert?")) return;
    const secret = localStorage.getItem("superSecret") || "";
    if (!secret) { alert("Super admin only"); return; }
    try {
      const res = await fetch("/api/alert", {
        method: "DELETE",
        headers: { Authorization: `Bearer ${secret}` },
      });
      if (!res.ok) throw new Error("Failed");
      setActiveAlert(null);
      setMsg("Alert deleted");
      setTimeout(() => setMsg(null), 2000);
    } catch (e: any) { alert(e.message); }
  }

  function startEdit() {
    if (!activeAlert) return;
    setMessage(activeAlert.message);
    setEditing(true);
  }

  function cancelEdit() {
    setEditing(false);
    setMessage("");
  }

  async function saveEdit() {
    if (!message.trim()) return;
    const secret = getAuthSecret();
    if (!secret) { alert("Authenticate first"); return; }
    setSending(true);
    try {
      const res = await fetch("/api/alert", {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${secret}` },
        body: JSON.stringify({ message: message.trim(), extend: false }),
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error || "Failed");
      setEditing(false);
      setMessage("");
      setMsg("Alert updated");
      fetchAlert();
      setTimeout(() => setMsg(null), 3000);
    } catch (e: any) { alert(e.message); }
    finally { setSending(false); }
  }

  async function extendAlert() {
    if (!activeAlert) return;
    if (!confirm("Extend the alert to a fresh 24 hours from now?")) return;
    const secret = getAuthSecret();
    if (!secret) { alert("Authenticate first"); return; }
    try {
      const res = await fetch("/api/alert", {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${secret}` },
        body: JSON.stringify({ message: activeAlert.message, extend: true }),
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error || "Failed");
      setMsg("Extended — fresh 24h from now");
      fetchAlert();
      setTimeout(() => setMsg(null), 3000);
    } catch (e: any) { alert(e.message); }
  }

  const remaining = activeAlert ? Math.max(0, Math.floor((new Date(activeAlert.expiresAt).getTime() - Date.now()) / (1000 * 60 * 60))) : 0;

  return (
    <div style={{ padding: "24px" }}>
      <h2 style={{ fontSize: "1.3rem", fontWeight: 800, color: "#0B192C", marginBottom: "16px" }}><Icon name="bell" className="mr-2" />Global Alert</h2>
      <p style={{ color: "#6b7280", fontSize: ".9rem", marginBottom: "16px" }}>Posts show as a drop-down banner on <strong>every page</strong> for <strong>24 hours</strong>. You can edit, extend, or delete at any time.</p>

      {msg && <div style={{ padding: "8px 16px", background: "#dcfce7", color: "#166534", borderRadius: "8px", marginBottom: "12px", fontSize: "0.85rem" }}>{msg}</div>}

      {/* Active Alert Display */}
      <div style={{ background: "#fff", border: "1px solid #e5e7eb", borderRadius: "12px", padding: "16px", marginBottom: "16px" }}>
        <h3 style={{ fontSize: "1rem", fontWeight: 700, color: "#0B192C", marginBottom: "12px" }}>Active Alert</h3>
        {loading ? (
          <p style={{ color: "#6b7280" }}>Loading...</p>
        ) : activeAlert ? (
          <div>
            <div style={{ background: "#fef2f2", border: "1px solid #fecaca", borderRadius: "8px", padding: "12px", marginBottom: "8px" }}>
              <p style={{ fontWeight: 600, color: "#991b1b" }}>{activeAlert.message}</p>
            </div>
            <div style={{ display: "flex", gap: "16px", fontSize: "0.8rem", color: "#6b7280", marginBottom: "16px", flexWrap: "wrap" }}>
              <span>Posted: {new Date(activeAlert.createdAt).toLocaleString()}</span>
              <span>Expires: {new Date(activeAlert.expiresAt).toLocaleString()}</span>
              <span>By: {activeAlert.createdBy}</span>
              <span style={{ fontWeight: 700, color: remaining <= 2 ? "#dc2626" : "#059669" }}>{remaining}h remaining</span>
            </div>
            <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
              <button
                onClick={startEdit}
                style={{
                  flex: "1 1 130px",
                  padding: "16px 12px",
                  background: "#0B192C",
                  color: "#fff",
                  borderRadius: "12px",
                  fontWeight: 800,
                  fontSize: "1rem",
                  border: "none",
                  cursor: "pointer",
                  boxShadow: "0 4px 14px rgba(11,25,44,0.35)",
                  transition: "transform 0.1s",
                }}
              ><Icon name="pen" className="mr-2" />Edit</button>
              <button
                onClick={extendAlert}
                style={{
                  flex: "1 1 130px",
                  padding: "16px 12px",
                  background: "#059669",
                  color: "#fff",
                  borderRadius: "12px",
                  fontWeight: 800,
                  fontSize: "1rem",
                  border: "none",
                  cursor: "pointer",
                  boxShadow: "0 4px 14px rgba(5,150,105,0.35)",
                }}
              ><Icon name="stopwatch" className="mr-2" />Extend 24h</button>
              {isSuper && (
                <button
                  onClick={deleteAlert}
                  style={{
                    flex: "1 1 130px",
                    padding: "16px 12px",
                    background: "#dc2626",
                    color: "#fff",
                    borderRadius: "12px",
                    fontWeight: 800,
                    fontSize: "1rem",
                    border: "none",
                    cursor: "pointer",
                    boxShadow: "0 4px 14px rgba(220,38,38,0.4)",
                  }}
                ><Icon name="trash" className="mr-2" />Delete</button>
              )}
            </div>
          </div>
        ) : (
          <p style={{ color: "#6b7280", fontStyle: "italic" }}>No active alert</p>
        )}
      </div>

      {/* Send / Edit Alert */}
      <div style={{ background: "#fff", border: "1px solid #e5e7eb", borderRadius: "12px", padding: "16px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
          <h3 style={{ fontSize: "1rem", fontWeight: 700, color: "#0B192C" }}>{editing ? <><Icon name="pen" className="mr-2" />Edit Alert</> : <><Icon name="bell" className="mr-2" />Send New Alert</>}</h3>
          {editing && (
            <button onClick={cancelEdit} style={{ padding: "6px 12px", background: "#f3f4f6", color: "#374151", borderRadius: "6px", fontWeight: 600, border: "1px solid #d1d5db", cursor: "pointer", fontSize: "0.8rem" }}>Cancel Edit</button>
          )}
        </div>
        <label style={{ fontSize: ".82rem", fontWeight: 700, display: "block", marginBottom: "4px" }}>Message *</label>
        <textarea
          value={message}
          onChange={e => setMessage(e.target.value)}
          rows={4}
          maxLength={500}
          placeholder="e.g., URGENT: Registration closes today 5pm!"
          style={{ width: "100%", padding: "12px", border: "1.5px solid #e5e7eb", borderRadius: "10px", fontSize: "0.9rem", resize: "vertical" }}
        />
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "8px" }}>
          <span style={{ fontSize: "0.75rem", color: "#6b7280" }}>{message.length}/500 characters</span>
          {editing ? (
            <button onClick={saveEdit} disabled={sending || !message.trim()} style={{ padding: "14px 28px", background: "#0B192C", color: "#fff", borderRadius: "10px", fontWeight: 800, fontSize: "1rem", border: "none", opacity: sending || !message.trim() ? 0.5 : 1, cursor: sending || !message.trim() ? "not-allowed" : "pointer" }}>
              {sending ? "Saving..." : <><Icon name="floppyDisk" className="mr-2" />Save Changes</>}
            </button>
          ) : (
            <button onClick={sendAlert} disabled={sending || !message.trim()} style={{ padding: "14px 28px", background: "#dc2626", color: "#fff", borderRadius: "10px", fontWeight: 800, fontSize: "1rem", border: "none", opacity: sending || !message.trim() ? 0.5 : 1, cursor: sending || !message.trim() ? "not-allowed" : "pointer" }}>
              {sending ? "Sending..." : <><Icon name="bell" className="mr-2" />Send Alert — 24h</>}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
