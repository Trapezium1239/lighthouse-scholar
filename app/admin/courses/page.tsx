"use client";

import { useEffect, useState, useCallback } from "react";
import AdminLayout from "@/components/AdminLayout";

interface Course {
  id: string;
  slug: string;
  title: string;
  shortDescription: string;
  fullDescription: string;
  heroImage: string;
  gallery: string[];
  price: number;
  currency: string;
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

interface Instructor {
  id: string;
  name: string;
}

interface FormData {
  title: string;
  slug: string;
  shortDescription: string;
  fullDescription: string;
  heroImage: string;
  gallery: string[];
  price: number;
  currency: string;
  duration: string;
  level: "Basic" | "Master" | "Professional";
  outcomes: string;
  instructorIds: string[];
  schedule: string;
  isPublished: boolean;
}

const emptyForm: FormData = {
  title: "",
  slug: "",
  shortDescription: "",
  fullDescription: "",
  heroImage: "",
  gallery: [],
  price: 0,
  currency: "NGN",
  duration: "",
  level: "Basic",
  outcomes: "",
  instructorIds: [],
  schedule: "",
  isPublished: true,
};

export default function CoursesAdminPage() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [instructors, setInstructors] = useState<Instructor[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormData>(emptyForm);
  const [errors, setErrors] = useState<Partial<FormData>>({});
  const [dragOver, setDragOver] = useState<string | null>(null);

  const authHeader = (): Record<string, string> => {
    const secret = localStorage.getItem("adminSecret");
    return secret ? { Authorization: `Bearer ${secret}` } : {};
  };

  const fetchCourses = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/courses", { headers: authHeader() });
      if (res.ok) {
        const data = await res.json();
        setCourses(data);
      }
    } catch (err) {
      console.error("Failed to fetch courses:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchInstructors = useCallback(async () => {
    try {
      const res = await fetch("/api/public/instructors");
      if (res.ok) {
        const data: Array<{ id: string; name: string; title: string; bio: string; photo: string }> = await res.json();
        setInstructors(data.map((i) => ({ id: i.id, name: i.name })));
      }
    } catch (err) {
      console.error("Failed to fetch instructors:", err);
    }
  }, []);

  useEffect(() => {
    fetchCourses();
    fetchInstructors();
  }, [fetchCourses, fetchInstructors]);

  const generateSlug = (title: string) => {
    return title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "").substring(0, 60);
  };

  const validateForm = (): boolean => {
    const newErrors: Partial<FormData> = {};
    if (!form.title.trim()) newErrors.title = "Title is required";
    if (!form.shortDescription.trim()) newErrors.shortDescription = "Short description is required";
    if (!form.fullDescription.trim()) newErrors.fullDescription = "Full description is required";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;
    setSaving(true);
    try {
      const url = editingId ? `/api/admin/courses?id=${editingId}` : "/api/admin/courses";
      const method = editingId ? "PUT" : "POST";
      const payload = {
        ...form,
        price: Number(form.price),
        outcomes: form.outcomes.split(",").map(s => s.trim()).filter(Boolean),
        gallery: form.gallery.filter(Boolean),
        instructorIds: form.instructorIds,
      };
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json", ...authHeader() },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error("Save failed");
      setShowForm(false);
      setEditingId(null);
      setForm(emptyForm);
      fetchCourses();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to save");
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (course: Course) => {
    setForm({
      title: course.title,
      slug: course.slug,
      shortDescription: course.shortDescription,
      fullDescription: course.fullDescription,
      heroImage: course.heroImage,
      gallery: course.gallery,
      price: course.price,
      currency: course.currency,
      duration: course.duration,
      level: course.level,
      outcomes: course.outcomes.join(", "),
      instructorIds: course.instructorIds,
      schedule: course.schedule,
      isPublished: course.isPublished,
    });
    setEditingId(course.id);
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Delete this course?")) return;
    try {
      const res = await fetch(`/api/admin/courses?id=${id}`, { method: "DELETE", headers: authHeader() });
      if (!res.ok) throw new Error("Delete failed");
      fetchCourses();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to delete");
    }
  };

  const handleReorder = async (fromIndex: number, toIndex: number) => {
    const newOrder = [...courses];
    const [moved] = newOrder.splice(fromIndex, 1);
    newOrder.splice(toIndex, 0, moved);
    newOrder.forEach((course, i) => { course.order = i + 1; });
    setCourses(newOrder);
    try {
      await fetch("/api/admin/courses", {
        method: "PUT",
        headers: { "Content-Type": "application/json", ...authHeader() },
        body: JSON.stringify({ reorder: newOrder.map(c => c.id) }),
      });
    } catch (err) {
      console.error("Reorder failed:", err);
      fetchCourses();
    }
  };

  const handleDragStart = (e: React.DragEvent, index: number) => {
    e.dataTransfer.setData("text/plain", index.toString());
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    setDragOver(index.toString());
  };

  const handleDragLeave = () => setDragOver(null);

  const handleDrop = (e: React.DragEvent, toIndex: number) => {
    e.preventDefault();
    const fromIndex = parseInt(e.dataTransfer.getData("text/plain"), 10);
    if (fromIndex !== toIndex) handleReorder(fromIndex, toIndex);
    setDragOver(null);
  };

  const handleImageUpload = async (field: "heroImage" | "gallery") => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/*";
    input.multiple = field === "gallery";
    input.onchange = async (event) => {
      const files = (event.target as HTMLInputElement).files;
      if (!files || files.length === 0) return;
      for (const file of Array.from(files)) {
        const formData = new FormData();
        formData.append("file", file);
        formData.append("folder", "lighthouse-scholar/courses");
        try {
          const res = await fetch("/api/admin/upload", { method: "POST", headers: authHeader(), body: formData });
          if (!res.ok) throw new Error("Upload failed");
          const result = await res.json();
          if (field === "heroImage") {
            setForm(prev => ({ ...prev, heroImage: result.url }));
          } else {
            setForm(prev => ({ ...prev, gallery: [...prev.gallery, result.url] }));
          }
        } catch (err) {
          alert("Image upload failed: " + (err instanceof Error ? err.message : String(err)));
        }
      }
    };
    input.click();
  };

  const removeGalleryImage = (index: number) => {
    setForm(prev => ({ ...prev, gallery: prev.gallery.filter((_, i) => i !== index) }));
  };

  const cancelForm = () => {
    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
    setErrors({});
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

  if (loading) {
    return (
      <AdminLayout isAdmin={true} onLogout={() => {}}>
        <div style={{ textAlign: "center", padding: "4rem", color: "#6b7280" }}>Loading courses...</div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout isAdmin={true} onLogout={() => {}}>
      <div style={styles.headerActions}>
        <h2 style={styles.sectionTitle}>Courses</h2>
        <div style={{ display: "flex", gap: "0.75rem", alignItems: "center" }}>
          <button onClick={handleBackup} style={styles.backupBtn} title="Download full JSON backup">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
          </button>
          <button onClick={() => { setEditingId(null); setForm(emptyForm); setShowForm(true); }} style={styles.addBtn}>+ Add Course</button>
        </div>
      </div>

      {showForm && (
        <div style={styles.formOverlay} onClick={cancelForm}>
          <div style={styles.formCard} onClick={e => e.stopPropagation()}>
            <div style={styles.formHeader}>
              <h3>{editingId ? "Edit Course" : "Add Course"}</h3>
              <button onClick={cancelForm} style={styles.closeBtn} aria-label="Close">X</button>
            </div>
            <form onSubmit={handleSubmit} style={styles.form}>
              <div style={styles.formRow}>
                <div style={styles.formGroup}>
                  <label style={styles.label}>Title *</label>
                  <input value={form.title} onChange={e => setForm({ ...form, title: e.target.value, slug: form.slug || generateSlug(e.target.value) })} style={{ ...styles.input, ...(errors.title ? styles.inputError : {}) }} placeholder="Course title" required />
                  {errors.title && <span style={styles.errorText}>{errors.title}</span>}
                </div>
                <div style={styles.formGroup}>
                  <label style={styles.label}>Slug (URL)</label>
                  <input value={form.slug} onChange={e => setForm({ ...form, slug: e.target.value })} style={styles.input} placeholder="auto-generated-from-title" />
                </div>
              </div>
              <div style={styles.formRow}>
                <div style={styles.formGroup}>
                  <label style={styles.label}>Price</label>
                  <input type="number" min="0" step="0.01" value={form.price} onChange={e => setForm({ ...form, price: Number(e.target.value) })} style={styles.input} placeholder="0.00" />
                </div>
                <div style={styles.formGroup}>
                  <label style={styles.label}>Level</label>
                  <select value={form.level} onChange={e => setForm({ ...form, level: e.target.value as Course["level"] })} style={styles.select}>
                    <option value="Basic">Basic</option>
                    <option value="Master">Master</option>
                    <option value="Professional">Professional</option>
                  </select>
                </div>
                <div style={styles.formGroup}>
                  <label style={styles.label}>Duration</label>
                  <input value={form.duration} onChange={e => setForm({ ...form, duration: e.target.value })} style={styles.input} placeholder="e.g. 12 Weeks" />
                </div>
              </div>
              <div style={styles.formGroup}>
                <label style={styles.label}>Short Description *</label>
                <textarea value={form.shortDescription} onChange={e => setForm({ ...form, shortDescription: e.target.value })} style={{ ...styles.textarea, ...(errors.shortDescription ? styles.inputError : {}) }} rows={3} placeholder="Brief summary" required />
              </div>
              <div style={styles.formGroup}>
                <label style={styles.label}>Full Description *</label>
                <textarea value={form.fullDescription} onChange={e => setForm({ ...form, fullDescription: e.target.value })} style={{ ...styles.textarea, ...(errors.fullDescription ? styles.inputError : {}) }} rows={6} placeholder="Full course description" required />
              </div>
              <div style={styles.formGroup}>
                <label style={styles.label}>Learning Outcomes (comma-separated)</label>
                <textarea value={form.outcomes} onChange={e => setForm({ ...form, outcomes: e.target.value })} style={styles.textarea} rows={2} placeholder="Build REST APIs, Deploy to AWS" />
              </div>
              <div style={styles.formGroup}>
                <label style={styles.label}>Schedule</label>
                <input value={form.schedule} onChange={e => setForm({ ...form, schedule: e.target.value })} style={styles.input} placeholder="Mon/Wed 7-9 PM EST" />
              </div>
              <div style={styles.formGroup}>
                <label style={styles.label}>Hero Image</label>
                <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
                  {form.heroImage && <img src={form.heroImage} alt="" style={{ width: "120px", height: "80px", borderRadius: "10px", objectFit: "cover" }} />}
                  <button type="button" onClick={() => handleImageUpload("heroImage")} style={styles.uploadBtn}>{form.heroImage ? "Change Image" : "Upload Hero Image"}</button>
                </div>
              </div>
              <div style={styles.formGroup}>
                <label style={styles.label}>Gallery Images</label>
                <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                  <button type="button" onClick={() => handleImageUpload("gallery")} style={styles.uploadBtn}>+ Add Images</button>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(100px, 1fr))", gap: "0.75rem" }}>
                    {form.gallery.map((url, i) => (
                      <div key={i} style={{ position: "relative", borderRadius: "10px", overflow: "hidden", aspectRatio: "1" }}>
                        <img src={url} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                        <button type="button" onClick={() => removeGalleryImage(i)} style={{ position: "absolute", top: "4px", right: "4px", width: "24px", height: "24px", borderRadius: "50%", background: "rgba(0,0,0,0.6)", color: "#fff", border: "none", cursor: "pointer", fontSize: "0.75rem" }}>X</button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              <div style={styles.formGroup}>
                <label style={styles.checkboxLabel}>
                  <input type="checkbox" checked={form.isPublished} onChange={e => setForm({ ...form, isPublished: e.target.checked })} style={styles.checkbox} />
                  <span>Published (visible on site)</span>
                </label>
              </div>
              <div style={styles.formActions}>
                <button type="button" onClick={cancelForm} style={styles.cancelBtn}>Cancel</button>
                <button type="submit" disabled={saving} style={styles.submitBtn}>{saving ? "Saving..." : (editingId ? "Update" : "Create")}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div style={styles.listWrapper}>
        {courses.length === 0 ? (
          <div style={styles.emptyState}>
            <p style={{ fontSize: "3rem", marginBottom: "1rem" }}>No courses yet</p>
            <button onClick={() => { setEditingId(null); setForm(emptyForm); setShowForm(true); }} style={styles.addBtn}>Add First Course</button>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column" }}>
            {courses.map((course, index) => (
              <div key={course.id} style={{ ...styles.listItem, ...(dragOver === index.toString() ? styles.listItemDragOver : {}) }} draggable onDragStart={e => handleDragStart(e, index)} onDragOver={e => handleDragOver(e, index)} onDragLeave={handleDragLeave} onDrop={e => handleDrop(e, index)}>
                <div style={{ color: "#9ca3af", fontSize: "1.5rem", cursor: "grab", padding: "0.5rem", userSelect: "none" }}>|||</div>
                <div style={{ display: "flex", alignItems: "center", gap: "1rem", flex: 1, minWidth: 0 }}>
                  {course.heroImage ? <img src={course.heroImage} alt="" style={{ width: "80px", height: "50px", borderRadius: "8px", objectFit: "cover" }} /> : <div style={{ width: "80px", height: "50px", borderRadius: "8px", background: "#f3f4f6" }} />}
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ fontWeight: 600, color: "#111827", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{course.title}</div>
                    <div style={{ display: "flex", gap: "0.75rem", marginTop: "0.25rem", flexWrap: "wrap" }}>
                      <span style={{ fontSize: "0.7rem", fontWeight: 600, padding: "0.125rem 0.5rem", borderRadius: "9999px", background: "#fef3c7", color: "#92400e" }}>{course.level}</span>
                      <span style={{ fontSize: "0.75rem", fontWeight: 600, color: "#059669" }}>{course.price > 0 ? `$${course.price}` : "Free"}</span>
                      <span style={{ fontSize: "0.7rem", fontWeight: 600, padding: "0.125rem 0.5rem", borderRadius: "9999px", background: course.isPublished ? "#dcfce7" : "#fef2f2", color: course.isPublished ? "#166534" : "#991b1b" }}>{course.isPublished ? "Published" : "Draft"}</span>
                    </div>
                  </div>
                </div>
                <div style={{ display: "flex", gap: "0.5rem" }}>
                  <button onClick={() => handleEdit(course)} style={styles.actionBtn}>Edit</button>
                  <button onClick={() => handleDelete(course.id)} style={{ ...styles.actionBtn, color: "#ef4444", borderColor: "#fecaca" }}>Delete</button>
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
  headerActions: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "2rem", flexWrap: "wrap", gap: "1rem" },
  sectionTitle: { margin: 0, fontSize: "1.75rem", fontWeight: 700, color: "#111827" },
  addBtn: { padding: "0.75rem 1.5rem", background: "#0B192C", color: "#fff", border: "none", borderRadius: "10px", fontWeight: 600, cursor: "pointer", fontSize: "0.95rem" },
  backupBtn: { padding: "0.5rem", background: "#f3f4f6", color: "#374151", border: "1px solid #e5e7eb", borderRadius: "8px", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", transition: "background 0.2s" },
  formOverlay: { position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "flex-start", justifyContent: "center", padding: "2rem 1rem", zIndex: 200, overflowY: "auto" },
  formCard: { background: "#fff", borderRadius: "16px", padding: "2rem", width: "100%", maxWidth: "900px", maxHeight: "90vh", overflowY: "auto", boxShadow: "0 20px 60px rgba(0,0,0,0.2)" },
  formHeader: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem", paddingBottom: "1rem", borderBottom: "1px solid #e5e7eb" },
  closeBtn: { width: "36px", height: "36px", borderRadius: "50%", border: "1px solid #e5e7eb", background: "#fff", fontSize: "1.25rem", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" },
  form: { display: "flex", flexDirection: "column", gap: "1.5rem" },
  formRow: { display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "1rem" },
  formGroup: { display: "flex", flexDirection: "column", gap: "0.5rem" },
  label: { fontWeight: 500, color: "#374151", fontSize: "0.95rem" },
  input: { padding: "0.75rem 1rem", border: "1.5px solid #e5e7eb", borderRadius: "10px", fontSize: "1rem", fontFamily: "inherit", outline: "none" },
  select: { padding: "0.75rem 1rem", border: "1.5px solid #e5e7eb", borderRadius: "10px", fontSize: "1rem", fontFamily: "inherit", background: "#fff" },
  inputError: { borderColor: "#ef4444", boxShadow: "0 0 0 3px rgba(239,68,68,0.1)" },
  textarea: { padding: "0.75rem 1rem", border: "1.5px solid #e5e7eb", borderRadius: "10px", fontSize: "1rem", fontFamily: "inherit", resize: "vertical", minHeight: "100px" },
  errorText: { color: "#ef4444", fontSize: "0.85rem" },
  checkboxLabel: { display: "flex", alignItems: "center", gap: "0.5rem", cursor: "pointer" },
  checkbox: { width: "18px", height: "18px", accentColor: "#0B192C" },
  uploadBtn: { padding: "0.625rem 1.25rem", background: "#f3f4f6", color: "#374151", border: "1px solid #e5e7eb", borderRadius: "8px", fontWeight: 500, cursor: "pointer", fontSize: "0.9rem" },
  formActions: { display: "flex", justifyContent: "flex-end", gap: "1rem", marginTop: "1rem", paddingTop: "1rem", borderTop: "1px solid #e5e7eb" },
  cancelBtn: { padding: "0.75rem 1.5rem", background: "#f3f4f6", color: "#374151", border: "1px solid #e5e7eb", borderRadius: "8px", fontWeight: 600, cursor: "pointer" },
  submitBtn: { padding: "0.75rem 1.5rem", background: "#0B192C", color: "#fff", border: "none", borderRadius: "8px", fontWeight: 600, cursor: "pointer" },
  listWrapper: { background: "#fff", borderRadius: "12px", border: "1px solid #e5e7eb", overflow: "hidden" },
  emptyState: { textAlign: "center", padding: "4rem 2rem", color: "#6b7280" },
  listItem: { display: "flex", alignItems: "center", gap: "1rem", padding: "1rem 1.5rem", borderBottom: "1px solid #f0f0f0", cursor: "grab" },
  listItemDragOver: { background: "#fef3c7", borderLeft: "3px solid #f59e0b" },
  actionBtn: { padding: "0.5rem 1rem", borderRadius: "8px", border: "1px solid #e5e7eb", background: "#fff", cursor: "pointer", fontSize: "0.85rem", fontWeight: 500 },
};
