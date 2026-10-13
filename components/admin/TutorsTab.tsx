"use client";
import { useState, useEffect, useCallback } from "react";
import { getAuthHeaders, getAuthSecret } from "@/lib/api";
import { DEFAULT_TUTOR_NAMES } from "@/lib/roles";

const COURSES = ["Basic Class", "Master Class", "Professional Class"];

export function TutorsTab({ isSuper = false }: { isSuper?: boolean }) {
  const [tutors, setTutors] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [newName, setNewName] = useState("");
  const [newCourse, setNewCourse] = useState("Basic Class");
  const [msg, setMsg] = useState<string | null>(null);

  const fetchTutors = useCallback(async () => {
    setLoading(true);
    try {
      const secret = getAuthSecret();
      const res = await fetch("/api/admin/tutors", { headers: { Authorization: `Bearer ${secret}` }, cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setTutors(data.tutors || []);
      }
    } catch (err) { console.error("TutorsTab load/mutation failed", err); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchTutors(); }, [fetchTutors]);

  const addTutor = async () => {
    const name = newName.trim();
    if (!name) { alert("Enter a tutor name"); return; }
    if (name.includes("@")) { alert("Use a name, not an email — e.g. Israel"); return; }
    try {
      const res = await fetch("/api/admin/tutors", {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({ name, course: newCourse })
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error || "Failed");
      setMsg(`Added ${name} — they can now sign in with that name`);
      setNewName("");
      fetchTutors();
    } catch (e: any) { alert(e.message); }
  };

  const setTutorCourse = async (name: string, course: string) => {
    try {
      const res = await fetch("/api/admin/tutors", {
        method: "PUT",
        headers: getAuthHeaders(),
        body: JSON.stringify({ name, course })
      });
      if (!res.ok) throw new Error("Failed");
      setMsg(`Assigned ${name} → ${course}`);
      fetchTutors();
    } catch (e: any) { alert(e.message); }
  };

  const removeTutor = async (name: string) => {
    if (!confirm(`Remove ${name}? They will lose tutor sign-in access.`)) return;
    try {
      const res = await fetch("/api/admin/tutors", {
        method: "DELETE",
        headers: getAuthHeaders(),
        body: JSON.stringify({ name })
      });
      if (!res.ok) throw new Error("Failed");
      alert("Removed");
      fetchTutors();
    } catch (e: any) { alert(e.message); }
  };

  const promoteTutor = async (name: string) => {
    try {
      const res = await fetch("/api/admin/tutors/promote", {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({ name })
      });
      if (!res.ok) throw new Error("Failed");
      alert("Promoted to admin");
      fetchTutors();
    } catch (e: any) { alert(e.message); }
  };

  return (
    <div style={{ padding: "24px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px", flexWrap: "wrap", gap: "8px" }}>
        <h2 style={{ fontSize: "1.3rem", fontWeight: 800, color: "#0B192C" }}>Tutor Roster</h2>
        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          <select value={newCourse} onChange={e => setNewCourse(e.target.value)} style={{ padding: "8px 12px", border: "1px solid #e5e7eb", borderRadius: "8px", background: "#fff" }}>
            {COURSES.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
          <input value={newName} onChange={e => setNewName(e.target.value)} onKeyDown={e => { if (e.key === "Enter") addTutor(); }} placeholder="Tutor name (e.g., Israel)" style={{ padding: "8px 12px", border: "1px solid #e5e7eb", borderRadius: "8px", width: "230px" }} />
          <button onClick={addTutor} style={{ padding: "8px 16px", background: "#0B192C", color: "#fff", borderRadius: "8px", fontWeight: 600, border: "none" }}>Add Tutor</button>
        </div>
      </div>

      <p style={{ fontSize: "0.8rem", color: "#6b7280", marginBottom: "12px" }}>
        Every name in this roster unlocks the <strong>/tutor</strong> portal. Assign each tutor the <strong>course track</strong> they
        teach — they will then only see and edit the students in that class, and their charts/attendance will be scoped to it.
      </p>

      {msg && <div style={{ padding: "8px 16px", background: "#dcfce7", color: "#166534", borderRadius: "8px", marginBottom: "12px", fontSize: "0.85rem" }}>{msg}</div>}

      <div style={{ background: "#fff", border: "1px solid #e5e7eb", borderRadius: "12px", overflow: "hidden" }}>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.85rem" }}>
            <thead>
              <tr style={{ background: "#f9fafb" }}>
                <th style={{ padding: "10px 12px", textAlign: "left", fontSize: "0.7rem", fontWeight: 700, color: "#6b7280", textTransform: "uppercase" }}>Name</th>
                <th style={{ padding: "10px 12px", textAlign: "left", fontSize: "0.7rem", fontWeight: 700, color: "#6b7280", textTransform: "uppercase" }}>Course Track</th>
                <th style={{ padding: "10px 12px", textAlign: "left", fontSize: "0.7rem", fontWeight: 700, color: "#6b7280", textTransform: "uppercase" }}>Role</th>
                <th style={{ padding: "10px 12px", textAlign: "center", fontSize: "0.7rem", fontWeight: 700, color: "#6b7280", textTransform: "uppercase" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={4} style={{ padding: "24px", textAlign: "center", color: "#6b7280" }}>Loading...</td></tr>
              ) : tutors.length === 0 ? (
                <tr><td colSpan={4} style={{ padding: "24px", textAlign: "center", color: "#6b7280" }}>No tutors found</td></tr>
              ) : tutors.map((t: any, i: number) => (
                <tr key={i} style={{ borderTop: "1px solid #f3f4f6" }}>
                  <td style={{ padding: "10px 12px", fontWeight: 600 }}>{t.name}</td>
                  <td style={{ padding: "10px 12px" }}>
                    <select
                      value={typeof t.course === "string" ? t.course : ""}
                      onChange={e => setTutorCourse(t.name, e.target.value)}
                      style={{ padding: "6px 8px", border: "1px solid #e5e7eb", borderRadius: "6px", fontSize: "0.8rem", background: "#fff" }}
                    >
                      <option value="">Unassigned</option>
                      {COURSES.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </td>
                  <td style={{ padding: "10px 12px" }}><span style={{ padding: "2px 8px", borderRadius: "999px", fontSize: "0.65rem", fontWeight: 700, background: t.role === "admin" ? "#dbeafe" : "#fef3c7", color: t.role === "admin" ? "#1e40af" : "#92400e" }}>{t.role || "tutor"}</span></td>
                  <td style={{ textAlign: "center" }}>
                    <div style={{ display: "flex", gap: "4px", justifyContent: "center" }}>
                      {isSuper && t.role !== "admin" && <button onClick={() => promoteTutor(t.name)} style={{ padding: "4px 8px", background: "#dbeafe", borderRadius: "6px", fontSize: "0.7rem", fontWeight: 600 }}>Promote</button>}
                      <button onClick={() => removeTutor(t.name)} style={{ padding: "4px 8px", background: "#fee2e2", color: "#991b1b", borderRadius: "6px", fontSize: "0.7rem", fontWeight: 600 }}>Remove</button>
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