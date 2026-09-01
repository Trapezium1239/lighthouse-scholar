"use client";
import { useState, useEffect, useCallback } from "react";

interface Review {
  id: string;
  authorName: string;
  authorEmail?: string;
  rating: number;
  content: string;
  courseId?: string;
  instructorId?: string;
  editToken: string;
  isPublished: boolean;
  createdAt: string;
  updatedAt: string;
}

export function ReviewsTab({ isSuper }: { isSuper: boolean }) {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingReview, setEditingReview] = useState<Review | null>(null);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [filter, setFilter] = useState<"all" | "published" | "unpublished">("all");

  const fetchReviews = useCallback(async () => {
    setLoading(true);
    try {
      const secret = localStorage.getItem("superSecret") || localStorage.getItem("adminSecret") || "";
      const res = await fetch("/api/admin/reviews", { headers: { Authorization: `Bearer ${secret}` }, cache: "no-store" });
      if (res.ok) setReviews(await res.json());
    } catch {}
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchReviews(); }, [fetchReviews]);

  const saveReview = async () => {
    if (!editingReview) return;
    setSaving(true);
    try {
      const secret = localStorage.getItem("superSecret") || localStorage.getItem("adminSecret") || "";
      const res = await fetch(`/api/admin/reviews?id=${editingReview.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${secret}` },
        body: JSON.stringify({
          rating: editingReview.rating,
          content: editingReview.content,
          authorName: editingReview.authorName,
          publish: editingReview.isPublished,
        }),
      });
      if (!res.ok) throw new Error("Failed");
      setMsg("Review updated");
      setEditingReview(null);
      fetchReviews();
      setTimeout(() => setMsg(null), 2000);
    } catch (e: any) { alert(e.message); }
    finally { setSaving(false); }
  };

  const togglePublish = async (r: Review) => {
    try {
      const secret = localStorage.getItem("superSecret") || localStorage.getItem("adminSecret") || "";
      await fetch(`/api/admin/reviews?id=${r.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${secret}` },
        body: JSON.stringify({ publish: !r.isPublished }),
      });
      fetchReviews();
    } catch {}
  };

  const removeReview = async (id: string) => {
    if (!confirm("Delete this review?")) return;
    try {
      const secret = localStorage.getItem("superSecret") || localStorage.getItem("adminSecret") || "";
      const res = await fetch(`/api/admin/reviews?id=${id}`, { method: "DELETE", headers: { Authorization: `Bearer ${secret}` } });
      if (!res.ok) throw new Error("Failed");
      setReviews(c => c.filter(x => x.id !== id));
      setMsg("Review deleted");
      setTimeout(() => setMsg(null), 2000);
    } catch (e: any) { alert(e.message); }
  };

  const filtered = reviews.filter(r => {
    if (filter === "published") return r.isPublished;
    if (filter === "unpublished") return !r.isPublished;
    return true;
  });

  if (editingReview) {
    return (
      <div style={{ padding: "24px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
          <h2 style={{ fontSize: "1.3rem", fontWeight: 800, color: "#0B192C" }}>Edit Review</h2>
          <button onClick={() => setEditingReview(null)} style={{ padding: "8px 16px", border: "1px solid #e5e7eb", borderRadius: "8px", background: "#fff", fontWeight: 600 }}>Back</button>
        </div>
        <div style={{ display: "grid", gap: "14px", maxWidth: "700px" }}>
          <Field label="Author" value={editingReview.authorName} onChange={v => setEditingReview({ ...editingReview, authorName: v })} />
          <div>
            <label style={labelStyle}>Rating</label>
            <div style={{ display: "flex", gap: "4px" }}>
              {[1, 2, 3, 4, 5].map(star => (
                <button key={star} onClick={() => setEditingReview({ ...editingReview, rating: star })} style={{ fontSize: "1.5rem", background: "none", border: "none", cursor: "pointer", color: star <= editingReview.rating ? "#f59e0b" : "#d1d5db" }}>★</button>
              ))}
            </div>
          </div>
          <div>
            <label style={labelStyle}>Review Content</label>
            <textarea value={editingReview.content} onChange={e => setEditingReview({ ...editingReview, content: e.target.value })} rows={5} style={{ ...inputStyle, resize: "vertical" }} />
          </div>
          <label style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <input type="checkbox" checked={editingReview.isPublished} onChange={e => setEditingReview({ ...editingReview, isPublished: e.target.checked })} />
            <span style={{ fontWeight: 600 }}>Published</span>
          </label>
          <button onClick={saveReview} disabled={saving} style={{ padding: "12px", background: "#0B192C", color: "#fff", borderRadius: "8px", fontWeight: 700, border: "none", opacity: saving ? 0.6 : 1 }}>{saving ? "Saving..." : "Save Changes"}</button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ padding: "24px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px", flexWrap: "wrap", gap: "8px" }}>
        <h2 style={{ fontSize: "1.3rem", fontWeight: 800, color: "#0B192C" }}>Reviews ({reviews.length})</h2>
        <div style={{ display: "flex", gap: "8px" }}>
          {(["all", "published", "unpublished"] as const).map(f => (
            <button key={f} onClick={() => setFilter(f)} style={{ padding: "6px 14px", borderRadius: "8px", background: filter === f ? "#0B192C" : "#f3f4f6", color: filter === f ? "#fff" : "#374151", border: "none", fontWeight: 600, fontSize: "0.8rem", textTransform: "capitalize" }}>{f}</button>
          ))}
        </div>
      </div>
      {msg && <div style={{ padding: "8px 16px", background: "#dcfce7", color: "#166534", borderRadius: "8px", marginBottom: "12px", fontSize: "0.85rem" }}>{msg}</div>}
      <div style={{ background: "#fff", border: "1px solid #e5e7eb", borderRadius: "12px", overflow: "hidden" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.85rem" }}>
          <thead>
            <tr style={{ background: "#f9fafb" }}>
              <th style={thStyle}>Author</th>
              <th style={thStyle}>Rating</th>
              <th style={thStyle}>Content</th>
              <th style={thStyle}>Date</th>
              <th style={thStyle}>Status</th>
              <th style={{ ...thStyle, textAlign: "center" }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={6} style={{ padding: "24px", textAlign: "center", color: "#6b7280" }}>Loading...</td></tr>
            ) : filtered.length === 0 ? (
              <tr><td colSpan={6} style={{ padding: "24px", textAlign: "center", color: "#9ca3af" }}>No reviews</td></tr>
            ) : filtered.map(r => (
              <tr key={r.id} style={{ borderTop: "1px solid #f3f4f6" }}>
                <td style={{ padding: "10px 12px", fontWeight: 600 }}>{r.authorName}</td>
                <td style={{ padding: "10px 12px" }}>
                  <span style={{ color: "#f59e0b", fontSize: "0.9rem" }}>{"★".repeat(r.rating)}{"☆".repeat(5 - r.rating)}</span>
                </td>
                <td style={{ padding: "10px 12px", maxWidth: "300px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.content}</td>
                <td style={{ padding: "10px 12px", fontSize: "0.8rem", color: "#9ca3af" }}>{r.createdAt ? new Date(r.createdAt).toLocaleDateString() : "—"}</td>
                <td style={{ padding: "10px 12px" }}><span style={{ padding: "2px 8px", borderRadius: "999px", fontSize: "0.65rem", fontWeight: 700, background: r.isPublished ? "#dcfce7" : "#fef3c7", color: r.isPublished ? "#166534" : "#92400e" }}>{r.isPublished ? "Live" : "Hidden"}</span></td>
                <td style={{ padding: "10px 12px", textAlign: "center" }}>
                  <div style={{ display: "flex", gap: "4px", justifyContent: "center" }}>
                    <button onClick={() => setEditingReview(r)} style={editBtn}>Edit</button>
                    <button onClick={() => togglePublish(r)} style={{ ...editBtn, background: r.isPublished ? "#fef3c7" : "#dcfce7" }}>{r.isPublished ? "Hide" : "Publish"}</button>
                    <button onClick={() => removeReview(r.id)} style={deleteBtn}>Delete</button>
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
