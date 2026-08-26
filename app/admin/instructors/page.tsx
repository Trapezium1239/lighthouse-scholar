"use client";

import { useEffect, useState, useCallback } from "react";
import AdminLayout from "@/components/AdminLayout";

interface Instructor {
  id: string;
  name: string;
  title: string;
  bio: string;
  photo: string;
  gallery: string[];
  specialties: string[];
  social: { linkedin?: string; twitter?: string; website?: string };
  order: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

interface FormData {
  name: string;
  title: string;
  bio: string;
  photo: string;
  gallery: string[];
  specialties: string;
  social: { linkedin: string; twitter: string; website: string };
  isActive: boolean;
}

const emptyForm: FormData = {
  name: "", title: "", bio: "", photo: "", gallery: [], specialties: "",
  social: { linkedin: "", twitter: "", website: "" }, isActive: true,
};

export default function InstructorsAdminPage() {
  const [instructors, setInstructors] = useState<Instructor[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormData>(emptyForm);
  const [errors, setErrors] = useState<Partial<FormData>>({});

  const authHeader = (): Record<string, string> => {
    const secret = localStorage.getItem("adminSecret");
    return secret ? { Authorization: `Bearer ${secret}` } : {};
  };

  const fetchInstructors = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/instructors", { headers: authHeader() });
      if (res.ok) setInstructors(await res.json());
    } catch (err) { console.error(err); } finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchInstructors(); }, [fetchInstructors]);

  const validateForm = (): boolean => {
    const e: Partial<FormData> = {};
    if (!form.name.trim()) e.name = "Required";
    if (!form.title.trim()) e.title = "Required";
    if (!form.bio.trim()) e.bio = "Required";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;
    setSaving(true);
    try {
      const url = editingId ? `/api/admin/instructors?id=${editingId}` : "/api/admin/instructors";
      const method = editingId ? "PUT" : "POST";
      const payload = {
        ...form,
        specialties: form.specialties.split(",").map(s => s.trim()).filter(Boolean),
        gallery: form.gallery.filter(Boolean),
      };
      const res = await fetch(url, { method, headers: { "Content-Type": "application/json", ...authHeader() }, body: JSON.stringify(payload) });
      if (!res.ok) throw new Error("Save failed");
      setShowForm(false); setEditingId(null); setForm(emptyForm); fetchInstructors();
    } catch (err) { alert(err instanceof Error ? err.message : "Failed"); } finally { setSaving(false); }
  };

  const handleEdit = (inst: Instructor) => {
    setForm({ name: inst.name, title: inst.title, bio: inst.bio, photo: inst.photo, gallery: inst.gallery, specialties: inst.specialties.join(", "), social: { linkedin: inst.social.linkedin || "", twitter: inst.social.twitter || "", website: inst.social.website || "" }, isActive: inst.isActive });
    setEditingId(inst.id); setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Delete this instructor?")) return;
    await fetch(`/api/admin/instructors?id=${id}`, { method: "DELETE", headers: authHeader() });
    fetchInstructors();
  };

  const handleImageUpload = async (field: "photo" | "gallery") => {
    const input = document.createElement("input");
    input.type = "file"; input.accept = "image/*"; input.multiple = field === "gallery";
    input.onchange = async (event) => {
      const files = (event.target as HTMLInputElement).files;
      if (!files) return;
      for (const file of Array.from(files)) {
        const fd = new FormData(); fd.append("file", file); fd.append("folder", "lighthouse-scholar/instructors");
        const res = await fetch("/api/admin/upload", { method: "POST", headers: authHeader(), body: fd });
        if (res.ok) {
          const r = await res.json();
          if (field === "photo") setForm(p => ({ ...p, photo: r.url }));
          else setForm(p => ({ ...p, gallery: [...p.gallery, r.url] }));
        }
      }
    };
    input.click();
  };

  const handleBackup = async () => {
    try {
      const res = await fetch("/api/admin/backup", { headers: authHeader() });
      if (!res.ok) throw new Error("Backup failed");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `lighthouse-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      alert("Backup failed: " + (err instanceof Error ? err.message : String(err)));
    }
  };

  if (loading) return <AdminLayout isAdmin={true} onLogout={() => {}}><div style={{ textAlign: "center", padding: "4rem", color: "#6b7280" }}>Loading...</div></AdminLayout>;

  return (
    <AdminLayout isAdmin={true} onLogout={() => {}}>
      <div style={styles.headerActions}>
        <h2 style={styles.sectionTitle}>Instructors</h2>
        <div style={{ display: "flex", gap: "0.75rem", alignItems: "center" }}>
          <button onClick={handleBackup} style={styles.backupBtn} title="Download full JSON backup">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
          </button>
          <button onClick={() => { setEditingId(null); setForm(emptyForm); setShowForm(true); }} style={styles.addBtn}>+ Add Instructor</button>
        </div>
      </div>

      {showForm && (
        <div style={styles.formOverlay} onClick={() => setShowForm(false)}>
          <div style={styles.formCard} onClick={e => e.stopPropagation()}>
            <div style={styles.formHeader}>
              <h3>{editingId ? "Edit Instructor" : "Add Instructor"}</h3>
              <button onClick={() => setShowForm(false)} style={styles.closeBtn}>X</button>
            </div>
            <form onSubmit={handleSubmit} style={styles.form}>
              <div style={styles.formRow}>
                <div style={styles.formGroup}>
                  <label style={styles.label}>Name *</label>
                  <input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} style={styles.input} required />
                </div>
                <div style={styles.formGroup}>
                  <label style={styles.label}>Title *</label>
                  <input value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} style={styles.input} required />
                </div>
              </div>
              <div style={styles.formGroup}>
                <label style={styles.label}>Bio *</label>
                <textarea value={form.bio} onChange={e => setForm({ ...form, bio: e.target.value })} style={styles.textarea} rows={4} required />
              </div>
              <div style={styles.formGroup}>
                <label style={styles.label}>Specialties (comma-separated)</label>
                <input value={form.specialties} onChange={e => setForm({ ...form, specialties: e.target.value })} style={styles.input} placeholder="React, Node.js" />
              </div>
              <div style={styles.formGroup}>
                <label style={styles.label}>Profile Photo</label>
                <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
                  {form.photo && <img src={form.photo} alt="" style={{ width: "80px", height: "80px", borderRadius: "50%", objectFit: "cover" }} />}
                  <button type="button" onClick={() => handleImageUpload("photo")} style={styles.uploadBtn}>{form.photo ? "Change Photo" : "Upload Photo"}</button>
                </div>
              </div>
              <div style={styles.formRow}>
                <div style={styles.formGroup}>
                  <label style={styles.label}>LinkedIn</label>
                  <input value={form.social.linkedin} onChange={e => setForm({ ...form, social: { ...form.social, linkedin: e.target.value } })} style={styles.input} />
                </div>
                <div style={styles.formGroup}>
                  <label style={styles.label}>Twitter</label>
                  <input value={form.social.twitter} onChange={e => setForm({ ...form, social: { ...form.social, twitter: e.target.value } })} style={styles.input} />
                </div>
                <div style={styles.formGroup}>
                  <label style={styles.label}>Website</label>
                  <input value={form.social.website} onChange={e => setForm({ ...form, social: { ...form.social, website: e.target.value } })} style={styles.input} />
                </div>
              </div>
              <div style={styles.formGroup}>
                <label style={styles.checkboxLabel}>
                  <input type="checkbox" checked={form.isActive} onChange={e => setForm({ ...form, isActive: e.target.checked })} style={styles.checkbox} />
                  <span>Active (visible on site)</span>
                </label>
              </div>
              <div style={styles.formActions}>
                <button type="button" onClick={() => setShowForm(false)} style={styles.cancelBtn}>Cancel</button>
                <button type="submit" disabled={saving} style={styles.submitBtn}>{saving ? "Saving..." : "Save"}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div style={styles.listWrapper}>
        {instructors.length === 0 ? (
          <div style={styles.emptyState}><p>No instructors yet</p></div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column" }}>
            {instructors.map(inst => (
              <div key={inst.id} style={styles.listItem}>
                <div style={{ display: "flex", alignItems: "center", gap: "1rem", flex: 1 }}>
                  {inst.photo ? <img src={inst.photo} alt="" style={{ width: "56px", height: "56px", borderRadius: "50%", objectFit: "cover" }} /> : <div style={{ width: "56px", height: "56px", borderRadius: "50%", background: "#f3f4f6" }} />}
                  <div>
                    <div style={{ fontWeight: 600, color: "#111827" }}>{inst.name}</div>
                    <div style={{ fontSize: "0.9rem", color: "#6b7280" }}>{inst.title}</div>
                    <div style={{ display: "flex", gap: "0.75rem", marginTop: "0.25rem" }}>
                      <span style={{ fontSize: "0.7rem", fontWeight: 600, padding: "0.125rem 0.5rem", borderRadius: "9999px", background: inst.isActive ? "#dcfce7" : "#fef2f2", color: inst.isActive ? "#166534" : "#991b1b" }}>{inst.isActive ? "Active" : "Inactive"}</span>
                    </div>
                  </div>
                </div>
                <div style={{ display: "flex", gap: "0.5rem" }}>
                  <button onClick={() => handleEdit(inst)} style={styles.actionBtn}>Edit</button>
                  <button onClick={() => handleDelete(inst.id)} style={{ ...styles.actionBtn, color: "#ef4444" }}>Delete</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}

const styles: Record<string, React.CSSProperties> = {
  headerActions: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "2rem" },
  sectionTitle: { margin: 0, fontSize: "1.75rem", fontWeight: 700, color: "#111827" },
  addBtn: { padding: "0.75rem 1.5rem", background: "#0B192C", color: "#fff", border: "none", borderRadius: "10px", fontWeight: 600, cursor: "pointer" },
  backupBtn: { padding: "0.5rem", background: "#f3f4f6", color: "#374151", border: "1px solid #e5e7eb", borderRadius: "8px", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", transition: "background 0.2s" },
  formOverlay: { position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "flex-start", justifyContent: "center", padding: "2rem 1rem", zIndex: 200, overflowY: "auto" },
  formCard: { background: "#fff", borderRadius: "16px", padding: "2rem", width: "100%", maxWidth: "800px", maxHeight: "90vh", overflowY: "auto", boxShadow: "0 20px 60px rgba(0,0,0,0.2)" },
  formHeader: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem", paddingBottom: "1rem", borderBottom: "1px solid #e5e7eb" },
  closeBtn: { width: "36px", height: "36px", borderRadius: "50%", border: "1px solid #e5e7eb", background: "#fff", cursor: "pointer" },
  form: { display: "flex", flexDirection: "column", gap: "1.5rem" },
  formRow: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" },
  formGroup: { display: "flex", flexDirection: "column", gap: "0.5rem" },
  label: { fontWeight: 500, color: "#374151", fontSize: "0.95rem" },
  input: { padding: "0.75rem 1rem", border: "1.5px solid #e5e7eb", borderRadius: "10px", fontSize: "1rem", fontFamily: "inherit", outline: "none" },
  textarea: { padding: "0.75rem 1rem", border: "1.5px solid #e5e7eb", borderRadius: "10px", fontSize: "1rem", fontFamily: "inherit", resize: "vertical", minHeight: "100px" },
  checkboxLabel: { display: "flex", alignItems: "center", gap: "0.5rem", cursor: "pointer" },
  checkbox: { width: "18px", height: "18px", accentColor: "#0B192C" },
  uploadBtn: { padding: "0.625rem 1.25rem", background: "#f3f4f6", color: "#374151", border: "1px solid #e5e7eb", borderRadius: "8px", fontWeight: 500, cursor: "pointer" },
  formActions: { display: "flex", justifyContent: "flex-end", gap: "1rem", marginTop: "1rem", paddingTop: "1rem", borderTop: "1px solid #e5e7eb" },
  cancelBtn: { padding: "0.75rem 1.5rem", background: "#f3f4f6", color: "#374151", border: "1px solid #e5e7eb", borderRadius: "8px", fontWeight: 600, cursor: "pointer" },
  submitBtn: { padding: "0.75rem 1.5rem", background: "#0B192C", color: "#fff", border: "none", borderRadius: "8px", fontWeight: 600, cursor: "pointer" },
  listWrapper: { background: "#fff", borderRadius: "12px", border: "1px solid #e5e7eb", overflow: "hidden" },
  emptyState: { textAlign: "center", padding: "4rem 2rem", color: "#6b7280" },
  listItem: { display: "flex", alignItems: "center", gap: "1rem", padding: "1rem 1.5rem", borderBottom: "1px solid #f0f0f0" },
  actionBtn: { padding: "0.5rem 1rem", borderRadius: "8px", border: "1px solid #e5e7eb", background: "#fff", cursor: "pointer", fontSize: "0.85rem", fontWeight: 500 },
};
