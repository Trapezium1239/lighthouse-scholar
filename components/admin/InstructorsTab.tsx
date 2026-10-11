"use client";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faTrash, faFloppyDisk } from "@fortawesome/free-solid-svg-icons";
import { getAuthSecret } from '@/lib/api';
import { useState, useEffect, useCallback } from "react";
import { Instructor } from "@/types";

const EMPTY: Partial<Instructor> = {
  name: "", title: "", bio: "", photo: "", specialties: [], social: {}, gallery: [], isActive: true,
};

export function InstructorsTab({ isSuper }: { isSuper: boolean }) {
  const [instructors, setInstructors] = useState<Instructor[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Partial<Instructor> | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const fetchInstructors = useCallback(async () => {
    setLoading(true);
    try {
      const secret = getAuthSecret();
      const res = await fetch("/api/admin/instructors", { headers: { Authorization: `Bearer ${secret}` }, cache: "no-store" });
      if (res.ok) setInstructors(await res.json());
    } catch (err) { console.error("InstructorsTab load/mutation failed", err); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchInstructors(); }, [fetchInstructors]);

  const save = async () => {
    if (!editing?.name) { alert("Name required"); return; }
    setSaving(true);
    try {
      const secret = getAuthSecret();
      const method = isNew ? "POST" : "PUT";
      const url = isNew ? "/api/admin/instructors" : `/api/admin/instructors?id=${editing.id}`;
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${secret}` },
        body: JSON.stringify(editing),
      });
      if (!res.ok) throw new Error("Failed");
      setMsg(isNew ? "Instructor added" : "Instructor updated");
      setEditing(null);
      setIsNew(false);
      fetchInstructors();
      setTimeout(() => setMsg(null), 2000);
    } catch (e: any) { alert(e.message); }
    finally { setSaving(false); }
  };

  const remove = async (id: string) => {
    if (!confirm("Delete this instructor?")) return;
    try {
      const secret = getAuthSecret();
      const res = await fetch(`/api/admin/instructors?id=${id}`, { method: "DELETE", headers: { Authorization: `Bearer ${secret}` } });
      if (!res.ok) throw new Error("Failed");
      setInstructors(c => c.filter(x => x.id !== id));
      setMsg("Instructor deleted");
      setTimeout(() => setMsg(null), 2000);
    } catch (e: any) { alert(e.message); }
  };

  const toggleActive = async (inst: Instructor) => {
    try {
      const secret = getAuthSecret();
      await fetch(`/api/admin/instructors?id=${inst.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${secret}` },
        body: JSON.stringify({ isActive: !inst.isActive }),
      });
      fetchInstructors();
    } catch (err) { console.error("InstructorsTab load/mutation failed", err); }
  };

  if (editing) {
    return (
      <div style={{ padding: "24px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
          <h2 style={{ fontSize: "1.3rem", fontWeight: 800, color: "#0B192C" }}>{isNew ? "New Instructor" : "Edit Instructor"}</h2>
          <button onClick={() => { setEditing(null); setIsNew(false); }} style={{ padding: "8px 16px", border: "1px solid #e5e7eb", borderRadius: "8px", background: "#fff", fontWeight: 600 }}>Back</button>
        </div>
        <div style={{ display: "grid", gap: "14px", maxWidth: "700px" }}>
          <Field label="Name *" value={editing.name || ""} onChange={v => setEditing(e => ({ ...e!, name: v }))} />
          <Field label="Title / Role" value={editing.title || ""} onChange={v => setEditing(e => ({ ...e!, title: v }))} />
          <Field label="Photo URL" value={editing.photo || ""} onChange={v => setEditing(e => ({ ...e!, photo: v }))} />
          <div>
            <label style={labelStyle}>Bio</label>
            <textarea value={editing.bio || ""} onChange={e => setEditing(ed => ({ ...ed!, bio: e.target.value }))} rows={4} style={{ ...inputStyle, resize: "vertical" }} />
          </div>
          <Field label="Specialties (comma-separated)" value={(editing.specialties || []).join(", ")} onChange={v => setEditing(e => ({ ...e!, specialties: v.split(",").map(s => s.trim()).filter(Boolean) }))} />
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "12px" }}>
            <Field label="LinkedIn" value={editing.social?.linkedin || ""} onChange={v => setEditing(e => ({ ...e!, social: { ...e!.social, linkedin: v } }))} />
            <Field label="Twitter" value={editing.social?.twitter || ""} onChange={v => setEditing(e => ({ ...e!, social: { ...e!.social, twitter: v } }))} />
            <Field label="Website" value={editing.social?.website || ""} onChange={v => setEditing(e => ({ ...e!, social: { ...e!.social, website: v } }))} />
          </div>
          <label style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <input type="checkbox" checked={editing.isActive !== false} onChange={e => setEditing(ed => ({ ...ed!, isActive: e.target.checked }))} />
            <span style={{ fontWeight: 600 }}>Active (visible on site)</span>
          </label>
          <button onClick={save} disabled={saving} style={{ padding: "12px", background: "#0B192C", color: "#fff", borderRadius: "8px", fontWeight: 700, border: "none", opacity: saving ? 0.6 : 1 }}><FontAwesomeIcon icon={faFloppyDisk} style={{ display: "inline", verticalAlign: "-1px", marginRight: 4 }} />{saving ? "Saving..." : isNew ? "Add Instructor" : "Save Changes"}</button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ padding: "24px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
        <h2 style={{ fontSize: "1.3rem", fontWeight: 800, color: "#0B192C" }}>Instructors ({instructors.length})</h2>
        {isSuper && <button onClick={() => { setEditing({ ...EMPTY }); setIsNew(true); }} style={{ padding: "8px 16px", background: "#0B192C", color: "#fff", borderRadius: "8px", fontWeight: 600, border: "none" }}>+ New Instructor</button>}
      </div>
      {msg && <div style={{ padding: "8px 16px", background: "#dcfce7", color: "#166534", borderRadius: "8px", marginBottom: "12px", fontSize: "0.85rem" }}>{msg}</div>}
      <div style={{ background: "#fff", border: "1px solid #e5e7eb", borderRadius: "12px", overflow: "hidden" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.85rem" }}>
          <thead>
            <tr style={{ background: "#f9fafb" }}>
              <th style={thStyle}>Name</th>
              <th style={thStyle}>Title</th>
              <th style={thStyle}>Specialties</th>
              <th style={thStyle}>Status</th>
              <th style={{ ...thStyle, textAlign: "center" }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={5} style={{ padding: "24px", textAlign: "center", color: "#6b7280" }}>Loading...</td></tr>
            ) : instructors.length === 0 ? (
              <tr><td colSpan={5} style={{ padding: "24px", textAlign: "center", color: "#9ca3af" }}>No instructors yet</td></tr>
            ) : instructors.sort((a, b) => a.order - b.order).map(inst => (
              <tr key={inst.id} style={{ borderTop: "1px solid #f3f4f6" }}>
                <td style={{ padding: "10px 12px", fontWeight: 600 }}>{inst.name}</td>
                <td style={{ padding: "10px 12px", color: "#6b7280" }}>{inst.title}</td>
                <td style={{ padding: "10px 12px" }}>{(inst.specialties || []).slice(0, 2).join(", ")}{(inst.specialties || []).length > 2 ? "..." : ""}</td>
                <td style={{ padding: "10px 12px" }}><span style={{ padding: "2px 8px", borderRadius: "999px", fontSize: "0.65rem", fontWeight: 700, background: inst.isActive ? "#dcfce7" : "#fee2e2", color: inst.isActive ? "#166534" : "#991b1b" }}>{inst.isActive ? "Active" : "Inactive"}</span></td>
                <td style={{ padding: "10px 12px", textAlign: "center" }}>
                  <div style={{ display: "flex", gap: "4px", justifyContent: "center" }}>
                    {isSuper && <button onClick={() => { setEditing(inst); setIsNew(false); }} style={editBtn}>Edit</button>}
                    <button onClick={() => toggleActive(inst)} style={{ ...editBtn, background: inst.isActive ? "#fef3c7" : "#dcfce7" }}>{inst.isActive ? "Hide" : "Show"}</button>
                    {isSuper && <button onClick={() => remove(inst.id)} style={deleteBtn}><FontAwesomeIcon icon={faTrash} style={{ display: "inline", verticalAlign: "-1px", marginRight: 3 }} />Delete</button>}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Field({ label, value, onChange, type = "text" }: { label: string; value: string; onChange: (v: string) => void; type?: string }) {
  return (
    <div>
      <label style={labelStyle}>{label}</label>
      <input type={type} value={value} onChange={e => onChange(e.target.value)} style={inputStyle} />
    </div>
  );
}

const labelStyle = { fontSize: "0.8rem", fontWeight: 600, color: "#374151", display: "block", marginBottom: "4px" };
const inputStyle = { width: "100%", padding: "10px 12px", border: "1px solid #e5e7eb", borderRadius: "8px", fontSize: "0.85rem" };
const thStyle = { padding: "10px 12px", textAlign: "left" as const, fontSize: "0.7rem", fontWeight: 700, color: "#6b7280", textTransform: "uppercase" as const };
const editBtn = { padding: "4px 10px", background: "#dbeafe", borderRadius: "6px", fontSize: "0.7rem", fontWeight: 600, border: "none", cursor: "pointer" as const };
const deleteBtn = { padding: "4px 10px", background: "#fee2e2", color: "#991b1b", borderRadius: "6px", fontSize: "0.7rem", fontWeight: 600, border: "none", cursor: "pointer" as const };
