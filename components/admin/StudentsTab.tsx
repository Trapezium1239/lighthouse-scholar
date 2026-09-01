"use client";
import { useState, useEffect, useCallback, useRef } from "react";

export function StudentsTab({ isSuper }: { isSuper: boolean }) {
  const [students, setStudents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [debouncedSearch, setDebouncedSearch] = useState("");

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => setDebouncedSearch(search), 300);
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [search]);

  const fetchStudents = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        search: debouncedSearch,
        status: statusFilter,
        page: page.toString(),
        limit: "20",
      });
      const res = await fetch(`/api/admin/students?${params}`, { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setStudents(data.students || []);
        setTotal(data.total || 0);
      }
    } catch { }
    finally { setLoading(false); }
  }, [debouncedSearch, statusFilter, page]);

  useEffect(() => { fetchStudents(); }, [fetchStudents]);

  return (
    <div style={{ padding: "24px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
        <h2 style={{ fontSize: "1.3rem", fontWeight: 800, color: "#0B192C" }}>Students ({total})</h2>
        <div style={{ display: "flex", gap: "8px" }}>
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search name, code, phone..." style={{ padding: "8px 12px", border: "1px solid #e5e7eb", borderRadius: "8px", width: "250px" }} />
          <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} style={{ padding: "8px 12px", border: "1px solid #e5e7eb", borderRadius: "8px" }}>
            <option value="">All Status</option>
            <option value="locked">Locked</option>
            <option value="pending">Pending</option>
          </select>
          <button onClick={() => window.open(`/api/admin/export/students?search=${search}&status=${statusFilter}`, "_blank")} style={{ padding: "8px 16px", background: "#0B192C", color: "#fff", borderRadius: "8px", fontWeight: 600, border: "none" }}>Export CSV</button>
        </div>
      </div>

      <div style={{ background: "#fff", border: "1px solid #e5e7eb", borderRadius: "12px", overflow: "hidden" }}>
        {loading ? (
          <div style={{ padding: "24px", textAlign: "center", color: "#6b7280" }}>Loading...</div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.85rem" }}>
              <thead>
                <tr style={{ background: "#f9fafb" }}>
                  <th style={{ padding: "10px 12px", textAlign: "left", fontSize: "0.7rem", fontWeight: 700, color: "#6b7280", textTransform: "uppercase" }}>Reg ID</th>
                  <th style={{ padding: "10px 12px", textAlign: "left", fontSize: "0.7rem", fontWeight: 700, color: "#6b7280", textTransform: "uppercase" }}>Name</th>
                  <th style={{ padding: "10px 12px", textAlign: "left", fontSize: "0.7rem", fontWeight: 700, color: "#6b7280", textTransform: "uppercase" }}>Track</th>
                  <th style={{ padding: "10px 12px", textAlign: "left", fontSize: "0.7rem", fontWeight: 700, color: "#6b7280", textTransform: "uppercase" }}>Phone</th>
                  <th style={{ padding: "10px 12px", textAlign: "left", fontSize: "0.7rem", fontWeight: 700, color: "#6b7280", textTransform: "uppercase" }}>Date</th>
                  <th style={{ padding: "10px 12px", textAlign: "center", fontSize: "0.7rem", fontWeight: 700, color: "#6b7280", textTransform: "uppercase" }}>Status</th>
                  <th style={{ padding: "10px 12px", textAlign: "center", fontSize: "0.7rem", fontWeight: 700, color: "#6b7280", textTransform: "uppercase" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {students.map((s: any, i: number) => (
                  <tr key={i} style={{ borderTop: "1px solid #f3f4f6" }}>
                    <td style={{ padding: "10px 12px", fontFamily: "monospace", fontSize: "0.8rem" }}>{s.regId || s.id}</td>
                    <td style={{ padding: "10px 12px" }}>{[s.surname, s.firstName].filter(Boolean).join(" ")}</td>
                    <td style={{ padding: "10px 12px" }}>{s.track || s.course}</td>
                    <td style={{ padding: "10px 12px", fontFamily: "monospace" }}>{s.phone}</td>
                    <td style={{ padding: "10px 12px", fontSize: "0.8rem" }}>{s.submittedAt ? new Date(s.submittedAt).toLocaleDateString() : "-"}</td>
                    <td style={{ padding: "10px 12px", textAlign: "center" }}>
                      <span style={{ padding: "2px 8px", borderRadius: "999px", fontSize: "0.65rem", fontWeight: 700, background: s.locked ? "#dcfce7" : "#fef3c7", color: s.locked ? "#166534" : "#92400e" }}>{s.locked ? "Locked" : "Pending"}</span>
                    </td>
                    <td style={{ padding: "10px 12px", textAlign: "center" }}>
                      <div style={{ display: "flex", gap: "4px", justifyContent: "center" }}>
                        <button onClick={() => window.open(`/api/admin/students/${s.id}`, "_blank")} style={{ padding: "4px 8px", background: "#f3f4f6", borderRadius: "6px", fontSize: "0.7rem", fontWeight: 600 }}>View</button>
                        <button onClick={() => navigator.clipboard.writeText(s.regId || s.id)} style={{ padding: "4px 8px", background: "#dbeafe", borderRadius: "6px", fontSize: "0.7rem", fontWeight: 600 }}>Copy Code</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div style={{ display: "flex", justifyContent: "center", gap: "8px", padding: "16px" }}>
          <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} style={{ padding: "8px 16px", border: "1px solid #e5e7eb", borderRadius: "8px", background: page === 1 ? "#f3f4f6" : "#fff" }}>Previous</button>
          <span style={{ display: "flex", alignItems: "center", padding: "0 16px", color: "#6b7280" }}>Page {page} of {Math.ceil(total / 20)}</span>
          <button onClick={() => setPage(p => p + 1)} disabled={page * 20 >= total} style={{ padding: "8px 16px", border: "1px solid #e5e7eb", borderRadius: "8px", background: page * 20 >= total ? "#f3f4f6" : "#fff" }}>Next</button>
        </div>
      </div>
    </div>
  );
}
