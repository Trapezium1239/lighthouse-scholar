"use client";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faTrash, faFloppyDisk } from "@fortawesome/free-solid-svg-icons";
import { getAuthSecret } from '@/lib/api';
import { useState, useEffect, useCallback } from "react";
import { PageContent, PageSection } from "@/types";

export function ContentTab({ isSuper }: { isSuper: boolean }) {
  const [pages, setPages] = useState<PageContent[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<PageContent | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const fetchPages = useCallback(async () => {
    setLoading(true);
    try {
      const secret = getAuthSecret();
      const res = await fetch("/api/admin/pages", { headers: { Authorization: `Bearer ${secret}` }, cache: "no-store" });
      if (res.ok) setPages(await res.json());
    } catch (err) { console.error("ContentTab load/mutation failed", err); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchPages(); }, [fetchPages]);

  const save = async () => {
    if (!editing?.title || !editing?.slug) { alert("Title and slug required"); return; }
    setSaving(true);
    try {
      const secret = getAuthSecret();
      const method = isNew ? "POST" : "PUT";
      const url = isNew ? "/api/admin/pages" : `/api/admin/pages?id=${editing.id}`;
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${secret}` },
        body: JSON.stringify(editing),
      });
      if (!res.ok) throw new Error("Failed");
      setMsg(isNew ? "Page created" : "Page updated");
      setEditing(null);
      setIsNew(false);
      fetchPages();
      setTimeout(() => setMsg(null), 2000);
    } catch (e: any) { alert(e.message); }
    finally { setSaving(false); }
  };

  const remove = async (id: string) => {
    if (!confirm("Delete this page?")) return;
    try {
      const secret = getAuthSecret();
      const res = await fetch(`/api/admin/pages?id=${id}`, { method: "DELETE", headers: { Authorization: `Bearer ${secret}` } });
      if (!res.ok) throw new Error("Failed");
      setPages(p => p.filter(x => x.id !== id));
      setMsg("Page deleted");
      setTimeout(() => setMsg(null), 2000);
    } catch (e: any) { alert(e.message); }
  };

  const togglePublish = async (p: PageContent) => {
    try {
      const secret = getAuthSecret();
      await fetch(`/api/admin/pages?id=${p.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${secret}` },
        body: JSON.stringify({ isPublished: !p.isPublished }),
      });
      fetchPages();
    } catch (err) { console.error("ContentTab load/mutation failed", err); }
  };

  if (editing) {
    return (
      <div style={{ padding: "24px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
          <h2 style={{ fontSize: "1.3rem", fontWeight: 800, color: "#0B192C" }}>{isNew ? "New Page" : "Edit Page"}</h2>
          <button onClick={() => { setEditing(null); setIsNew(false); }} style={{ padding: "8px 16px", border: "1px solid #e5e7eb", borderRadius: "8px", background: "#fff", fontWeight: 600 }}>Back</button>
        </div>
        <div style={{ display: "grid", gap: "14px", maxWidth: "700px" }}>
          <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: "12px" }}>
            <Field label="Title *" value={editing.title} onChange={v => setEditing({ ...editing, title: v })} />
            <Field label="Slug *" value={editing.slug} onChange={v => setEditing({ ...editing, slug: v })} />
          </div>
          <Field label="Meta Description" value={editing.metaDescription || ""} onChange={v => setEditing({ ...editing, metaDescription: v })} />
          <label style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <input type="checkbox" checked={editing.isPublished} onChange={e => setEditing({ ...editing, isPublished: e.target.checked })} />
            <span style={{ fontWeight: 600 }}>Published</span>
          </label>
          <div>
            <label style={labelStyle}>Sections ({editing.sections.length})</label>
            <div style={{ border: "1px solid #e5e7eb", borderRadius: "8px", overflow: "hidden" }}>
              {editing.sections.length === 0 ? (
                <div style={{ padding: "16px", textAlign: "center", color: "#9ca3af" }}>No sections</div>
              ) : editing.sections.sort((a, b) => a.order - b.order).map((s, i) => (
                <div key={s.id} style={{ padding: "10px 12px", borderBottom: "1px solid #f3f4f6", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div>
                    <span style={{ fontWeight: 600, fontSize: "0.85rem" }}>{s.title || `Section ${i + 1}`}</span>
                    <span style={{ marginLeft: "8px", fontSize: "0.7rem", color: "#9ca3af", background: "#f3f4f6", padding: "2px 6px", borderRadius: "4px" }}>{s.type}</span>
                  </div>
                  {isSuper && (
                    <button onClick={() => {
                      const newSections = editing.sections.filter(x => x.id !== s.id);
                      setEditing({ ...editing, sections: newSections });
                    }} style={{ padding: "2px 8px", background: "#fee2e2", color: "#991b1b", borderRadius: "4px", fontSize: "0.7rem", fontWeight: 600, border: "none" }}>Remove</button>
                  )}
                </div>
              ))}
            </div>
            {isSuper && (
              <button onClick={() => {
                const newSection: PageSection = {
                  id: Date.now().toString(36),
                  type: "richtext",
                  title: "New Section",
                  content: "",
                  order: editing.sections.length + 1,
                };
                setEditing({ ...editing, sections: [...editing.sections, newSection] });
              }} style={{ marginTop: "8px", padding: "6px 12px", background: "#f3f4f6", borderRadius: "6px", fontSize: "0.8rem", fontWeight: 600, border: "1px dashed #d1d5db", cursor: "pointer" }}>+ Add Section</button>
            )}
          </div>
          <button onClick={save} disabled={saving} style={{ padding: "12px", background: "#0B192C", color: "#fff", borderRadius: "8px", fontWeight: 700, border: "none", opacity: saving ? 0.6 : 1 }}><FontAwesomeIcon icon={faFloppyDisk} style={{ display: "inline", verticalAlign: "-1px", marginRight: 4 }} />{saving ? "Saving..." : isNew ? "Create Page" : "Save Changes"}</button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ padding: "24px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
        <h2 style={{ fontSize: "1.3rem", fontWeight: 800, color: "#0B192C" }}>Pages ({pages.length})</h2>
        {isSuper && <button onClick={() => { setEditing({ id: "", slug: "", title: "", sections: [], isPublished: false, updatedAt: "" }); setIsNew(true); }} style={{ padding: "8px 16px", background: "#0B192C", color: "#fff", borderRadius: "8px", fontWeight: 600, border: "none" }}>+ New Page</button>}
      </div>
      {msg && <div style={{ padding: "8px 16px", background: "#dcfce7", color: "#166534", borderRadius: "8px", marginBottom: "12px", fontSize: "0.85rem" }}>{msg}</div>}
      <div style={{ background: "#fff", border: "1px solid #e5e7eb", borderRadius: "12px", overflow: "hidden" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.85rem" }}>
          <thead>
            <tr style={{ background: "#f9fafb" }}>
              <th style={thStyle}>Title</th>
              <th style={thStyle}>Slug</th>
              <th style={thStyle}>Sections</th>
              <th style={thStyle}>Status</th>
              <th style={{ ...thStyle, textAlign: "center" }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={5} style={{ padding: "24px", textAlign: "center", color: "#6b7280" }}>Loading...</td></tr>
            ) : pages.length === 0 ? (
              <tr><td colSpan={5} style={{ padding: "24px", textAlign: "center", color: "#9ca3af" }}>No pages yet</td></tr>
            ) : pages.map(p => (
              <tr key={p.id} style={{ borderTop: "1px solid #f3f4f6" }}>
                <td style={{ padding: "10px 12px", fontWeight: 600 }}>{p.title}</td>
                <td style={{ padding: "10px 12px", fontFamily: "monospace", fontSize: "0.8rem", color: "#6b7280" }}>/{p.slug}</td>
                <td style={{ padding: "10px 12px" }}>{p.sections?.length || 0}</td>
                <td style={{ padding: "10px 12px" }}><span style={{ padding: "2px 8px", borderRadius: "999px", fontSize: "0.65rem", fontWeight: 700, background: p.isPublished ? "#dcfce7" : "#fef3c7", color: p.isPublished ? "#166534" : "#92400e" }}>{p.isPublished ? "Live" : "Draft"}</span></td>
                <td style={{ padding: "10px 12px", textAlign: "center" }}>
                  <div style={{ display: "flex", gap: "4px", justifyContent: "center" }}>
                    {isSuper && <button onClick={() => { setEditing(p); setIsNew(false); }} style={editBtn}>Edit</button>}
                    <button onClick={() => togglePublish(p)} style={{ ...editBtn, background: p.isPublished ? "#fef3c7" : "#dcfce7" }}>{p.isPublished ? "Unpublish" : "Publish"}</button>
                    {isSuper && <button onClick={() => remove(p.id)} style={deleteBtn}><FontAwesomeIcon icon={faTrash} style={{ display: "inline", verticalAlign: "-1px", marginRight: 3 }} />Delete</button>}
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

function Field({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div>
      <label style={labelStyle}>{label}</label>
      <input type="text" value={value} onChange={e => onChange(e.target.value)} style={inputStyle} />
    </div>
  );
}

const labelStyle = { fontSize: "0.8rem", fontWeight: 600, color: "#374151", display: "block", marginBottom: "4px" };
const inputStyle = { width: "100%", padding: "10px 12px", border: "1px solid #e5e7eb", borderRadius: "8px", fontSize: "0.85rem" };
const thStyle = { padding: "10px 12px", textAlign: "left" as const, fontSize: "0.7rem", fontWeight: 700, color: "#6b7280", textTransform: "uppercase" as const };
const editBtn = { padding: "4px 10px", background: "#dbeafe", borderRadius: "6px", fontSize: "0.7rem", fontWeight: 600, border: "none", cursor: "pointer" as const };
const deleteBtn = { padding: "4px 10px", background: "#fee2e2", color: "#991b1b", borderRadius: "6px", fontSize: "0.7rem", fontWeight: 600, border: "none", cursor: "pointer" as const };
