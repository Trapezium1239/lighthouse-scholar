"use client";

import { useEffect, useState, useCallback } from "react";
import AdminLayout from "@/components/AdminLayout";

interface PageSection {
  id: string;
  type: "hero" | "richtext" | "grid" | "cta" | "testimonials" | "instructors" | "courses";
  title?: string;
  subtitle?: string;
  content?: string;
  backgroundColor?: string;
  textAlign?: "left" | "center" | "right";
  buttonText?: string;
  buttonLink?: string;
  items?: { title: string; description: string }[];
  order: number;
}

interface PageContent {
  id: string;
  slug: string;
  title: string;
  metaDescription?: string;
  sections: PageSection[];
  isPublished: boolean;
  updatedAt: string;
}

const SECTION_TYPES: Array<{ type: PageSection["type"]; label: string; icon: string }> = [
  { type: "hero", label: "Hero Banner", icon: "H" },
  { type: "richtext", label: "Rich Text", icon: "T" },
  { type: "grid", label: "Feature Grid", icon: "G" },
  { type: "cta", label: "Call to Action", icon: "C" },
];

export default function PagesAdminPage() {
  const [pages, setPages] = useState<PageContent[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [pageTitle, setPageTitle] = useState("");
  const [pageSlug, setPageSlug] = useState("");
  const [metaDesc, setMetaDesc] = useState("");
  const [isPublished, setIsPublished] = useState(true);
  const [sections, setSections] = useState<PageSection[]>([]);
  const [showForm, setShowForm] = useState(false);

  const authHeader = (): Record<string, string> => {
    const secret = localStorage.getItem("adminSecret");
    return secret ? { Authorization: `Bearer ${secret}` } : {};
  };

  const fetchPages = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/pages", { headers: authHeader() });
      if (res.ok) setPages(await res.json());
    } catch (err) { console.error(err); } finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchPages(); }, [fetchPages]);

  const generateSlug = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "").substring(0, 60);

  const addSection = (type: PageSection["type"]) => {
    const s: PageSection = {
      id: Date.now().toString(36), type, order: sections.length + 1, title: type.toUpperCase(),
    };
    setSections(prev => [...prev, s]);
  };

  const updateSection = (idx: number, updates: Partial<PageSection>) => {
    setSections(prev => prev.map((s, i) => i === idx ? { ...s, ...updates } : s));
  };

  const removeSection = (idx: number) => {
    setSections(prev => prev.filter((_, i) => i !== idx).map((s, i) => ({ ...s, order: i + 1 })));
  };

  const handleSave = async () => {
    if (!pageTitle.trim()) { alert("Title required"); return; }
    setSaving(true);
    try {
      const payload = { title: pageTitle, slug: pageSlug || generateSlug(pageTitle), metaDescription: metaDesc, sections: sections.map((s, i) => ({ ...s, order: i + 1 })), isPublished };
      const url = editingId ? `/api/admin/pages?id=${editingId}` : "/api/admin/pages";
      const method = editingId ? "PUT" : "POST";
      await fetch(url, { method, headers: { "Content-Type": "application/json", ...authHeader() }, body: JSON.stringify(payload) });
      setShowForm(false); fetchPages();
    } catch (err) { alert("Failed"); } finally { setSaving(false); }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Delete?")) return;
    await fetch(`/api/admin/pages?id=${id}`, { method: "DELETE", headers: authHeader() });
    fetchPages();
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
        <h2 style={styles.sectionTitle}>Pages</h2>
        <div style={{ display: "flex", gap: "0.75rem", alignItems: "center" }}>
          <button onClick={handleBackup} style={styles.backupBtn} title="Download full JSON backup">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
          </button>
          <button onClick={() => { setEditingId(null); setPageTitle(""); setPageSlug(""); setMetaDesc(""); setIsPublished(true); setSections([]); setShowForm(true); }} style={styles.addBtn}>+ Create Page</button>
        </div>
      </div>

      {showForm && (
        <div style={styles.formOverlay} onClick={() => setShowForm(false)}>
          <div style={styles.formCard} onClick={e => e.stopPropagation()}>
            <div style={styles.formHeader}>
              <h3>{editingId ? "Edit Page" : "Create Page"}</h3>
              <button onClick={() => setShowForm(false)} style={styles.closeBtn}>X</button>
            </div>
            <div style={styles.form}>
              <div style={styles.formRow}>
                <div style={styles.formGroup}>
                  <label style={styles.label}>Page Title *</label>
                  <input value={pageTitle} onChange={e => { setPageTitle(e.target.value); if (!editingId) setPageSlug(generateSlug(e.target.value)); }} style={styles.input} />
                </div>
                <div style={styles.formGroup}>
                  <label style={styles.label}>Slug</label>
                  <input value={pageSlug} onChange={e => setPageSlug(e.target.value)} style={styles.input} />
                </div>
              </div>
              <div style={styles.formGroup}>
                <label style={styles.label}>Meta Description</label>
                <input value={metaDesc} onChange={e => setMetaDesc(e.target.value)} style={styles.input} />
              </div>
              <label style={styles.checkboxLabel}>
                <input type="checkbox" checked={isPublished} onChange={e => setIsPublished(e.target.checked)} style={styles.checkbox} />
                <span>Published</span>
              </label>
              <div style={{ height: "1px", background: "#e5e7eb" }} />
              <h3 style={{ margin: 0, fontSize: "1.1rem" }}>Sections</h3>
              {sections.map((section, idx) => (
                <div key={section.id} style={{ border: "1px solid #e5e7eb", borderRadius: "10px", padding: "1rem" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                    <span style={{ flex: 1, fontWeight: 500 }}>{section.title || section.type}</span>
                    <button onClick={() => updateSection(idx, { title: prompt("Title:", section.title || "") || section.title })} style={styles.actionBtn}>Edit</button>
                    <button onClick={() => removeSection(idx)} style={{ ...styles.actionBtn, color: "#ef4444" }}>Remove</button>
                  </div>
                </div>
              ))}
              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
                {SECTION_TYPES.map(st => (
                  <button key={st.type} onClick={() => addSection(st.type)} style={styles.addSectionBtn}>{st.icon} {st.label}</button>
                ))}
              </div>
              <div style={styles.formActions}>
                <button onClick={() => setShowForm(false)} style={styles.cancelBtn}>Cancel</button>
                <button onClick={handleSave} disabled={saving} style={styles.submitBtn}>{saving ? "Saving..." : "Save Page"}</button>
              </div>
            </div>
          </div>
        </div>
      )}

      <div style={styles.listWrapper}>
        {pages.length === 0 ? (
          <div style={styles.emptyState}><p>No pages yet</p></div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column" }}>
            {pages.map(page => (
              <div key={page.id} style={styles.listItem}>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600, color: "#111827" }}>{page.title}</div>
                  <div style={{ display: "flex", gap: "0.75rem", marginTop: "0.25rem", alignItems: "center" }}>
                    <span style={{ fontFamily: "monospace", fontSize: "0.8rem", color: "#6b7280" }}>/{page.slug}</span>
                    <span style={{ fontSize: "0.7rem", fontWeight: 600, padding: "0.125rem 0.5rem", borderRadius: "9999px", background: page.isPublished ? "#dcfce7" : "#fef2f2", color: page.isPublished ? "#166534" : "#991b1b" }}>{page.isPublished ? "Published" : "Draft"}</span>
                  </div>
                </div>
                <button onClick={() => handleDelete(page.id)} style={{ ...styles.actionBtn, color: "#ef4444" }}>Delete</button>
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
  formCard: { background: "#fff", borderRadius: "16px", padding: "2rem", width: "100%", maxWidth: "900px", maxHeight: "90vh", overflowY: "auto", boxShadow: "0 20px 60px rgba(0,0,0,0.2)" },
  formHeader: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem", paddingBottom: "1rem", borderBottom: "1px solid #e5e7eb" },
  closeBtn: { width: "36px", height: "36px", borderRadius: "50%", border: "1px solid #e5e7eb", background: "#fff", cursor: "pointer" },
  form: { display: "flex", flexDirection: "column", gap: "1.25rem" },
  formRow: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" },
  formGroup: { display: "flex", flexDirection: "column", gap: "0.5rem" },
  label: { fontWeight: 500, color: "#374151", fontSize: "0.9rem" },
  input: { padding: "0.625rem 0.875rem", border: "1.5px solid #e5e7eb", borderRadius: "8px", fontSize: "0.95rem", fontFamily: "inherit", outline: "none" },
  checkboxLabel: { display: "flex", alignItems: "center", gap: "0.5rem", cursor: "pointer" },
  checkbox: { width: "18px", height: "18px", accentColor: "#0B192C" },
  addSectionBtn: { padding: "0.5rem 1rem", background: "#f3f4f6", border: "1px dashed #d1d5db", borderRadius: "8px", cursor: "pointer", fontSize: "0.85rem", fontWeight: 500 },
  formActions: { display: "flex", justifyContent: "flex-end", gap: "1rem", marginTop: "1rem", paddingTop: "1rem", borderTop: "1px solid #e5e7eb" },
  cancelBtn: { padding: "0.75rem 1.5rem", background: "#f3f4f6", color: "#374151", border: "1px solid #e5e7eb", borderRadius: "8px", fontWeight: 600, cursor: "pointer" },
  submitBtn: { padding: "0.75rem 1.5rem", background: "#0B192C", color: "#fff", border: "none", borderRadius: "8px", fontWeight: 600, cursor: "pointer" },
  listWrapper: { background: "#fff", borderRadius: "12px", border: "1px solid #e5e7eb", overflow: "hidden" },
  emptyState: { textAlign: "center", padding: "4rem 2rem", color: "#6b7280" },
  listItem: { display: "flex", alignItems: "center", justifyContent: "space-between", padding: "1rem 1.5rem", borderBottom: "1px solid #f0f0f0" },
  actionBtn: { padding: "0.5rem 1rem", borderRadius: "8px", border: "1px solid #e5e7eb", background: "#fff", cursor: "pointer", fontSize: "0.85rem", fontWeight: 500 },
};
