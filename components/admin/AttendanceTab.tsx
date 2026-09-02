"use client";
import { useState, useEffect, useCallback, useMemo } from "react";
import { getAuthHeaders, getAuthSecret } from "@/lib/api";

const COURSES = ["Basic Class", "Master Class", "Professional Class"];

function todayStr(): string {
  return new Date().toISOString().slice(0, 10);
}

interface StudentAttendance {
  id: string;
  phone: string;
  firstName: string;
  surname: string;
  course: string;
  totalDays: number;
  presentDays: number;
  attendanceRate: number;
  todayPresent: boolean | null;
}

export function AttendanceTab() {
  const [students, setStudents] = useState<StudentAttendance[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState(todayStr());
  const [courseFilter, setCourseFilter] = useState("");
  const [search, setSearch] = useState("");
  const [attendanceMap, setAttendanceMap] = useState<Record<string, boolean>>({});
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const fetchStudents = useCallback(async () => {
    setLoading(true);
    try {
      const secret = getAuthSecret();
      const params = new URLSearchParams({ date: selectedDate });
      if (courseFilter) params.set("course", courseFilter);
      const res = await fetch(`/api/admin/attendance?${params}`, { headers: { Authorization: `Bearer ${secret}` }, cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        const mapped = (data.students || []).map((s: any) => ({
          id: s.id,
          phone: s.phone,
          firstName: s.firstName,
          surname: s.surname,
          course: s.course,
          totalDays: s.totalDays,
          presentDays: s.presentDays,
          attendanceRate: s.attendanceRate,
          todayPresent: s.attendance ?? null,
        }));
        setStudents(mapped);
        setAttendanceMap(data.allAttendance || {});
      }
    } catch {}
    finally { setLoading(false); }
  }, [selectedDate, courseFilter]);

  useEffect(() => { fetchStudents(); }, [fetchStudents]);

  const filteredStudents = useMemo(() => {
    const s = search.toLowerCase();
    return students.filter((st) => {
      if (!s) return true;
      const fullName = `${st.firstName || ""} ${st.surname || ""}`.toLowerCase();
      return fullName.includes(s) || (st.phone || "").includes(s);
    });
  }, [students, search]);

  const toggleAttendance = (phone: string) => {
    setAttendanceMap((prev) => ({
      ...prev,
      [phone]: prev[phone] === undefined ? true : !prev[phone],
    }));
  };

  const saveAttendance = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/admin/attendance", {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({ records: { [selectedDate]: attendanceMap } }),
      });
      if (!res.ok) throw new Error("Failed");
      setSavedMsg("Attendance saved successfully");
      setTimeout(() => { setSavedMsg(null); fetchStudents(); }, 2000);
    } catch (e: any) {
      alert(e.message);
    }
    finally { setSaving(false); }
  };

  const markAll = (present: boolean) => {
    const map: Record<string, boolean> = {};
    for (const s of filteredStudents) {
      map[s.phone] = present;
    }
    setAttendanceMap((prev) => ({ ...prev, ...map }));
  };

  const presentCount = Object.values(attendanceMap).filter(Boolean).length;
  const totalToMark = filteredStudents.length;

  return (
    <div style={{ padding: "24px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px", flexWrap: "wrap", gap: "12px" }}>
        <h2 style={{ fontSize: "1.3rem", fontWeight: 800, color: "#0B192C" }}>📋 Attendance</h2>
        <div style={{ display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" }}>
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            style={{ padding: "8px 12px", borderRadius: "8px", border: "1.5px solid #e5e7eb", fontSize: "0.85rem" }}
          />
          <select
            value={courseFilter}
            onChange={(e) => setCourseFilter(e.target.value)}
            style={{ padding: "8px 12px", borderRadius: "8px", border: "1.5px solid #e5e7eb", fontSize: "0.85rem", fontWeight: 600, background: "#fff" }}
          >
            <option value="">All Courses</option>
            {COURSES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <input
            type="text"
            placeholder="Search students..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ padding: "8px 12px", borderRadius: "8px", border: "1.5px solid #e5e7eb", fontSize: "0.85rem", width: "180px" }}
          />
        </div>
      </div>

      {savedMsg && (
        <div style={{ padding: "8px 16px", background: "#dcfce7", color: "#166534", borderRadius: "8px", marginBottom: "12px", fontSize: "0.85rem" }}>
          {savedMsg}
        </div>
      )}

      {/* Summary bar */}
      <div style={{ display: "flex", gap: "12px", marginBottom: "16px", flexWrap: "wrap", alignItems: "center" }}>
        <span style={{ fontSize: "0.8rem", color: "#6b7280" }}>
          <strong style={{ color: "#0B192C" }}>{presentCount}</strong> / {totalToMark} marked present for <strong>{selectedDate}</strong>
        </span>
        <div style={{ display: "flex", gap: "6px" }}>
          <button
            onClick={() => markAll(true)}
            style={{ padding: "4px 12px", background: "#dcfce7", color: "#166534", borderRadius: "6px", fontSize: "0.75rem", fontWeight: 600, border: "1px solid #bbf7d0", cursor: "pointer" }}
          >
            Mark All Present
          </button>
          <button
            onClick={() => markAll(false)}
            style={{ padding: "4px 12px", background: "#fee2e2", color: "#991b1b", borderRadius: "6px", fontSize: "0.75rem", fontWeight: 600, border: "1px solid #fecaca", cursor: "pointer" }}
          >
            Mark All Absent
          </button>
        </div>
      </div>

      {loading ? (
        <p style={{ color: "#6b7280", padding: "24px" }}>Loading students...</p>
      ) : (
        <div style={{ background: "#fff", border: "1px solid #e5e7eb", borderRadius: "12px", overflow: "hidden" }}>
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.8rem" }}>
              <thead>
                <tr style={{ background: "#f9fafb" }}>
                  <th style={{ padding: "10px 12px", textAlign: "left", fontSize: "0.7rem", fontWeight: 700, color: "#6b7280", textTransform: "uppercase" }}>Name</th>
                  <th style={{ padding: "10px 12px", textAlign: "left", fontSize: "0.7rem", fontWeight: 700, color: "#6b7280", textTransform: "uppercase" }}>Phone</th>
                  <th style={{ padding: "10px 12px", textAlign: "left", fontSize: "0.7rem", fontWeight: 700, color: "#6b7280", textTransform: "uppercase" }}>Course</th>
                  <th style={{ padding: "10px 12px", textAlign: "center", fontSize: "0.7rem", fontWeight: 700, color: "#6b7280", textTransform: "uppercase" }}>Rate</th>
                  <th style={{ padding: "10px 12px", textAlign: "center", fontSize: "0.7rem", fontWeight: 700, color: "#6b7280", textTransform: "uppercase", minWidth: "120px" }}>Attendance</th>
                </tr>
              </thead>
              <tbody>
                {filteredStudents.length === 0 ? (
                  <tr><td colSpan={5} style={{ padding: "24px", textAlign: "center", color: "#9ca3af" }}>No students found</td></tr>
                ) : filteredStudents.map((student) => {
                  const isPresent = attendanceMap[student.phone];
                  return (
                    <tr key={student.phone} style={{ borderTop: "1px solid #f3f4f6" }}>
                      <td style={{ padding: "10px 12px", fontWeight: 600 }}>{student.firstName} {student.surname}</td>
                      <td style={{ padding: "10px 12px", fontFamily: "monospace", fontSize: "0.78rem" }}>{student.phone}</td>
                      <td style={{ padding: "10px 12px" }}>{student.course}</td>
                      <td style={{ padding: "10px 12px", textAlign: "center", fontSize: "0.78rem", color: "#6b7280" }}>
                        {student.presentDays}/{student.totalDays}
                      </td>
                      <td style={{ padding: "10px 12px", textAlign: "center" }}>
                        <button
                          onClick={() => toggleAttendance(student.phone)}
                          style={{
                            padding: "5px 16px",
                            borderRadius: "999px",
                            fontSize: "0.75rem",
                            fontWeight: 700,
                            border: "none",
                            cursor: "pointer",
                            background: isPresent === true ? "#dcfce7" : isPresent === false ? "#fee2e2" : "#f3f4f6",
                            color: isPresent === true ? "#166534" : isPresent === false ? "#991b1b" : "#9ca3af",
                            transition: "all 0.15s",
                          }}
                        >
                          {isPresent === true ? "Present" : isPresent === false ? "Absent" : "Unmarked"}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Save Button */}
      <div style={{ display: "flex", justifyContent: "flex-end", marginTop: "16px" }}>
        <button
          onClick={saveAttendance}
          disabled={saving}
          style={{
            padding: "10px 24px",
            background: "#0B192C",
            color: "#fff",
            borderRadius: "8px",
            fontWeight: 700,
            border: "none",
            fontSize: "0.85rem",
            cursor: saving ? "not-allowed" : "pointer",
            opacity: saving ? 0.6 : 1,
          }}
        >
          {saving ? "Saving..." : "Save Attendance"}
        </button>
      </div>
    </div>
  );
}
