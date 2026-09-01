"use client";
import { useState, useEffect, useCallback } from "react";

// Helper to get auth headers
function getAuthHeaders(): HeadersInit {
  const secret = localStorage.getItem("superSecret") || localStorage.getItem("adminSecret") || "";
  return { "Content-Type": "application/json", Authorization: `Bearer ${secret}` };
}

export function TutorsTab() {
  const [tutors, setTutors] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [newEmail, setNewEmail] = useState("");
  const [msg, setMsg] = useState<string | null>(null);

  const fetchTutors = useCallback(async () => {
    setLoading(true);
    try {
      const secret = localStorage.getItem("superSecret") || localStorage.getItem("adminSecret") || "";
      const res = await fetch("/api/admin/tutors", { headers: { Authorization: `Bearer ${secret}` }, cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setTutors(data.tutors || []);
      }
    } catch { }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchTutors(); }, [fetchTutors]);

  const addTutor = async () => {
    if (!newEmail.trim() || !newEmail.includes("@")) { alert("Enter valid email"); return; }
    try {
      const res = await fetch("/api/admin/tutors", {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({ email: newEmail.trim() })
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error || "Failed");
      setMsg(`Added ${newEmail}`);
      setNewEmail("");
      fetchTutors();
    } catch (e: any) { alert(e.message); }
  };

  const removeTutor = async (email: string) => {
    if (!confirm(`Remove ${email}?`)) return;
    try {
      const res = await fetch("/api/admin/tutors", {
        method: "DELETE",
        headers: getAuthHeaders(),
        body: JSON.stringify({ email })
      });
      if (!res.ok) throw new Error("Failed");
      alert("Removed");
      fetchTutors();
    } catch (e: any) { alert(e.message); }
  };

  const promoteTutor = async (email: string) => {
    try {
      const res = await fetch("/api/admin/tutors/promote", {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({ email })
      });
      if (!res.ok) throw new Error("Failed");
      alert("Promoted to admin");
      fetchTutors();
    } catch (e: any) { alert(e.message); }
  };

  return (
    <div style={{ padding: "24px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
        <h2 style={{ fontSize: "1.3rem", fontWeight: 800, color: "#0B192C" }}>Tutor Whitelist</h2>
        <div style={{ display: "flex", gap: "8px" }}>
          <input value={newEmail} onChange={e => setNewEmail(e.target.value)} placeholder="tutor@lighthouse.edu" style={{ padding: "8px 12px", border: "1px solid #e5e7eb", borderRadius: "8px", width: "250px" }} />
          <button onClick={addTutor} style={{ padding: "8px 16px", background: "#0B192C", color: "#fff", borderRadius: "8px", fontWeight: 600, border: "none" }}>Add Tutor</button>
        </div>
      </div>

      {msg && <div style={{ padding: "8px 16px", background: "#dcfce7", color: "#166534", borderRadius: "8px", marginBottom: "12px", fontSize: "0.85rem" }}>{msg}</div>}

      <div style={{ background: "#fff", border: "1px solid #e5e7eb", borderRadius: "12px", overflow: "hidden" }}>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.85rem" }}>
            <thead>
              <tr style={{ background: "#f9fafb" }}>
                <th style={{ padding: "10px 12px", textAlign: "left", fontSize: "0.7rem", fontWeight: 700, color: "#6b7280", textTransform: "uppercase" }}>Email</th>
                <th style={{ padding: "10px 12px", textAlign: "left", fontSize: "0.7rem", fontWeight: 700, color: "#6b7280", textTransform: "uppercase" }}>Added</th>
                <th style={{ padding: "10px 12px", textAlign: "left", fontSize: "0.7rem", fontWeight: 700, color: "#6b7280", textTransform: "uppercase" }}>Role</th>
                <th style={{ padding: "10px 12px", textAlign: "center", fontSize: "0.7rem", fontWeight: 700, color: "#6b7280", textTransform: "uppercase" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={4} style={{ padding: "24px", textAlign: "center", color: "#6b7280" }}>Loading...</td></tr>
              ) : tutors.length === 0 ? (
                <tr><td colSpan={4} style={{ padding: "24px", textAlign: "center", color: "#9ca3af" }}>No tutors found</td></tr>
              ) : tutors.map((t: any, i: number) => (
                <tr key={i} style={{ borderTop: "1px solid #f3f4f6" }}>
                  <td style={{ padding: "10px 12px" }}>{t.email}</td>
                  <td style={{ padding: "10px 12px" }}>{t.addedAt ? new Date(t.addedAt).toLocaleDateString() : "—"}</td>
                  <td style={{ padding: "10px 12px" }}><span style={{ padding: "2px 8px", borderRadius: "999px", fontSize: "0.65rem", fontWeight: 700, background: t.role === "admin" ? "#dbeafe" : "#fef3c7", color: t.role === "admin" ? "#1e40af" : "#92400e" }}>{t.role || "Tutor"}</span></td>
                  <td style={{ textAlign: "center" }}>
                    <div style={{ display: "flex", gap: "4px", justifyContent: "center" }}>
                      <button onClick={() => promoteTutor(t.email)} style={{ padding: "4px 8px", background: "#dbeafe", borderRadius: "6px", fontSize: "0.7rem", fontWeight: 600 }}>Promote</button>
                      <button onClick={() => removeTutor(t.email)} style={{ padding: "4px 8px", background: "#fee2e2", color: "#991b1b", borderRadius: "6px", fontSize: "0.7rem", fontWeight: 600 }}>Remove</button>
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
