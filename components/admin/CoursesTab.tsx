"use client";
import { useState, useEffect, useCallback } from "react";

interface Course {
  id: string;
  slug: string;
  title: string;
  shortDescription: string;
  fullDescription: string;
  heroImage: string;
  gallery: string[];
  price: number;
  currency: "NGN";
  duration: string;
  level: "Basic" | "Master" | "Professional";
  outcomes: string[];
  instructorIds: string[];
  schedule: string;
  isPublished: boolean;
  order: number;
  createdAt: string;
  updatedAt: string;
}

const EMPTY: Partial<Course> = {
  title: "", slug: "", shortDescription: "", fullDescription: "", heroImage: "", price: 0, duration: "12 weeks", level: "Basic", outcomes: [], schedule: "", isPublished: true, gallery: [], instructorIds: [],
};

export function CoursesTab({ isSuper }: { isSuper: boolean }) {
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Partial<Course> | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const fetchCourses = useCallback(async () => {
    setLoading(true);
    try {
      const secret = localStorage.getItem("superSecret") || localStorage.getItem("adminSecret") || "";
      const res = await fetch("/api/admin/courses", { headers: { Authorization: `Bearer ${secret}` }, cache: "no-store" });
      if (res.ok) setCourses(await res.json());
    } catch {}
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchCourses(); }, [fetchCourses]);

  const save = async () => {
    if (!editing?.title) { alert("Title required"); return; }
    setSaving(true);
    try {
      const secret = localStorage.getItem("superSecret") || localStorage.getItem("adminSecret") || "";
      const method = isNew ? "POST" : "PUT";
      const url = isNew ? "/api/admin/courses" : `/api/admin/courses?id=${editing.id}`;
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${secret}` },
        body: JSON.stringify(editing),
      });
      if (!res.ok) throw new Error("Failed");
      setMsg(isNew ? "Course created" : "Course updated");
      setEditing(null);
      setIsNew(false);
      fetchCourses();
      setTimeout(() => setMsg(null), 2000);
    } catch (e: any) { alert(e.message); }
    finally { setSaving(false); }
  };

  const remove = async (id: string) => {
    if (!confirm("Delete this course?")) return;
    try {
      const secret = localStorage.getItem("superSecret") || localStorage.getItem("adminSecret") || "";
      const res = await fetch(`/api/admin/courses?id=${id}`, { method: "DELETE", headers: { Authorization: `Bearer ${secret}` } });
      if (!res.ok) throw new Error("Failed");
      setCourses(c => c.filter(x => x.id !== id));
      setMsg("Course deleted");
      setTimeout(() => setMsg(null), 2000);
    } catch (e: any) { alert(e.message); }
  };

  const togglePublish = async (c: Course) => {
    try {
      const secret = localStorage.getItem("superSecret") || localStorage.getItem("adminSecret") || "";
      await fetch(`/api/admin/courses?id=${c.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${secret}` },
        body: JSON.stringify({ isPublished: !c.isPublished }),
      });
      fetchCourses();
    } catch {}
  };

  if (editing) {
    return (
      <div style={{ padding: "24px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
          <h2 style={{ fontSize: "1.3rem", fontWeight: 800, color: "#0B192C" }}>{isNew ? "New Course" : "Edit Course"}</h2>
          <button onClick={() => { setEditing(null); setIsNew(false); }} style={{ padding: "8px 16px", border: "1px solid #e5e7eb", borderRadius: "8px", background: "#fff", fontWeight: 600 }}>Back</button>
        </div>
        <div style={{ display: "grid", gap: "14px", maxWidth: "700px" }}>
          <Field label="Title *" value={editing.title || ""} onChange={v => setEditing(e => ({ ...e!, title: v }))} />
          <Field label="Slug" value={editing.slug || ""} onChange={v => setEditing(e => ({ ...e!, slug: v }))} />
          <Field label="Short Description" value={editing.shortDescription || ""} onChange={v => setEditing(e => ({ ...e!, shortDescription: v }))} />
          <div>
            <label style={labelStyle}>Full Description</label>
            <textarea value={editing.fullDescription || ""} onChange={e => setEditing(ed => ({ ...ed!, fullDescription: e.target.value }))} rows={4} style={{ ...inputStyle, resize: "vertical" }} />
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
            <Field label="Price (₦)" value={String(editing.price || 0)} onChange={v => setEditing(e => ({ ...e!, price: Number(v) || 0 }))} type="number" />
            <Field label="Duration" value={editing.duration || ""} onChange={v => setEditing(e => ({ ...e!, duration: v }))} />
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
            <div>
              <label style={labelStyle}>Level</label>
              <select value={editing.level || "Basic"} onChange={e => setEditing(ed => ({ ...ed!, level: e.target.value as any }))} style={inputStyle}>
                <option>Basic</option><option>Master</option><option>Professional</option>
              </select>
            </div>
            <Field label="Hero Image URL" value={editing.heroImage || ""} onChange={v => setEditing(e => ({ ...e!, heroImage: v }))} />
          </div>
          <Field label="Schedule" value={editing.schedule || ""} onChange={v => setEditing(e => ({ ...e!, schedule: v }))} />
          <div>
            <label style={labelStyle}>Outcomes (one per line)</label>
            <textarea value={(editing.outcomes || []).join("\n")} onChange={e => setEditing(ed => ({ ...ed!, outcomes: e.target.value.split("\n").filter(Boolean) }))} rows={4} style={{ ...inputStyle, resize: "vertical" }} />
          </div>
          <label style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <input type="checkbox" checked={editing.isPublished !== false} onChange={e => setEditing(ed => ({ ...ed!, isPublished: e.target.checked }))} />
            <span style={{ fontWeight: 600 }}>Published</span>
          </label>
          <button onClick={save} disabled={saving} style={{ padding: "12px", background: "#0B192C", color: "#fff", borderRadius: "8px", fontWeight: 700, border: "none", opacity: saving ? 0.6 : 1 }}>{saving ? "Saving..." : isNew ? "Create Course" : "Save Changes"}</button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ padding: "24px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
        <h2 style={{ fontSize: "1.3rem", fontWeight: 800, color: "#0B192C" }}>Courses ({courses.length})</h2>
        {isSuper && <button onClick={() => { setEditing({ ...EMPTY }); setIsNew(true); }} style={{ padding: "8px 16px", background: "#0B192C", color: "#fff", borderRadius: "8px", fontWeight: 600, border: "none" }}>+ New Course</button>}
      </div>
      {msg && <div style={{ padding: "8px 16px", background: "#dcfce7", color: "#166534", borderRadius: "8px", marginBottom: "12px", fontSize: "0.85rem" }}>{msg}</div>}
      <div style={{ background: "#fff", border: "1px solid #e5e7eb", borderRadius: "12px", overflow: "hidden" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.85rem" }}>
          <thead>
            <tr style={{ background: "#f9fafb" }}>
              <th style={thStyle}>Title</th>
              <th style={thStyle}>Level</th>
              <th style={thStyle}>Price</th>
              <th style={thStyle}>Status</th>
              <th style={{ ...thStyle, textAlign: "center" }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={5} style={{ padding: "24px", textAlign: "center", color: "#6b7280" }}>Loading...</td></tr>
            ) : courses.length === 0 ? (
              <tr><td colSpan={5} style={{ padding: "24px", textAlign: "center", color: "#9ca3af" }}>No courses yet</td></tr>
            ) : courses.sort((a, b) => a.order - b.order).map(c => (
              <tr key={c.id} style={{ borderTop: "1px solid #f3f4f6" }}>
                <td style={{ padding: "10px 12px" }}>
                  <div style={{ fontWeight: 600 }}>{c.title}</div>
                  <div style={{ fontSize: "0.75rem", color: "#9ca3af" }}>{c.slug}</div>
                </td>
                <td style={{ padding: "10px 12px" }}><span style={{ padding: "2px 8px", borderRadius: "999px", fontSize: "0.65rem", fontWeight: 700, background: c.level === "Basic" ? "#dbeafe" : c.level === "Master" ? "#fef3c7" : "#dcfce7", color: c.level === "Basic" ? "#1e40af" : c.level === "Master" ? "#92400e" : "#166534" }}>{c.level}</span></td>
                <td style={{ padding: "10px 12px", fontWeight: 600 }}>₦{c.price?.toLocaleString()}</td>
                <td style={{ padding: "10px 12px" }}><span style={{ padding: "2px 8px", borderRadius: "999px", fontSize: "0.65rem", fontWeight: 700, background: c.isPublished ? "#dcfce7" : "#fee2e2", color: c.isPublished ? "#166534" : "#991b1b" }}>{c.isPublished ? "Live" : "Draft"}</span></td>
                <td style={{ padding: "10px 12px", textAlign: "center" }}>
                  <div style={{ display: "flex", gap: "4px", justifyContent: "center" }}>
                    {isSuper && <button onClick={() => { setEditing(c); setIsNew(false); }} style={editBtn}>Edit</button>}
                    <button onClick={() => togglePublish(c)} style={{ ...editBtn, background: c.isPublished ? "#fef3c7" : "#dcfce7" }}>{c.isPublished ? "Unpublish" : "Publish"}</button>
                    {isSuper && <button onClick={() => remove(c.id)} style={deleteBtn}>Delete</button>}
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
