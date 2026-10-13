"use client";
import { useState, useEffect, useCallback } from "react";
import { getAuthHeaders } from "@/lib/api";
import { SHOWCASE_CATEGORIES, CATEGORY_META } from "@/lib/showcase";

interface Item {
  id: string;
  serial: string;
  initials: string;
  subject: string;
  category: string;
  title: string;
  fileName: string;
  mimeType: string;
  link: string;
  createdAt: string;
}

const inputStyle = { width: "100%", padding: "10px 12px", border: "1px solid #e5e7eb", borderRadius: "8px", fontSize: "0.85rem" };
const labelStyle = { fontSize: "0.8rem", fontWeight: 600, color: "#374151", display: "block", marginBottom: "4px" };

async function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export function ShowcaseTab() {
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null);

  const [fullName, setFullName] = useState("");
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);

  const [editing, setEditing] = useState<Item | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editSerial, setEditSerial] = useState("");
  const [editCategory, setEditCategory] = useState("");
  const [editName, setEditName] = useState("");

  const fetchItems = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/showcase", { headers: getAuthHeaders(), cache: "no-store" });
      if (res.ok) {
        const j = await res.json();
        setItems(j.items || []);
      }
    } catch (err) { console.error("ShowcaseTab load/mutation failed", err); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchItems(); }, [fetchItems]);

  const addItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !title.trim() || !file) {
      setMsg({ text: "Name, title, and a file are required.", ok: false });
      return;
    }
    setSaving(true);
    setMsg(null);
    try {
      const fileBase64 = await fileToBase64(file);
      const res = await fetch("/api/admin/showcase", {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({
          fullName: fullName.trim(),
          title: title.trim(),
          category: category || undefined,
          fileName: file.name,
          fileBase64,
        }),
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error || "Failed");
      setMsg({ text: `Added ${j.item.serial}`, ok: true });
      setFullName(""); setTitle(""); setCategory(""); setFile(null);
      fetchItems();
      setTimeout(() => setMsg(null), 3000);
    } catch (e: any) { setMsg({ text: e.message, ok: false }); }
    finally { setSaving(false); }
  };

  const startEdit = (it: Item) => {
    setEditing(it);
    setEditTitle(it.title);
    setEditSerial(it.serial);
    setEditCategory(it.category);
    setEditName(it.initials.replace(/\./g, " ").trim());
  };

  const saveEdit = async () => {
    if (!editing) return;
    setSaving(true);
    try {
      const res = await fetch("/api/admin/showcase", {
        method: "PUT",
        headers: getAuthHeaders(),
        body: JSON.stringify({ id: editing.id, title: editTitle, serial: editSerial, category: editCategory, fullName: editName }),
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error || "Failed");
      setMsg({ text: "Updated", ok: true });
      setEditing(null);
      fetchItems();
      setTimeout(() => setMsg(null), 2000);
    } catch (e: any) { setMsg({ text: e.message, ok: false }); }
    finally { setSaving(false); }
  };

  const removeItem = async (id: string) => {
    if (!confirm("Remove this showcase item and its file?")) return;
    try {
      const res = await fetch(`/api/admin/showcase?id=${id}`, { method: "DELETE", headers: getAuthHeaders() });
      if (res.ok) { fetchItems(); setMsg({ text: "Removed", ok: true }); setTimeout(() => setMsg(null), 2000); }
      else { const j = await res.json().catch(() => ({})); setMsg({ text: j.error || "Failed", ok: false }); }
    } catch (err) { console.error("ShowcaseTab load/mutation failed", err); setMsg({ text: "Remove failed", ok: false }); }
  };

  return (
    <div style={{ padding: "24px" }}>
      <h2 style={{ fontSize: "1.3rem", fontWeight: 800, color: "#0B192C", marginBottom: 6 }}>Student Showcase ({items.length})</h2>
      <p style={{ fontSize: "0.82rem", color: "#6b7280", marginBottom: 16 }}>
        Add student work. Enter the student&apos;s full name — it&apos;s shown publicly as initials plus a sequential serial. Files are hosted and downloadable from the public Showcase page.
      </p>

      {msg && <div style={{ padding: "8px 16px", background: msg.ok ? "#dcfce7" : "#fee2e2", color: msg.ok ? "#166534" : "#991b1b", borderRadius: "8px", marginBottom: "12px", fontSize: "0.85rem" }}>{msg.text}</div>}

      <form onSubmit={addItem} style={{ background: "#fff", border: "1px solid #e5e7eb", borderRadius: "12px", padding: "18px", marginBottom: "16px" }}>
        <div style={{ display: "grid", gap: "14px", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))" }}>
          <div>
            <label style={labelStyle}>Student Full Name *</label>
            <input value={fullName} onChange={e => setFullName(e.target.value)} placeholder="e.g. Adeleke Blessing" style={inputStyle} />
          </div>
          <div>
            <label style={labelStyle}>Title *</label>
            <input value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. Word Assignment 1" style={inputStyle} />
          </div>
          <div>
            <label style={labelStyle}>Category (inferred from file if blank)</label>
            <select value={category} onChange={e => setCategory(e.target.value)} style={inputStyle}>
              <option value="">Auto</option>
              {SHOWCASE_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label style={labelStyle}>File (max 14MB)</label>
            <input type="file" accept=".docx,.doc,.pptx,.ppt,.xlsx,.xls,.csv,.pdf" onChange={e => setFile(e.target.files?.[0] || null)} style={inputStyle} />
          </div>
        </div>
        <button type="submit" disabled={saving} style={{ marginTop: "14px", padding: "10px 20px", background: "#0B192C", color: "#fff", borderRadius: "8px", fontWeight: 700, border: "none", cursor: saving ? "default" : "pointer", opacity: saving ? 0.6 : 1 }}>
          {saving ? "Uploading..." : "Add to Showcase"}
        </button>
      </form>

      {editing && (
        <div style={{ background: "#fff", border: "1px solid #e5e7eb", borderRadius: "12px", padding: "18px", marginBottom: "16px" }}>
          <h3 style={{ fontSize: "1rem", fontWeight: 800, color: "#0B192C", marginTop: 0 }}>Edit {editing.serial}</h3>
          <div style={{ display: "grid", gap: "12px", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))" }}>
            <div>
              <label style={labelStyle}>Student Name</label>
              <input value={editName} onChange={e => setEditName(e.target.value)} style={inputStyle} />
            </div>
            <div>
              <label style={labelStyle}>Title</label>
              <input value={editTitle} onChange={e => setEditTitle(e.target.value)} style={inputStyle} />
            </div>
            <div>
              <label style={labelStyle}>Serial</label>
              <input value={editSerial} onChange={e => setEditSerial(e.target.value)} style={inputStyle} />
            </div>
            <div>
              <label style={labelStyle}>Category</label>
              <select value={editCategory} onChange={e => setEditCategory(e.target.value)} style={inputStyle}>
                {SHOWCASE_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>
          <div style={{ display: "flex", gap: "10px", marginTop: "14px" }}>
            <button onClick={saveEdit} disabled={saving} style={{ padding: "10px 20px", background: "#16a34a", color: "#fff", borderRadius: "8px", fontWeight: 700, border: "none", cursor: saving ? "default" : "pointer" }}>Save</button>
            <button onClick={() => setEditing(null)} style={{ padding: "10px 20px", background: "#6b7280", color: "#fff", borderRadius: "8px", fontWeight: 700, border: "none", cursor: "pointer" }}>Cancel</button>
          </div>
        </div>
      )}

      <div style={{ background: "#fff", border: "1px solid #e5e7eb", borderRadius: "12px", overflow: "hidden" }}>
        {loading ? (
          <p style={{ padding: "24px", color: "#6b7280" }}>Loading...</p>
        ) : items.length === 0 ? (
          <p style={{ padding: "24px", textAlign: "center", color: "#6b7280" }}>No showcase items yet.</p>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.85rem" }}>
              <thead>
                <tr style={{ background: "#f9fafb" }}>
                  <th style={{ padding: "10px 12px", textAlign: "left", fontSize: "0.7rem", fontWeight: 700, color: "#6b7280", textTransform: "uppercase" }}>Serial</th>
                  <th style={{ padding: "10px 12px", textAlign: "left", fontSize: "0.7rem", fontWeight: 700, color: "#6b7280", textTransform: "uppercase" }}>Student</th>
                  <th style={{ padding: "10px 12px", textAlign: "left", fontSize: "0.7rem", fontWeight: 700, color: "#6b7280", textTransform: "uppercase" }}>Title</th>
                  <th style={{ padding: "10px 12px", textAlign: "left", fontSize: "0.7rem", fontWeight: 700, color: "#6b7280", textTransform: "uppercase" }}>Category</th>
                  <th style={{ padding: "10px 12px", textAlign: "left", fontSize: "0.7rem", fontWeight: 700, color: "#6b7280", textTransform: "uppercase" }}>File</th>
                  <th style={{ padding: "10px 12px", textAlign: "center", fontSize: "0.7rem", fontWeight: 700, color: "#6b7280", textTransform: "uppercase" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((it) => (
                  <tr key={it.id} style={{ borderTop: "1px solid #f3f4f6" }}>
                    <td style={{ padding: "10px 12px", fontFamily: "monospace", fontWeight: 600 }}>{it.serial}</td>
                    <td style={{ padding: "10px 12px", fontWeight: 600 }}>{it.initials}</td>
                    <td style={{ padding: "10px 12px" }}>{it.title}</td>
                    <td style={{ padding: "10px 12px" }}>
                      <span style={{ padding: "2px 8px", borderRadius: "999px", fontSize: "0.65rem", fontWeight: 700, ...(CATEGORY_META[it.category as keyof typeof CATEGORY_META]?.badge ? { background: "#eef2ff", color: "#4338ca" } : {}) }}>
                        {it.category}
                      </span>
                    </td>
                    <td style={{ padding: "10px 12px", fontSize: "0.8rem", color: "#6b7280" }}>{it.fileName}</td>
                    <td style={{ padding: "10px 12px", textAlign: "center" }}>
                      <button onClick={() => startEdit(it)} style={{ padding: "4px 10px", background: "#dbeafe", borderRadius: "6px", fontSize: "0.7rem", fontWeight: 600, border: "none", cursor: "pointer", marginRight: 4 }}>Edit</button>
                      <a href={it.link} target="_blank" rel="noopener noreferrer" style={{ padding: "4px 10px", background: "#dcfce7", borderRadius: "6px", fontSize: "0.7rem", fontWeight: 600, textDecoration: "none", color: "#166534", marginRight: 4 }}>View</a>
                      <button onClick={() => removeItem(it.id)} style={{ padding: "4px 10px", background: "#fee2e2", color: "#991b1b", borderRadius: "6px", fontSize: "0.7rem", fontWeight: 600, border: "none", cursor: "pointer" }}>Remove</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
