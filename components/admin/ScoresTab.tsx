"use client";
import { useState, useEffect, useCallback, useMemo } from "react";
import { getAuthHeaders, getAuthSecret } from "@/lib/api";
import { BASIC_CLASS, MASTER_CLASS, PROFESSIONAL_CLASS, type CourseScoreConfig, type SubjectConfig } from "@/lib/scores";

const COURSES = [BASIC_CLASS, MASTER_CLASS, PROFESSIONAL_CLASS];

function gradeColor(grade: string): { bg: string; text: string } {
  switch (grade) {
    case "A": return { bg: "#dcfce7", text: "#166534" };
    case "B": return { bg: "#dbeafe", text: "#1e40af" };
    case "C": return { bg: "#fef9c3", text: "#854d0e" };
    case "D": return { bg: "#fed7aa", text: "#9a3412" };
    case "F": return { bg: "#fee2e2", text: "#991b1b" };
    default: return { bg: "#f3f4f6", text: "#374151" };
  }
}

function calcGrade(totalEarned: number, totalMax: number): { grade: string; pct: number } {
  if (totalMax === 0) return { grade: "F", pct: 0 };
  const pct = Math.round((totalEarned / totalMax) * 10000) / 100;
  if (pct >= 70) return { grade: "A", pct };
  if (pct >= 60) return { grade: "B", pct };
  if (pct >= 50) return { grade: "C", pct };
  if (pct >= 40) return { grade: "D", pct };
  return { grade: "F", pct };
}

interface StudentScores {
  phone: string;
  firstName: string;
  surname: string;
  course: string;
  scores?: Record<string, Record<string, number>>;
}

export function ScoresTab() {
  const [students, setStudents] = useState<StudentScores[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCourse, setSelectedCourse] = useState("Basic Class");
  const [search, setSearch] = useState("");
  const [editingScores, setEditingScores] = useState<Record<string, Record<string, Record<string, number>>>>({});
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const fetchStudents = useCallback(async () => {
    setLoading(true);
    try {
      const secret = getAuthSecret();
      const res = await fetch("/api/admin/scores", { headers: { Authorization: `Bearer ${secret}` }, cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setStudents(data.students || []);
      }
    } catch {}
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchStudents(); }, [fetchStudents]);

  const filteredStudents = useMemo(() => {
    const s = search.toLowerCase();
    return students.filter((st) => {
      if (st.course !== selectedCourse) return false;
      if (s) {
        const fullName = `${st.firstName || ""} ${st.surname || ""}`.toLowerCase();
        if (!fullName.includes(s) && !(st.phone || "").includes(s)) return false;
      }
      return true;
    });
  }, [students, selectedCourse, search]);

  const courseConfig = COURSES.find((c) => c.course === selectedCourse);

  const getStudentScore = useCallback(
    (phone: string, subject: string, component: string): number => {
      const editingComponent = editingScores[phone]?.[subject]?.[component];
      if (editingComponent !== undefined) {
        return editingComponent;
      }
      const existing = students.find((s) => s.phone === phone);
      return existing?.scores?.[subject]?.[component] || 0;
    },
    [editingScores, students]
  );

  const setStudentScore = useCallback(
    (phone: string, subject: string, component: string, value: number) => {
      setEditingScores((prev) => {
        const next = { ...prev };
        if (!next[phone]) next[phone] = {};
        if (!next[phone][subject]) next[phone][subject] = {};
        next[phone][subject][component] = value;
        return next;
      });
    },
    []
  );

  const calcStudentTotal = useCallback(
    (phone: string, config: CourseScoreConfig): number => {
      let total = 0;
      for (const subject of config.subjects) {
        for (const comp of subject.components) {
          total += getStudentScore(phone, subject.name, comp.name) || 0;
        }
      }
      return total;
    },
    [getStudentScore]
  );

  const saveAll = async () => {
    if (!courseConfig) return;
    setSaving(true);
    let saved = 0;
    try {
      for (const student of filteredStudents) {
        const hasChanges = editingScores[student.phone];
        if (!hasChanges) continue;

        const scores: Record<string, Record<string, number>> = {};
        for (const subject of courseConfig.subjects) {
          scores[subject.name] = {};
          for (const comp of subject.components) {
            scores[subject.name][comp.name] = getStudentScore(student.phone, subject.name, comp.name);
          }
        }

        const res = await fetch("/api/admin/scores", {
          method: "POST",
          headers: getAuthHeaders(),
          body: JSON.stringify({ phone: student.phone, course: selectedCourse, scores }),
        });
        if (res.ok) saved++;
      }
      if (saved > 0) {
        setSavedMsg(`Saved scores for ${saved} student${saved > 1 ? "s" : ""}`);
        setTimeout(() => { setSavedMsg(null); fetchStudents(); }, 2000);
      }
    } catch {}
    finally { setSaving(false); }
  };

  const isBasicClass = selectedCourse === "Basic Class";

  return (
    <div style={{ padding: "24px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px", flexWrap: "wrap", gap: "12px" }}>
        <h2 style={{ fontSize: "1.3rem", fontWeight: 800, color: "#0B192C" }}>📊 Scores Management</h2>
        <div style={{ display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" }}>
          <select
            value={selectedCourse}
            onChange={(e) => setSelectedCourse(e.target.value)}
            style={{ padding: "8px 12px", borderRadius: "8px", border: "1.5px solid #e5e7eb", fontSize: "0.85rem", fontWeight: 600, background: "#fff" }}
          >
            {COURSES.map((c) => (
              <option key={c.course} value={c.course}>{c.course}</option>
            ))}
          </select>
          <input
            type="text"
            placeholder="Search students..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ padding: "8px 12px", borderRadius: "8px", border: "1.5px solid #e5e7eb", fontSize: "0.85rem", width: "200px" }}
          />
          <button
            onClick={saveAll}
            disabled={saving}
            style={{
              padding: "8px 20px",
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
            {saving ? "Saving..." : "Save All"}
          </button>
        </div>
      </div>

      {savedMsg && (
        <div style={{ padding: "8px 16px", background: "#dcfce7", color: "#166534", borderRadius: "8px", marginBottom: "12px", fontSize: "0.85rem" }}>
          {savedMsg}
        </div>
      )}

      {loading ? (
        <p style={{ color: "#6b7280", padding: "24px" }}>Loading students...</p>
      ) : filteredStudents.length === 0 ? (
        <p style={{ color: "#9ca3af", padding: "24px", textAlign: "center" }}>No students found for {selectedCourse}</p>
      ) : (
        <div style={{ background: "#fff", border: "1px solid #e5e7eb", borderRadius: "12px", overflow: "hidden" }}>
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.8rem" }}>
              <thead>
                <tr style={{ background: "#f9fafb" }}>
                  <th style={{ padding: "10px 12px", textAlign: "left", fontSize: "0.7rem", fontWeight: 700, color: "#6b7280", textTransform: "uppercase", position: "sticky", left: 0, background: "#f9fafb", zIndex: 1, minWidth: "160px" }}>Student</th>
                  {courseConfig?.subjects.filter((s) => s.name !== "Attendance").map((subject) =>
                    subject.components.map((comp) => (
                      <th
                        key={`${subject.name}-${comp.name}`}
                        style={{ padding: "10px 12px", textAlign: "center", fontSize: "0.65rem", fontWeight: 700, color: "#6b7280", textTransform: "uppercase", minWidth: "90px" }}
                        title={`${subject.name} - ${comp.name} (max ${comp.max})`}
                      >
                        <div style={{ lineHeight: 1.2 }}>
                          {isBasicClass ? (
                            <>
                              <div style={{ fontSize: "0.6rem", color: "#9ca3af" }}>{subject.name.split(" ")[0]}</div>
                              <div>{comp.name === "test" ? "Test" : comp.name === "exam" ? "Exam" : `C${comp.name.replace("component", "")}`}</div>
                              <div style={{ fontSize: "0.55rem", color: "#d1d5db" }}>/{comp.max}</div>
                            </>
                          ) : (
                            <>
                              <div>{comp.name === "total" ? "Total" : comp.name}</div>
                              <div style={{ fontSize: "0.55rem", color: "#d1d5db" }}>/{comp.max}</div>
                            </>
                          )}
                        </div>
                      </th>
                    ))
                  ).flat()}
                  <th style={{ padding: "10px 12px", textAlign: "center", fontSize: "0.7rem", fontWeight: 700, color: "#6b7280", textTransform: "uppercase", minWidth: "100px" }}>Total</th>
                  <th style={{ padding: "10px 12px", textAlign: "center", fontSize: "0.7rem", fontWeight: 700, color: "#6b7280", textTransform: "uppercase", minWidth: "80px" }}>Grade</th>
                </tr>
              </thead>
              <tbody>
                {filteredStudents.map((student) => {
                  const total = courseConfig ? calcStudentTotal(student.phone, courseConfig) : 0;
                  const totalMax = courseConfig?.totalMax || 100;
                  const { grade, pct } = calcGrade(total, totalMax);
                  const gc = gradeColor(grade);

                  return (
                    <tr key={student.phone} style={{ borderTop: "1px solid #f3f4f6" }}>
                      <td style={{ padding: "10px 12px", fontWeight: 600, position: "sticky", left: 0, background: "#fff", zIndex: 1 }}>
                        <div>{student.firstName} {student.surname}</div>
                        <div style={{ fontSize: "0.65rem", color: "#9ca3af" }}>{student.phone}</div>
                      </td>
                      {courseConfig?.subjects.filter((s) => s.name !== "Attendance").map((subject) =>
                        subject.components.map((comp) => (
                          <td key={`${student.phone}-${subject.name}-${comp.name}`} style={{ padding: "6px 4px", textAlign: "center" }}>
                            <input
                              type="number"
                              min={0}
                              max={comp.max}
                              value={getStudentScore(student.phone, subject.name, comp.name)}
                              onChange={(e) => {
                                let val = parseInt(e.target.value) || 0;
                                if (val > comp.max) val = comp.max;
                                if (val < 0) val = 0;
                                setStudentScore(student.phone, subject.name, comp.name, val);
                              }}
                              style={{
                                width: "64px",
                                padding: "6px 4px",
                                border: "1.5px solid #e5e7eb",
                                borderRadius: "6px",
                                fontSize: "0.8rem",
                                textAlign: "center",
                                fontWeight: 600,
                              }}
                            />
                          </td>
                        ))
                      ).flat()}
                      <td style={{ padding: "10px 12px", textAlign: "center", fontWeight: 700, fontSize: "0.85rem" }}>
                        {total}
                        <span style={{ color: "#9ca3af", fontWeight: 400 }}>/{totalMax}</span>
                      </td>
                      <td style={{ padding: "10px 12px", textAlign: "center" }}>
                        <span style={{
                          display: "inline-block",
                          padding: "3px 10px",
                          borderRadius: "999px",
                          fontSize: "0.7rem",
                          fontWeight: 700,
                          background: gc.bg,
                          color: gc.text,
                        }}>
                          {grade} ({pct}%)
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
