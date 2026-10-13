"use client";
import { getAuthSecret, getAuthHeaders } from '@/lib/api';
import { Icon } from "@/components/ui/icon";
import { useState, useCallback, useEffect } from "react";
import { ScoringPatterns } from './ScoringPatterns';

export function SettingsTab({ isSuper }: { isSuper: boolean }) {
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [features, setFeatures] = useState({
    registration: true,
    tutorUpload: true,
    socialPost: true,
    alerts: true,
  });
  const [maintenanceMessage, setMaintenanceMessage] = useState("");
  const [maintenanceOn, setMaintenanceOn] = useState(false);

  // Load the real current flags from Redis instead of mocking them.
  useEffect(() => {
    const secret = localStorage.getItem("superSecret") || "";
    if (!secret) return;
    fetch("/api/admin/settings", { headers: { Authorization: `Bearer ${secret}` } })
      .then(r => r.json())
      .then(j => {
        if (j.features) {
          setFeatures({
            registration: j.features.registration !== false,
            tutorUpload: j.features.tutorUpload !== false,
            socialPost: j.features.socialPost !== false,
            alerts: j.features.alerts !== false,
          });
        }
      })
      .catch((err) => { console.error("SettingsTab load/mutation failed", err); });
    fetch("/api/admin/maintenance", { headers: { Authorization: `Bearer ${secret}` } })
      .then(r => r.json())
      .then(j => {
        if (j.maintenance) {
          setMaintenanceOn(!!j.maintenance.enabled);
          setMaintenanceMessage(j.maintenance.message || "");
        }
      })
      .catch((err) => { console.error("SettingsTab load/mutation failed", err); });
  }, []);

  const handleMaintenance = useCallback(async (enabled: boolean) => {
    try {
      const secret = localStorage.getItem("superSecret") || "";
      if (!secret) return alert("Super only");
      const res = await fetch("/api/admin/maintenance", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${secret}` },
        body: JSON.stringify({ enabled, message: maintenanceMessage || undefined }),
      });
      if (!res.ok) throw new Error("Failed");
      setMaintenanceOn(enabled);
      alert(`Maintenance mode ${enabled ? "enabled" : "disabled"} — visitors ${enabled ? "are now blocked" : "can access the site again"}.`);
    } catch (e: any) { alert(e.message); }
  }, [maintenanceMessage]);

  const handlePurgeCache = async () => {
    if (!confirm("Purge the edge cache + revalidate public pages? This does NOT delete any data.")) return;
    try {
      const res = await fetch("/api/admin/cache", { method: "POST", headers: { Authorization: `Bearer ${localStorage.getItem("superSecret")}` } });
      if (!res.ok) throw new Error("Failed");
      alert("Cache purged and pages refreshed!");
    } catch (e: any) { alert(e.message); }
  };

  const handleRevalidate = async (path: string) => {
    try {
      const secret = localStorage.getItem("superSecret") || "";
      const res = await fetch("/api/admin/revalidate", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${secret}` },
        body: JSON.stringify({ path })
      });
      if (!res.ok) throw new Error("Failed");
      alert(`Revalidated ${path}`);
    } catch (e: any) { alert(e.message); }
  };

  const downloadBackup = async () => {
    try {
      const secret = localStorage.getItem("superSecret") || "";
      const res = await fetch("/api/admin/backup", { headers: { Authorization: `Bearer ${secret}` } });
      if (!res.ok) throw new Error("Failed");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `lighthouse-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e: any) { alert((e as any).message); }
  };

  if (!isSuper) {
    return <div style={{ padding: "24px" }}><p style={{ color: "#6b7280" }}>Settings are only available to the Super Admin.</p></div>;
  }

  const setFlag = (key: string, val: boolean) => {
    setFeatures(f => ({ ...f, [key as keyof typeof f]: val }));
    fetch("/api/admin/settings", {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify({ key, value: val })
    }).catch((err) => { console.error("SettingsTab load/mutation failed", err); });
  };

  return (
    <div style={{ padding: "24px" }}>
      <h2 style={{ fontSize: "1.3rem", fontWeight: 800, color: "#0B192C", marginBottom: "16px" }}><Icon name="gear" className="mr-2" />System Settings</h2>

      <ScoringPatterns />

      <div style={{ background: "#fff", border: "1px solid #e5e7eb", borderRadius: "12px", padding: "16px", marginBottom: "16px" }}>
        <h3 style={{ fontSize: "1rem", fontWeight: 700, color: "#0B192C", marginBottom: "12px" }}>Feature Flags</h3>
        <p style={{ fontSize: "0.78rem", color: "#6b7280", marginBottom: "10px" }}>Toggle what visitors can do right now — no backend needed. Changes apply instantly.</p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "12px" }}>
          {Object.entries({
            registration: "Student Registration",
            tutorUpload: "Tutor Uploads",
            socialPost: "Social Auto-Post",
            alerts: "Visitor Alerts",
          }).map(([key, label]) => (
            <label key={key} style={{ display: "flex", alignItems: "center", gap: "8px", padding: "12px", background: "#f9fafb", borderRadius: "8px", cursor: "pointer" }}>
              <input type="checkbox" checked={features[key as keyof typeof features]} onChange={e => setFlag(key, e.target.checked)} />
              <span style={{ fontWeight: 500 }}>{label}</span>
            </label>
          ))}
        </div>
      </div>

      <div style={{ background: "#fff", border: "1px solid #e5e7eb", borderRadius: "12px", padding: "16px", marginBottom: "16px" }}>
        <h3 style={{ fontSize: "1rem", fontWeight: 700, color: "#0B192C", marginBottom: "12px" }}><Icon name="lock" className="mr-2" />Maintenance Mode</h3>
        <p style={{ fontSize: "0.78rem", color: "#6b7280", marginBottom: "10px" }}>
          {maintenanceOn
            ? "Maintenance is ON — visitors see a notice instead of the site. Staff names still work to get in."
            : "Turn on to temporarily block visitors (e.g. during a live class or an update)."}
        </p>
        <input
          value={maintenanceMessage}
          onChange={e => setMaintenanceMessage(e.target.value)}
          placeholder="Message for visitors (default: System under maintenance…)  — it is shown, not broadcast as an alert."
          style={{ width: "100%", padding: "10px 12px", border: "1.5px solid #e5e7eb", borderRadius: 8, fontSize: "0.85rem", marginBottom: 10 }}
        />
        <button onClick={() => handleMaintenance(!maintenanceOn)} style={{ padding: "10px 18px", background: maintenanceOn ? "#059669" : "#dc2626", color: "#fff", borderRadius: "8px", fontWeight: 700, border: "none" }}>
          {maintenanceOn ? <><Icon name="powerOff" className="mr-2" />Turn OFF Maintenance</> : <><Icon name="powerOff" className="mr-2" />Turn ON Maintenance</>}
        </button>
        <div style={{ marginTop: 10, fontSize: "0.75rem", color: "#6b7280" }}>Current status: <strong>{maintenanceOn ? "ON" : "OFF"}</strong></div>
      </div>

      <div style={{ background: "#fff", border: "1px solid #e5e7eb", borderRadius: "12px", padding: "16px", marginBottom: "16px" }}>
        <h3 style={{ fontSize: "1rem", fontWeight: 700, color: "#0B192C", marginBottom: "12px" }}>Cache & Updates</h3>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
          <button onClick={handlePurgeCache} style={{ padding: "8px 16px", background: "#dc2626", color: "#fff", borderRadius: "8px", fontWeight: 600, border: "none" }}><Icon name="trash" className="mr-2" />Purge Edge Cache</button>
          <button onClick={() => handleRevalidate("/")} style={{ padding: "8px 16px", background: "#3b82f6", color: "#fff", borderRadius: "8px", fontWeight: 600, border: "none" }}><Icon name="rotate" className="mr-2" />Revalidate All</button>
          <button onClick={() => handleRevalidate("/register")} style={{ padding: "8px 16px", background: "#10b981", color: "#fff", borderRadius: "8px", fontWeight: 600, border: "none" }}><Icon name="rotate" className="mr-2" />Revalidate /register</button>
        </div>
        <p style={{ fontSize: "0.75rem", color: "#6b7280", marginTop: 10 }}>Purge only refreshes the cache — it never deletes students, codes, or content.</p>
      </div>

      <div style={{ background: "#fff", border: "1px solid #e5e7eb", borderRadius: "12px", padding: "16px", marginBottom: "16px" }}>
        <h3 style={{ fontSize: "1rem", fontWeight: 700, color: "#0B192C", marginBottom: "8px" }}><Icon name="floppyDisk" className="mr-2" />Download Full Backup</h3>
        <p style={{ fontSize: "0.78rem", color: "#6b7280", marginBottom: "10px" }}>One-click JSON backup of courses, instructors, pages, reviews, students, codes, tutors and settings — export regularly instead of touching the backend.</p>
        <button onClick={downloadBackup} style={{ padding: "10px 18px", background: "#0B192C", color: "#fff", borderRadius: "8px", fontWeight: 700, border: "none" }}><Icon name="download" className="mr-2" />Download Backup JSON</button>
      </div>
    </div>
  );
}