"use client";
import { useState, useEffect, useCallback } from "react";
import { getAuthHeaders } from "@/lib/api";
import { Icon } from "@/components/ui/icon";

const COURSES = ["All", "Basic Class", "Master Class", "Professional Class"];
const TYPES = ["Document", "Video", "Link", "Assignment", "Slides"];

export function MaterialsTab() {
  const [materials, setMaterials] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [course, setCourse] = useState("All");
  const [name, setName] = useState("");
  const [type, setType] = useState("Document");
  const [link, setLink] = useState("");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null);

  const fetchMaterials = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/course-materials", { headers: getAuthHeaders(), cache: "no-store" });
      if (res.ok) {
        const j = await res.json();
        setMaterials(j.materials || []);
      }
    } catch (err) { console.error("MaterialsTab load/mutation failed", err); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchMaterials(); }, [fetchMaterials]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) { setMsg({ text: "Name is required", ok: false }); return; }
    setSaving(true);
    setMsg(null);
    try {
      const res = await fetch("/api/admin/course-materials", {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({ name, type, course, link, description }),
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error || "Failed");
      setMsg({ text: "Material added", ok: true });
      setName(""); setLink(""); setDescription("");
      fetchMaterials();
      setTimeout(() => setMsg(null), 2500);
    } catch (e: any) { setMsg({ text: e.message, ok: false }); }
    finally { setSaving(false); }
  };

  const remove = async (id: string) => {
    if (!confirm("Delete this material?")) return;
    try {
      const res = await fetch(`/api/admin/course-materials?id=${id}`, { method: "DELETE", headers: getAuthHeaders() });
      if (res.ok) { fetchMaterials(); setMsg({ text: "Material deleted", ok: true }); setTimeout(() => setMsg(null), 2000); }
    } catch (err) { console.error("MaterialsTab load/mutation failed", err); setMsg({ text: "Delete failed", ok: false }); }
  };

  const filtered = materials.filter((m) => course === "All" || m.course === course || m.course === "All");

  return (
    <div style={{ padding: "24px" }}>
      <h2 style={{ fontSize: "1.3rem", fontWeight: 800, color: "#0B192C", marginBottom: 16 }}><Icon name="bookOpen" className="mr-2" />Course Materials</h2>

      {msg && (
        <div style={{ padding: "10px 16px", borderRadius: 10, marginBottom: 14, fontSize: "0.85rem", fontWeight: 600, background: msg.ok ? "#dcfce7" : "#fee2e2", color: msg.ok ? "#166534" : "#991b1b" }}>
          {msg.text}
        </div>
      )}

      {/* Add form */}
      <form onSubmit={handleAdd} style={{ background: "#f9fafb", border: "1px solid #e5e7eb", borderRadius: 12, padding: 16, marginBottom: 20, display: "grid", gridTemplateColumns: "1fr 1fr auto auto", gap: 12, alignItems: "end" }}>
        <div>
          <label style={label}>Name *</label>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Word Practice 1" style={input} />
        </div>
        <div>
          <label style={label}>Link (optional)</label>
          <input value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://…" style={input} />
        </div>
        <div>
          <label style={label}>Course</label>
          <select value={course} onChange={(e) => setCourse(e.target.value)} style={input}>
            {COURSES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div>
          <label style={label}>Type</label>
          <select value={type} onChange={(e) => setType(e.target.value)} style={input}>
            {TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        <div style={{ gridColumn: "1 / -1" }}>
          <label style={label}>Description</label>
          <input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Short description shown to students" style={input} />
        </div>
        <div style={{ gridColumn: "1 / -1" }}>
          <button type="submit" disabled={saving} style={{ padding: "10px 22px", background: "#0B192C", color: "#fff", borderRadius: 8, fontWeight: 700, border: "none", opacity: saving ? 0.6 : 1 }}>
            {saving ? "Saving…" : "+ Add Material"}
          </button>
        </div>
      </form>

      <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
        {COURSES.map((c) => (
          <button key={c} onClick={() => setCourse(c)} style={{
            padding: "6px 14px", borderRadius: 999, fontSize: "0.75rem", fontWeight: 700, border: "none", cursor: "pointer",
            background: course === c ? "#0B192C" : "#e5e7eb", color: course === c ? "#fff" : "#334155",
          }}>{c}</button>
        ))}
      </div>

      <div style={{ background: "#fff", border: "1px solid #e5e7eb", borderRadius: 12, overflow: "hidden" }}>
        {loading ? (
          <div style={{ padding: 24, textAlign: "center", color: "#6b7280" }}>Loading…</div>
        ) : filtered.length === 0 ? (
          <div style={{ padding: 24, textAlign: "center", color: "#6b7280" }}>No materials yet. Add one above.</div>
        ) : (
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.82rem" }}>
            <thead>
              <tr style={{ background: "#f9fafb" }}>
                <th style={th}>Name</th>
                <th style={th}>Type</th>
                <th style={th}>Course</th>
                <th style={th}>Link</th>
                <th style={{ ...th, textAlign: "center" }}></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((m) => (
                <tr key={m.id} style={{ borderTop: "1px solid #f3f4f6" }}>
                  <td style={{ padding: "10px 12px", fontWeight: 600 }}>{m.name}</td>
                  <td style={{ padding: "10px 12px" }}><span style={{ padding: "2px 8px", borderRadius: 999, background: "#dbeafe", color: "#1e40af", fontSize: "0.68rem", fontWeight: 700 }}>{m.type}</span></td>
                  <td style={{ padding: "10px 12px", color: "#64748b" }}>{m.course}</td>
                  <td style={{ padding: "10px 12px" }}>{m.link ? <a href={m.link} target="_blank" rel="noopener noreferrer" style={{ color: "#0B192C" }}>{m.link.slice(0, 30)}…</a> : <span style={{ color: "#6b7280" }}>—</span>}</td>
                  <td style={{ padding: "10px 12px", textAlign: "center" }}>
                    <button onClick={() => remove(m.id)} style={{ padding: "4px 10px", background: "#fee2e2", color: "#991b1b", borderRadius: 6, fontSize: "0.7rem", fontWeight: 600, border: "none", cursor: "pointer" }}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

const th = { padding: "10px 12px", textAlign: "left" as const, fontSize: "0.68rem", fontWeight: 700, color: "#6b7280", textTransform: "uppercase" as const };
const label = { fontSize: "0.78rem", fontWeight: 600, color: "#374151", display: "block", marginBottom: 4 };
const input = { width: "100%", padding: "9px 12px", border: "1px solid #e5e7eb", borderRadius: 8, fontSize: "0.82rem" };
