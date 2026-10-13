"use client";
import { useState, useEffect, useCallback } from "react";
import { getAuthHeaders } from "@/lib/api";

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

export function CertificatesTab({ isSuper = false }: { isSuper?: boolean }) {
  const [certificates, setCertificates] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [certId, setCertId] = useState("");
  const [studentName, setStudentName] = useState("");
  const [course, setCourse] = useState("Basic Class");
  const [completionDate, setCompletionDate] = useState("");
  const [certFile, setCertFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null);

  const [editing, setEditing] = useState<any | null>(null);
  const [editName, setEditName] = useState("");
  const [editCourse, setEditCourse] = useState("");
  const [editDate, setEditDate] = useState("");
  const [editFile, setEditFile] = useState<File | null>(null);

  const fetchCertificates = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/certificates", { headers: getAuthHeaders(), cache: "no-store" });
      if (res.ok) {
        const j = await res.json();
        setCertificates(j.certificates || []);
      }
    } catch (err) { console.error("CertificatesTab load/mutation failed", err); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchCertificates(); }, [fetchCertificates]);

  const handleIssue = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentName.trim()) { setMsg({ text: "Student name is required", ok: false }); return; }
    setSaving(true);
    setMsg(null);
    try {
      const body: any = {
        certId, studentName, course,
        completionDate: completionDate ? new Date(completionDate).toISOString() : undefined,
      };
      if (certFile) {
        body.fileName = certFile.name;
        body.fileBase64 = await fileToBase64(certFile);
      }
      const res = await fetch("/api/admin/certificates", {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify(body),
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error || "Failed");
      setMsg({ text: `Certificate issued — ID: ${j.certificate.certId}`, ok: true });
      setCertId(""); setStudentName(""); setCompletionDate(""); setCertFile(null);
      fetchCertificates();
      setTimeout(() => setMsg(null), 4000);
    } catch (e: any) { setMsg({ text: e.message, ok: false }); }
    finally { setSaving(false); }
  };

  const startEdit = (c: any) => {
    setEditing(c);
    setEditName(c.studentName || c.name || "");
    setEditCourse(c.course || "");
    setEditDate(c.completionDate ? c.completionDate.slice(0, 10) : "");
    setEditFile(null);
  };

  const saveEdit = async () => {
    if (!editing) return;
    setSaving(true);
    try {
      const body: any = {
        id: editing.id,
        studentName: editName,
        course: editCourse,
        completionDate: editDate ? new Date(editDate).toISOString() : undefined,
      };
      if (editFile) {
        body.fileName = editFile.name;
        body.fileBase64 = await fileToBase64(editFile);
      }
      const res = await fetch("/api/admin/certificates", {
        method: "PUT",
        headers: getAuthHeaders(),
        body: JSON.stringify(body),
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error || "Failed");
      setMsg({ text: "Certificate updated", ok: true });
      setEditing(null);
      fetchCertificates();
      setTimeout(() => setMsg(null), 3000);
    } catch (e: any) { setMsg({ text: e.message, ok: false }); }
    finally { setSaving(false); }
  };

  const revoke = async (id: string) => {
    if (!confirm("Revoke this certificate? It can no longer be verified.")) return;
    try {
      const res = await fetch(`/api/admin/certificates?id=${id}`, { method: "DELETE", headers: getAuthHeaders() });
      if (res.ok) { fetchCertificates(); setMsg({ text: "Certificate revoked", ok: true }); setTimeout(() => setMsg(null), 2000); }
      else { const j = await res.json().catch(() => ({})); setMsg({ text: j.error || "Failed", ok: false }); }
    } catch (err) { console.error("CertificatesTab load/mutation failed", err); setMsg({ text: "Revoke failed", ok: false }); }
  };

  return (
    <div style={{ padding: "24px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
        <h2 style={{ fontSize: "1.3rem", fontWeight: 800, color: "#0B192C" }}>Certificates ({certificates.length})</h2>
      </div>
      <p style={{ fontSize: "0.82rem", color: "#6b7280", marginBottom: 16 }}>
        Issue, upload, edit and revoke certificates. Admin and Super Admin have full control. Students verify them from the public <a href="/verify" target="_blank" style={{ color: "#0B192C", fontWeight: 600 }}>Verify Certificate</a> page. You can optionally attach the certificate file (PDF) so it can be viewed/downloaded after verification.
      </p>

      {msg && <div style={{ padding: "8px 16px", background: msg.ok ? "#dcfce7" : "#fee2e2", color: msg.ok ? "#166534" : "#991b1b", borderRadius: "8px", marginBottom: "12px", fontSize: "0.85rem" }}>{msg.text}</div>}

      <form onSubmit={handleIssue} style={{ background: "#fff", border: "1px solid #e5e7eb", borderRadius: "12px", padding: "18px", marginBottom: "16px" }}>
        <div style={{ display: "grid", gap: "14px", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))" }}>
          <div>
            <label style={labelStyle}>Student Name *</label>
            <input value={studentName} onChange={e => setStudentName(e.target.value)} placeholder="e.g. Ada Johnson" style={inputStyle} />
          </div>
          <div>
            <label style={labelStyle}>Certificate ID (optional)</label>
            <input value={certId} onChange={e => setCertId(e.target.value)} placeholder="e.g. LIA-2026-K2D9" style={inputStyle} />
          </div>
          <div>
            <label style={labelStyle}>Course</label>
            <select value={course} onChange={e => setCourse(e.target.value)} style={inputStyle}>
              <option>Basic Class</option>
              <option>Master Class</option>
              <option>Professional Class</option>
              <option>Other</option>
            </select>
          </div>
          <div>
            <label style={labelStyle}>Completion Date (optional)</label>
            <input type="date" value={completionDate} onChange={e => setCompletionDate(e.target.value)} style={inputStyle} />
          </div>
          <div>
            <label style={labelStyle}>Certificate File (PDF, optional)</label>
            <input type="file" accept=".pdf,.doc,.docx,.png,.jpg,.jpeg,.webp" onChange={e => setCertFile(e.target.files?.[0] || null)} style={inputStyle} />
          </div>
        </div>
        <button type="submit" disabled={saving} style={{ marginTop: "14px", padding: "10px 20px", background: "#0B192C", color: "#fff", borderRadius: "8px", fontWeight: 700, border: "none", cursor: saving ? "default" : "pointer", opacity: saving ? 0.6 : 1 }}>
          {saving ? "Issuing..." : "Issue Certificate"}
        </button>
      </form>

      {editing && (
        <div style={{ background: "#fff", border: "1px solid #e5e7eb", borderRadius: "12px", padding: "18px", marginBottom: "16px" }}>
          <h3 style={{ fontSize: "1rem", fontWeight: 800, color: "#0B192C", marginTop: 0 }}>Edit {editing.certId}</h3>
          <div style={{ display: "grid", gap: "12px", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))" }}>
            <div>
              <label style={labelStyle}>Student Name</label>
              <input value={editName} onChange={e => setEditName(e.target.value)} style={inputStyle} />
            </div>
            <div>
              <label style={labelStyle}>Course</label>
              <input value={editCourse} onChange={e => setEditCourse(e.target.value)} style={inputStyle} />
            </div>
            <div>
              <label style={labelStyle}>Completion Date</label>
              <input type="date" value={editDate} onChange={e => setEditDate(e.target.value)} style={inputStyle} />
            </div>
            <div>
              <label style={labelStyle}>Replace File (optional)</label>
              <input type="file" accept=".pdf,.doc,.docx,.png,.jpg,.jpeg,.webp" onChange={e => setEditFile(e.target.files?.[0] || null)} style={inputStyle} />
            </div>
          </div>
          {editing.link && (
            <p style={{ fontSize: "0.75rem", color: "#6b7280", marginTop: 8 }}>
              Current file: <a href={editing.link} target="_blank" rel="noopener noreferrer" style={{ color: "#0B192C", fontWeight: 600 }}>view</a>
            </p>
          )}
          <div style={{ display: "flex", gap: "10px", marginTop: "14px" }}>
            <button onClick={saveEdit} disabled={saving} style={{ padding: "10px 20px", background: "#16a34a", color: "#fff", borderRadius: "8px", fontWeight: 700, border: "none", cursor: saving ? "default" : "pointer" }}>Save</button>
            <button onClick={() => setEditing(null)} style={{ padding: "10px 20px", background: "#6b7280", color: "#fff", borderRadius: "8px", fontWeight: 700, border: "none", cursor: "pointer" }}>Cancel</button>
          </div>
        </div>
      )}

      <div style={{ background: "#fff", border: "1px solid #e5e7eb", borderRadius: "12px", overflow: "hidden" }}>
        {loading ? (
          <p style={{ padding: "24px", color: "#6b7280" }}>Loading...</p>
        ) : certificates.length === 0 ? (
          <p style={{ padding: "24px", textAlign: "center", color: "#6b7280" }}>No certificates issued yet.</p>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.85rem" }}>
              <thead>
                <tr style={{ background: "#f9fafb" }}>
                  <th style={{ padding: "10px 12px", textAlign: "left", fontSize: "0.7rem", fontWeight: 700, color: "#6b7280", textTransform: "uppercase" }}>Certificate ID</th>
                  <th style={{ padding: "10px 12px", textAlign: "left", fontSize: "0.7rem", fontWeight: 700, color: "#6b7280", textTransform: "uppercase" }}>Student</th>
                  <th style={{ padding: "10px 12px", textAlign: "left", fontSize: "0.7rem", fontWeight: 700, color: "#6b7280", textTransform: "uppercase" }}>Course</th>
                  <th style={{ padding: "10px 12px", textAlign: "left", fontSize: "0.7rem", fontWeight: 700, color: "#6b7280", textTransform: "uppercase" }}>Completed</th>
                  <th style={{ padding: "10px 12px", textAlign: "left", fontSize: "0.7rem", fontWeight: 700, color: "#6b7280", textTransform: "uppercase" }}>File</th>
                  <th style={{ padding: "10px 12px", textAlign: "center", fontSize: "0.7rem", fontWeight: 700, color: "#6b7280", textTransform: "uppercase" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {certificates.map((c: any) => (
                  <tr key={c.id} style={{ borderTop: "1px solid #f3f4f6" }}>
                    <td style={{ padding: "10px 12px", fontFamily: "monospace", fontWeight: 600 }}>{c.certId || c.id}</td>
                    <td style={{ padding: "10px 12px" }}>{c.studentName || c.name}</td>
                    <td style={{ padding: "10px 12px" }}>{c.course}</td>
                    <td style={{ padding: "10px 12px" }}>{c.completionDate ? new Date(c.completionDate).toLocaleDateString() : "—"}</td>
                    <td style={{ padding: "10px 12px" }}>
                      {c.link ? <a href={c.link} target="_blank" rel="noopener noreferrer" style={{ color: "#166534", fontWeight: 600 }}>View</a> : <span style={{ color: "#6b7280" }}>—</span>}
                    </td>
                    <td style={{ padding: "10px 12px", textAlign: "center" }}>
                      <button onClick={() => navigator.clipboard.writeText(c.certId || c.id)} style={{ padding: "4px 10px", background: "#dcfce7", borderRadius: "6px", fontSize: "0.7rem", fontWeight: 600, border: "none", cursor: "pointer", marginRight: 4 }}>
                        Copy ID
                      </button>
                      <button onClick={() => startEdit(c)} style={{ padding: "4px 10px", background: "#dbeafe", borderRadius: "6px", fontSize: "0.7rem", fontWeight: 600, border: "none", cursor: "pointer", marginRight: 4 }}>
                        Edit
                      </button>
                      <button onClick={() => revoke(c.id)} style={{ padding: "4px 10px", background: "#fee2e2", color: "#991b1b", borderRadius: "6px", fontSize: "0.7rem", fontWeight: 600, border: "none", cursor: "pointer" }}>
                        Revoke
                      </button>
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