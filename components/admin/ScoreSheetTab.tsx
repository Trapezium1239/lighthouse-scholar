"use client";
import { useState, useEffect, useCallback } from "react";
import { getAuthHeaders } from "@/lib/api";
import { useUnifiedYear, unifiedRoster, type StudentLike } from "@/lib/students";
import { YearFilterSelect } from "@/components/admin/YearFilterSelect";
import { Icon } from "@/components/ui/icon";
import { getCourseConfig } from "@/lib/scores";
import { gradeColor, calculateGrade } from "@/lib/grading";

// ─── types ────────────────────────────────────────────────────────────────────

interface Student {
  id: string;
  firstName: string;
  surname: string;
  course: string;
  phone: string;
}

interface ScoreEntry {
  subjects:    Record<string, Record<string, number>>;
  attendance:  number;   // percentage 0–100
  total:       number;   // percentage 0–100
  grade:       string;
}

type ScoresStore = Record<string, ScoreEntry>;

// { "Week 1": { "Saturday": { phone: "1" } } }
type AttendanceStore = Record<string, Record<string, Record<string, string>>>;

// ─── attendance helpers ───────────────────────────────────────────────────────

function computeAttendancePct(attStore: AttendanceStore, phone: string): number {
  let held = 0;
  let present = 0;
  for (const week of Object.values(attStore)) {
    for (const day of Object.values(week)) {
      const val = day[phone];
      if (val !== undefined) {
        held++;
        if (val === "1") present++;
      }
    }
  }
  if (held === 0) return 0;
  return Math.round((present / held) * 100);
}

/**
 * Record key: use the phone when it uniquely identifies the student, else the
 * id (two students may share one phone number — e.g. siblings on one line).
 */
function recKeyOf(students: Student[], s: Student): string {
  if (!s.phone) return s.id;
  const dup = students.filter((x) => x.phone === s.phone).length > 1;
  return dup ? s.id : s.phone;
}

// ─── inline name edit — updates the student everywhere ───────────────────────

function NameCell({ value, onSave }: { value: string; onSave: (v: string) => void }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft]     = useState(value);

  useEffect(() => { setDraft(value); }, [value]);

  if (!editing) {
    return (
      <span
        onClick={() => setEditing(true)}
        title="Tap to rename (updates everywhere)"
        style={{ cursor: "text", borderBottom: "1px dashed #cbd5e1" }}
      >
        {value || "—"}
      </span>
    );
  }
  return (
    <input
      autoFocus
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      onKeyDown={(e) => {
        if (e.key === "Enter")  { onSave(draft.trim()); setEditing(false); }
        if (e.key === "Escape") { setDraft(value); setEditing(false); }
      }}
      onBlur={() => { onSave(draft.trim()); setEditing(false); }}
      style={{ width: 120, padding: "2px 6px", border: "1.5px solid #0B192C", borderRadius: 6, fontSize: ".82rem", fontWeight: 600 }}
    />
  );
}

// ─── score helpers ────────────────────────────────────────────────────────────

/**
 * Recompute the percentage total for a student locally (mirrors server logic).
 * Attendance mark comes from the pre-computed attendance % stored in the entry.
 */
function localTotal(student: Student, entry: ScoreEntry): number {
  const config = getCourseConfig(student.course);
  if (!config) return 0;

  let earned = 0;
  for (const subj of config.subjects) {
    if (subj.name === "Attendance") {
      // Prefer an explicit override (subjects.Attendance.total), else the register %
      const overridden = Number(entry.subjects?.["Attendance"]?.total);
      const attMark = Number.isFinite(overridden) && entry.subjects?.["Attendance"]?.total !== undefined
        ? overridden
        : Number(entry.attendance ?? 0);
      earned += Math.min(attMark, 100);
    } else {
      const subjScores = entry.subjects?.[subj.name] || {};
      let subjEarned = 0;
      if (typeof subjScores.total === "number" && Number.isFinite(subjScores.total)) {
        subjEarned = Math.min(subjScores.total, subj.max);
      } else {
        for (const comp of subj.components) {
          subjEarned += Math.min(subjScores[comp.name] || 0, comp.max);
        }
        subjEarned = Math.min(subjEarned, subj.max);
      }
      earned += subjEarned;
    }
  }

  if (config.totalMax === 0) return 0;
  return Math.round((earned / config.totalMax) * 10000) / 100;
}

// ─── sub-components ───────────────────────────────────────────────────────────

function ScoreCell({
  value,
  max,
  readOnly,
  onSave,
}: {
  value: number | undefined;
  max: number;
  readOnly?: boolean;
  onSave: (v: number) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft]     = useState(String(value ?? ""));

  useEffect(() => { setDraft(String(value ?? "")); }, [value]);

  const display = value !== undefined && value !== null ? String(value) : "—";

  if (readOnly) {
    return (
      <span style={{ color: "#6b7280", fontWeight: 600 }}>{display}</span>
    );
  }

  if (!editing) {
    return (
      <span
        onClick={() => setEditing(true)}
        title={`Click to edit (max ${max})`}
        style={{ cursor: "text", borderBottom: "1px dashed #cbd5e1", display: "inline-block", minWidth: 28, textAlign: "center" }}
      >
        {display}
      </span>
    );
  }

  return (
    <input
      autoFocus
      type="number"
      min={0}
      max={max}
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          const n = Math.min(Math.max(0, Number(draft)), max);
          onSave(n);
          setDraft(String(n));
          setEditing(false);
        }
        if (e.key === "Escape") {
          setDraft(String(value ?? ""));
          setEditing(false);
        }
      }}
      onBlur={() => {
        const n = Math.min(Math.max(0, Number(draft)), max);
        onSave(n);
        setDraft(String(n));
        setEditing(false);
      }}
      style={{ width: 52, padding: "2px 4px", border: "1.5px solid #0B192C", borderRadius: 6, fontSize: ".78rem", textAlign: "center" }}
    />
  );
}

// ─── main component ───────────────────────────────────────────────────────────

export function ScoreSheetTab() {
  const [students,   setStudents]   = useState<Student[]>([]);
  const [scores,     setScores]     = useState<ScoresStore>({});
  const [attStore,   setAttStore]   = useState<AttendanceStore>({});
  const [loading,    setLoading]    = useState(true);
  const [expanded,   setExpanded]   = useState<string | null>(null);
  const [toast,      setToast]      = useState<string | null>(null);
  const [history,    setHistory]    = useState<ScoresStore[]>([]);
  const [saving,     setSaving]     = useState<Record<string, boolean>>({});

  // ONE shared year selection — identical to Roster & Payment and Attendance.
  const [yearFilter, setYearFilter] = useUnifiedYear();

  // ── load ─────────────────────────────────────────────────────────────────
  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [scRes, attRes] = await Promise.all([
        fetch("/api/admin/simple-scores",     { headers: getAuthHeaders(), cache: "no-store" }),
        fetch("/api/admin/weekly-attendance", { headers: getAuthHeaders(), cache: "no-store" }),
      ]);
      const scData  = await scRes.json();
      const attData = await attRes.json();

      const studentList: Student[] = scData.students || attData.students || [];
      setStudents(studentList);
      setAttStore(attData.attendance || {});

      // Merge attendance percentages into score entries
      const rawScores: ScoresStore = scData.scores || {};
      const merged: ScoresStore    = { ...rawScores };
      for (const s of studentList) {
        const recKey = recKeyOf(studentList, s);
        const pct = computeAttendancePct(attData.attendance || {}, recKey);
        if (!merged[recKey]) merged[recKey] = { subjects: {}, attendance: pct, total: 0, grade: "F" };
        else merged[recKey] = { ...merged[recKey], attendance: pct };
        // Fresh totals: the register % just merged may be newer than the stored
        // snapshot, so recompute the total (and grade) right here.
        const entry = merged[recKey];
        entry.total = localTotal(s, entry);
        entry.grade = calculateGrade(entry.total).grade;
      }
      setScores(merged);
    } catch {
      showToast("Failed to load scores.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  // ── helpers ───────────────────────────────────────────────────────────────
  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 2500);
  }

  function pushHistory() {
    setHistory((h) => [...h.slice(-9), JSON.parse(JSON.stringify(scores))]);
  }

  function undo() {
    if (history.length === 0) return;
    const prev = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setScores(prev);
    showToast("Undo applied.");
  }

  // Inline rename — updates the student everywhere (roster, attendance, portal)
  const saveStudentField = useCallback(async (id: string, field: "firstName" | "surname", value: string) => {
    const v = value.trim();
    if (!v || v === "") return;
    try {
      const res = await fetch("/api/admin/students", {
        method: "PUT",
        headers: getAuthHeaders(),
        body: JSON.stringify({ id, [field]: v }),
      });
      if (!res.ok) throw new Error((await res.json()).error || "Save failed");
      setStudents((prev) => prev.map((x) => (x.id === id ? { ...x, [field]: v } : x)));
      showToast("Saved ✓");
    } catch (e: any) {
      showToast("Save error: " + e.message);
    }
  }, []);

  // ── update a single component value ──────────────────────────────────────
  async function saveComponent(phone: string, subjName: string, compName: string, value: number) {
    if (!phone) return;
    pushHistory();

    // Optimistic local update
    setScores((prev) => {
      const next: ScoresStore = JSON.parse(JSON.stringify(prev));
      if (!next[phone]) next[phone] = { subjects: {}, attendance: 0, total: 0, grade: "F" };
      if (!next[phone].subjects[subjName]) next[phone].subjects[subjName] = {};
      next[phone].subjects[subjName][compName] = value;

      // Recompute total locally for instant feedback
      const student = students.find((s) => recKeyOf(students, s) === phone);
      if (student) {
        const pct = localTotal(student, next[phone]);
        next[phone].total = pct;
        next[phone].grade = calculateGrade(pct).grade;
      }
      return next;
    });

    setSaving((p) => ({ ...p, [phone]: true }));
    try {
      await fetch("/api/admin/simple-scores", {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({ phone, subject: subjName, component: compName, value }),
      });
    } catch (e: any) {
      showToast("Save error: " + e.message);
    } finally {
      setSaving((p) => ({ ...p, [phone]: false }));
    }
  }

  // ── unified view: same list, same order, same year as every other tab ─────
  const visibleStudents = unifiedRoster(students, yearFilter);

  // ── render ────────────────────────────────────────────────────────────────
  if (loading) {
    return <div style={{ padding: 32, color: "#6b7280", textAlign: "center" }}>Loading scores…</div>;
  }

  return (
    <div style={{ padding: "20px 16px" }}>
      {/* header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 16 }}>
        <h2 style={{ fontWeight: 800, fontSize: "1.1rem", color: "#0B192C", margin: 0 }}><Icon name="chart" className="mr-2" />Score Sheet</h2>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
          <YearFilterSelect students={students} year={yearFilter} onChange={setYearFilter} />
          <span style={{ fontSize: ".75rem", color: "#6b7280", fontWeight: 600 }}>
            Showing {visibleStudents.length} of {students.length}
          </span>
        </div>
        <button onClick={undo} disabled={history.length === 0}
          style={{ padding: "7px 14px", borderRadius: 8, border: "1px solid #e2e8f0", background: "#fff", fontSize: ".8rem", fontWeight: 600, cursor: history.length ? "pointer" : "default", opacity: history.length ? 1 : 0.4 }}>
          <Icon name="rotate" className="mr-1" />Undo
        </button>
      </div>
      <p style={{ fontSize: ".78rem", color: "#6b7280", marginBottom: 12 }}>
        Click any mark to edit (Enter saves, Esc cancels). Attendance is computed automatically from weekly attendance records.
      </p>

      <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ background: "#f8fafc" }}>
              <th style={{ padding: "8px 12px", textAlign: "left", fontWeight: 700, fontSize: ".8rem", borderBottom: "2px solid #e5e7eb" }}>Student</th>
              <th style={{ padding: "8px 12px", textAlign: "left", fontWeight: 700, fontSize: ".8rem", borderBottom: "2px solid #e5e7eb" }}>Class</th>
              <th style={{ padding: "8px 12px", textAlign: "center", fontWeight: 700, fontSize: ".8rem", borderBottom: "2px solid #e5e7eb" }}>Total (/100)</th>
              <th style={{ padding: "8px 12px", textAlign: "center", fontWeight: 700, fontSize: ".8rem", borderBottom: "2px solid #e5e7eb" }}>Grade</th>
              <th style={{ padding: "8px 12px", textAlign: "center", fontWeight: 700, fontSize: ".8rem", borderBottom: "2px solid #e5e7eb" }}>▼</th>
            </tr>
          </thead>
          <tbody>
            {visibleStudents.map((s, i) => {
              const recKey  = recKeyOf(students, s);
              const entry   = scores[recKey] || { subjects: {}, attendance: 0, total: 0, grade: "F" };
              const isExp   = expanded === recKey;
              const config  = getCourseConfig(s.course);
              const gColor  = gradeColor(entry.grade || "F");
              const isSav   = saving[recKey];
              const attPct  = computeAttendancePct(attStore, recKey);

              return (
                <>
                  {/* summary row */}
                  <tr key={recKey} style={{ background: isExp ? "#f0f9ff" : i % 2 === 0 ? "#fff" : "#fafafa" }}>
                    <td style={{ padding: "10px 12px", fontWeight: 600, fontSize: ".85rem" }}>
                      <NameCell value={s.firstName} onSave={(v) => saveStudentField(s.id, "firstName", v)} />{" "}
                      <NameCell value={s.surname} onSave={(v) => saveStudentField(s.id, "surname", v)} />
                      {s.phone && <span style={{ marginLeft: 6, fontSize: ".68rem", color: "#8fa3b5" }}>{s.phone}</span>}
                      {isSav && <span style={{ marginLeft: 6, fontSize: ".7rem", color: "#6b7280" }}>saving…</span>}
                    </td>
                    <td style={{ padding: "10px 12px", fontSize: ".8rem", color: "#6b7280" }}>{s.course}</td>
                    <td style={{ padding: "10px 12px", textAlign: "center", fontWeight: 800, fontSize: ".9rem", color: "#0B192C" }}>
                      {entry.total?.toFixed(1) ?? "—"}
                    </td>
                    <td style={{ padding: "10px 12px", textAlign: "center" }}>
                      <span style={{ background: gColor.bg, color: gColor.text, padding: "3px 12px", borderRadius: 999, fontWeight: 800, fontSize: ".8rem" }}>
                        {entry.grade || "—"}
                      </span>
                    </td>
                    <td style={{ padding: "10px 12px", textAlign: "center" }}>
                      <button
                        onClick={() => setExpanded(isExp ? null : recKey)}
                        style={{ background: "none", border: "none", cursor: "pointer", fontSize: "1rem", color: "#0B192C" }}>
                        {isExp ? "▲" : "▼"}
                      </button>
                    </td>
                  </tr>

                  {/* expanded detail row */}
                  {isExp && config && (
                    <tr key={recKey + "-exp"}>
                      <td colSpan={5} style={{ background: "#f0f9ff", padding: "16px 20px", borderBottom: "2px solid #bae6fd" }}>
                        <div style={{ display: "flex", flexWrap: "wrap", gap: 16 }}>
                          {config.subjects.map((subj) => {
                            const isAttendance = subj.name === "Attendance";

                            return (
                              <div
                                key={subj.name}
                                style={{ background: "#fff", border: "1.5px solid #e5e7eb", borderRadius: 10, padding: "12px 14px", minWidth: 160 }}
                              >
                                <div style={{ fontWeight: 700, fontSize: ".8rem", color: "#0B192C", marginBottom: 8 }}>
                                  {subj.name}
                                  <span style={{ fontWeight: 500, color: "#6b7280", marginLeft: 4 }}>/{subj.max}</span>
                                </div>

                                {isAttendance ? (
                                  /* Attendance — auto from weekly-attendance (over 100), tap to override */
                                  <div>
                                    <div style={{ fontSize: ".75rem", color: "#6b7280", marginBottom: 4 }}>Auto — tap to override</div>
                                    <ScoreCell
                                      value={entry.subjects?.[subj.name]?.total ?? attPct}
                                      max={subj.max}
                                      onSave={(v) => saveComponent(recKey, subj.name, "total", v)}
                                    />
                                    <div style={{ fontSize: ".72rem", color: "#6b7280", marginTop: 2 }}>Register says {attPct}/100</div>
                                  </div>
                                ) : (
                                  /* Editable subject components */
                                  <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                                    {subj.components.map((comp) => {
                                      const compVal = entry.subjects?.[subj.name]?.[comp.name];
                                      return (
                                        <div key={comp.name} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                                          <span style={{ fontSize: ".75rem", color: "#374151" }}>
                                            {comp.label || comp.name}
                                          </span>
                                          <ScoreCell
                                            value={compVal}
                                            max={comp.max}
                                            onSave={(v) => saveComponent(recKey, subj.name, comp.name, v)}
                                          />
                                        </div>
                                      );
                                    })}
                                    {/* subject subtotal */}
                                    <div style={{ borderTop: "1px solid #e5e7eb", paddingTop: 4, marginTop: 2, display: "flex", justifyContent: "space-between", fontSize: ".75rem", fontWeight: 700 }}>
                                      <span style={{ color: "#6b7280" }}>Subtotal</span>
                                      <span style={{ color: "#0B192C" }}>
                                        {subj.components.reduce((sum, c) => {
                                          const v = entry.subjects?.[subj.name]?.[c.name];
                                          return sum + (typeof v === "number" ? v : 0);
                                        }, 0)}/{subj.max}
                                      </span>
                                    </div>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </td>
                    </tr>
                  )}
                </>
              );
            })}
          </tbody>
        </table>
      </div>

      {students.length === 0 && (
        <p style={{ textAlign: "center", color: "#6b7280", marginTop: 32 }}>No students found. Run the seed script first.</p>
      )}

      {toast && (
        <div style={{ position: "fixed", bottom: 24, right: 24, background: "#0B192C", color: "#fff", padding: "10px 18px", borderRadius: 10, fontWeight: 600, fontSize: ".85rem", zIndex: 9999, boxShadow: "0 4px 20px rgba(0,0,0,0.25)" }}>
          {toast}
        </div>
      )}
    </div>
  );
}
