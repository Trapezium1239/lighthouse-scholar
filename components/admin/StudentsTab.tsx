"use client";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faTrash, faFloppyDisk, faXmark } from "@fortawesome/free-solid-svg-icons";
import { getAuthSecret } from '@/lib/api';
import { useState, useEffect, useCallback, useRef } from "react";

interface Student {
  id: string;
  regId: string;
  surname: string;
  firstName: string;
  track: string;
  course: string;
  phone: string;
  email: string;
  locked: boolean;
  submittedAt: string;
  address?: string;
  gender?: string;
  dob?: string;
  guardiansName?: string;
  guardiansPhone?: string;
}

export function StudentsTab({ isSuper }: { isSuper: boolean }) {
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [editing, setEditing] = useState<Student | null>(null);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => setDebouncedSearch(search), 300);
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [search]);

  const fetchStudents = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ search: debouncedSearch, status: statusFilter, page: page.toString(), limit: "20" });
      const secret = getAuthSecret();
      const res = await fetch(`/api/admin/students?${params}`, { headers: { Authorization: `Bearer ${secret}` }, cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setStudents(data.students || []);
        setTotal(data.total || 0);
      }
    } catch {}
    finally { setLoading(false); }
  }, [debouncedSearch, statusFilter, page]);

  useEffect(() => { fetchStudents(); }, [fetchStudents]);

  const deleteStudent = async (id: string) => {
    if (!confirm("Delete this student record?")) return;
    try {
      const secret = getAuthSecret();
      const res = await fetch(`/api/admin/students?id=${id}`, { method: "DELETE", headers: { Authorization: `Bearer ${secret}` } });
      if (!res.ok) throw new Error("Failed");
      setStudents(s => s.filter(x => x.id !== id));
      setTotal(t => t - 1);
      setMsg("Student deleted");
      setTimeout(() => setMsg(null), 2000);
    } catch (e: any) { alert(e.message); }
  };

  const exportCSV = () => {
    const headers = ["Reg ID", "Name", "Track", "Phone", "Email", "Status", "Date"];
    const rows = students.map(s => [s.regId || s.id, [s.surname, s.firstName].filter(Boolean).join(" "), s.track || s.course, s.phone, s.email || "", s.locked ? "Locked" : "Pending", s.submittedAt ? new Date(s.submittedAt).toLocaleDateString() : ""]);
    const csv = [headers, ...rows].map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `students-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (editing) {
    return (
      <div style={{ padding: "24px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
          <h2 style={{ fontSize: "1.3rem", fontWeight: 800, color: "#0B192C" }}>Edit Student</h2>
          <button onClick={() => setEditing(null)} style={{ padding: "8px 16px", border: "1px solid #e5e7eb", borderRadius: "8px", background: "#fff", fontWeight: 600 }}>Back</button>
        </div>
        <div style={{ display: "grid", gap: "14px", maxWidth: "700px" }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
            <Field label="Surname" value={editing.surname || ""} onChange={v => setEditing({ ...editing, surname: v })} />
            <Field label="First Name" value={editing.firstName || ""} onChange={v => setEditing({ ...editing, firstName: v })} />
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
            <Field label="Phone" value={editing.phone || ""} onChange={v => setEditing({ ...editing, phone: v })} />
            <Field label="Email" value={editing.email || ""} onChange={v => setEditing({ ...editing, email: v })} />
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
            <div>
              <label style={labelStyle}>Track</label>
              <select value={editing.track || editing.course || ""} onChange={e => setEditing({ ...editing, track: e.target.value, course: e.target.value })} style={inputStyle}>
                <option value="">Select track</option>
                <option>Basic</option><option>Master</option><option>Professional</option>
              </select>
            </div>
            <div>
              <label style={labelStyle}>Status</label>
              <select value={editing.locked ? "locked" : "pending"} onChange={e => setEditing({ ...editing, locked: e.target.value === "locked" })} style={inputStyle}>
                <option value="locked">Locked</option><option value="pending">Pending</option>
              </select>
            </div>
          </div>
          <Field label="Address" value={editing.address || ""} onChange={v => setEditing({ ...editing, address: v })} />
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
            <Field label="Gender" value={editing.gender || ""} onChange={v => setEditing({ ...editing, gender: v })} />
            <Field label="Date of Birth" value={editing.dob || ""} onChange={v => setEditing({ ...editing, dob: v })} />
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
            <Field label="Guardian Name" value={editing.guardiansName || ""} onChange={v => setEditing({ ...editing, guardiansName: v })} />
            <Field label="Guardian Phone" value={editing.guardiansPhone || ""} onChange={v => setEditing({ ...editing, guardiansPhone: v })} />
          </div>
          <button onClick={async () => {
            setSaving(true);
            try {
              const secret = getAuthSecret();
              const res = await fetch("/api/admin/students", {
                method: "PUT",
                headers: { "Content-Type": "application/json", Authorization: `Bearer ${secret}` },
                body: JSON.stringify(editing)
              });
              if (!res.ok) throw new Error("Failed to save");
              setMsg("Student updated");
              setEditing(null);
              fetchStudents();
              setTimeout(() => setMsg(null), 2000);
            } catch (e: any) {
              alert(e.message);
            } finally {
              setSaving(false);
            }
          }} disabled={saving} style={{ padding: "12px", background: "#0B192C", color: "#fff", borderRadius: "8px", fontWeight: 700, border: "none" }}><FontAwesomeIcon icon={faFloppyDisk} style={{ display: "inline", verticalAlign: "-1px", marginRight: 4 }} />{saving ? "Saving..." : "Save Changes"}</button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ padding: "24px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px", flexWrap: "wrap", gap: "8px" }}>
        <h2 style={{ fontSize: "1.3rem", fontWeight: 800, color: "#0B192C" }}>Students ({total})</h2>
        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search name, code, phone..." style={{ padding: "8px 12px", border: "1px solid #e5e7eb", borderRadius: "8px", width: "220px" }} />
          <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} style={{ padding: "8px 12px", border: "1px solid #e5e7eb", borderRadius: "8px" }}>
            <option value="">All Status</option>
            <option value="locked">Locked</option>
            <option value="pending">Pending</option>
          </select>
          <button onClick={exportCSV} style={{ padding: "8px 16px", background: "#0B192C", color: "#fff", borderRadius: "8px", fontWeight: 600, border: "none" }}>Export CSV</button>
        </div>
      </div>
      {msg && <div style={{ padding: "8px 16px", background: "#dcfce7", color: "#166534", borderRadius: "8px", marginBottom: "12px", fontSize: "0.85rem" }}>{msg}</div>}
      <div style={{ background: "#fff", border: "1px solid #e5e7eb", borderRadius: "12px", overflow: "hidden" }}>
        {loading ? (
          <div style={{ padding: "24px", textAlign: "center", color: "#6b7280" }}>Loading...</div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.85rem" }}>
              <thead>
                <tr style={{ background: "#f9fafb" }}>
                  <th style={thStyle}>Reg ID</th>
                  <th style={thStyle}>Name</th>
                  <th style={thStyle}>Track</th>
                  <th style={thStyle}>Phone</th>
                  <th style={thStyle}>Date</th>
                  <th style={{ ...thStyle, textAlign: "center" }}>Status</th>
                  <th style={{ ...thStyle, textAlign: "center" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {students.length === 0 ? (
                  <tr><td colSpan={7} style={{ padding: "24px", textAlign: "center", color: "#9ca3af" }}>No students found</td></tr>
                ) : students.map(s => (
                  <tr key={s.id} style={{ borderTop: "1px solid #f3f4f6" }}>
                    <td style={{ padding: "10px 12px", fontFamily: "monospace", fontSize: "0.8rem" }}>{s.regId || s.id}</td>
                    <td style={{ padding: "10px 12px", fontWeight: 500 }}>{[s.surname, s.firstName].filter(Boolean).join(" ")}</td>
                    <td style={{ padding: "10px 12px" }}>{s.track || s.course}</td>
                    <td style={{ padding: "10px 12px", fontFamily: "monospace" }}>{s.phone}</td>
                    <td style={{ padding: "10px 12px", fontSize: "0.8rem" }}>{s.submittedAt ? new Date(s.submittedAt).toLocaleDateString() : "-"}</td>
                    <td style={{ padding: "10px 12px", textAlign: "center" }}>
                      <span style={{ padding: "2px 8px", borderRadius: "999px", fontSize: "0.65rem", fontWeight: 700, background: s.locked ? "#dcfce7" : "#fef3c7", color: s.locked ? "#166534" : "#92400e" }}>{s.locked ? "Locked" : "Pending"}</span>
                    </td>
                    <td style={{ padding: "10px 12px", textAlign: "center" }}>
                      <div style={{ display: "flex", gap: "4px", justifyContent: "center" }}>
                        <button onClick={() => setEditing(s)} style={editBtn}>Edit</button>
                        <button onClick={() => navigator.clipboard.writeText(s.regId || s.id)} style={{ ...editBtn, background: "#dcfce7" }}>Copy ID</button>
                        {isSuper && <button onClick={() => deleteStudent(s.id)} style={deleteBtn}><FontAwesomeIcon icon={faTrash} style={{ display: "inline", verticalAlign: "-1px", marginRight: 3 }} />Delete</button>}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div style={{ display: "flex", justifyContent: "center", gap: "8px", padding: "16px" }}>
          <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} style={{ padding: "8px 16px", border: "1px solid #e5e7eb", borderRadius: "8px", background: page === 1 ? "#f3f4f6" : "#fff", cursor: page === 1 ? "default" : "pointer" }}>Previous</button>
          <span style={{ display: "flex", alignItems: "center", padding: "0 16px", color: "#6b7280" }}>Page {page} of {Math.max(1, Math.ceil(total / 20))}</span>
          <button onClick={() => setPage(p => p + 1)} disabled={page * 20 >= total} style={{ padding: "8px 16px", border: "1px solid #e5e7eb", borderRadius: "8px", background: page * 20 >= total ? "#f3f4f6" : "#fff", cursor: page * 20 >= total ? "default" : "pointer" }}>Next</button>
        </div>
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
