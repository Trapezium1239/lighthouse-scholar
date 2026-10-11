"use client";
import { useState, useEffect, useCallback } from "react";
import { getAuthHeaders } from "@/lib/api";
import { useUnifiedYear, unifiedRoster, type StudentLike } from "@/lib/students";
import { YearFilterSelect } from "@/components/admin/YearFilterSelect";
import { Icon } from "@/components/ui/icon";

// ─── types ────────────────────────────────────────────────────────────────────

interface Student {
  id: string;
  firstName: string;
  surname: string;
  course: string;
  phone: string;
}

/** { "Week 1": { "Saturday": { [phone]: "1" | "0" | string } } } */
type AttendanceStore = Record<string, Record<string, Record<string, string>>>;

interface Session { week: string; day: "Saturday" | "Sunday" }

// ─── helpers ──────────────────────────────────────────────────────────────────

function buildSessions(numWeeks: number): Session[] {
  const out: Session[] = [];
  for (let w = 1; w <= numWeeks; w++) {
    out.push({ week: `Week ${w}`, day: "Saturday" });
    out.push({ week: `Week ${w}`, day: "Sunday" });
  }
  return out;
}

function getVal(store: AttendanceStore, week: string, day: string, phone: string): string {
  return store[week]?.[day]?.[phone] ?? "";
}

function presentCount(store: AttendanceStore, sessions: Session[], phone: string): number {
  return sessions.filter((s) => getVal(store, s.week, s.day, phone) === "1").length;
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

const TH: React.CSSProperties = {
  padding: "6px 8px",
  fontSize: ".72rem",
  fontWeight: 700,
  color: "#374151",
  background: "#f8fafc",
  borderBottom: "2px solid #e5e7eb",
  whiteSpace: "nowrap",
  textAlign: "center",
};

const TD: React.CSSProperties = {
  padding: "6px 8px",
  fontSize: ".78rem",
  borderBottom: "1px solid #f1f5f9",
  textAlign: "center",
  verticalAlign: "middle",
};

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
      style={{ width: 120, padding: "2px 6px", border: "1.5px solid #0B192C", borderRadius: 6, fontSize: ".8rem", fontWeight: 600 }}
    />
  );
}

// ─── one-tap cell: tap cycles ✓ → ✗ → back ──────────────────────────────────

function AttCell({
  value,
  onSave,
}: {
  value: string;
  onSave: (v: string) => void;
}) {
  const next = value === "1" ? "0" : "1";

  const bg =
    value === "1" ? "#dcfce7" :
    value === "0" ? "#fee2e2" :
    value         ? "#fef9c3" : "#f9fafb";

  const display = value === "1" ? "✓" : value === "0" ? "✗" : value || "—";

  // Everything stays one tap, notes still possible via right-click.
  return (
    <span
      onClick={() => onSave(next)}
      onContextMenu={(e) => { e.preventDefault(); onSave(prompt("Attendance note (leave blank to keep):", value) ?? value); }}
      title="Tap: ✓ in ⇄ ✗ out · Right-click: type a note"
      style={{ display: "inline-block", minWidth: 30, padding: "4px 8px", borderRadius: 8, background: bg, cursor: "pointer", fontWeight: 800, fontSize: ".85rem", color: value === "1" ? "#166534" : value === "0" ? "#991b1b" : "#92400e", userSelect: "none" }}
    >
      {display}
    </span>
  );
}

// ─── component ────────────────────────────────────────────────────────────────

export function AttendanceTrackerTab() {
  const [students, setStudents]   = useState<Student[]>([]);
  const [store, setStore]         = useState<AttendanceStore>({});
  const [numWeeks, setNumWeeks]   = useState(2);
  const [storeWeeks, setStoreWeeks] = useState<Set<string>>(new Set());
  const [loading, setLoading]     = useState(true);
  const [toast, setToast]         = useState<string | null>(null);
  const [history, setHistory]     = useState<AttendanceStore[]>([]);
  const [pendingSaves, setPending] = useState<Array<{ week: string; day: string; records: Record<string, string> }>>([]);

  // ONE shared year selection — identical to Roster & Payment and Scores.
  const [yearFilter, setYearFilter] = useUnifiedYear();

  // ── load ─────────────────────────────────────────────────────────────────
  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/weekly-attendance", { headers: getAuthHeaders(), cache: "no-store" });
      const j   = await res.json();
      setStudents(j.students || []);

      const serverStore: AttendanceStore = j.attendance || {};

      // Pre-fill weeks 1–2 (Sat+Sun) as present for all students; later weeks appear via "+ Add Week"
      const filled: AttendanceStore = { ...serverStore };
      const allStudents: Student[] = j.students || [];
      for (let w = 1; w <= 2; w++) {
        const wk = `Week ${w}`;
        for (const day of ["Saturday", "Sunday"]) {
          if (!filled[wk]) filled[wk] = {};
          if (!filled[wk][day]) filled[wk][day] = {};
          for (const s of allStudents) {
            const recKey = recKeyOf(allStudents, s);
            if (filled[wk][day][recKey] === undefined) {
              filled[wk][day][recKey] = "1";
            }
          }
        }
      }

      setStore(filled);

      // Weeks that exist in the stored register (so later weeks appear as the term grows)
      const storedWeekSet = new Set(
        Object.keys(filled)
          .map((k) => parseInt(k.replace("Week ", ""), 10))
          .filter((n) => !isNaN(n))
          .map((n) => `Week ${n}`)
      );
      setStoreWeeks(storedWeekSet);

      // Never shrink below the current term week (we are in week 2)
      const storedWeeks = Object.keys(filled)
        .map((k) => parseInt(k.replace("Week ", ""), 10))
        .filter((n) => !isNaN(n));
      if (storedWeeks.length > 0) {
        setNumWeeks(Math.max(2, ...storedWeeks));
      }
    } catch {
      showToast("Failed to load attendance.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  // Flush pending saves with debounce
  useEffect(() => {
    if (pendingSaves.length === 0) return;
    const t = setTimeout(async () => {
      // Batch: send each unique week+day combo once
      const map = new Map<string, Record<string, string>>();
      for (const { week, day, records } of pendingSaves) {
        const k = `${week}|||${day}`;
        map.set(k, { ...(map.get(k) || {}), ...records });
      }
      setPending([]);

      for (const [k, records] of Array.from(map.entries())) {
        const [week, day] = k.split("|||");
        try {
          await fetch("/api/admin/weekly-attendance", {
            method: "POST",
            headers: getAuthHeaders(),
            body: JSON.stringify({ week, day, records }),
          });
        } catch (err) { console.error("AttendanceTrackerTab load/mutation failed", err); }
      }
      showToast("Saved ✓");
    }, 800);
    return () => clearTimeout(t);
  }, [pendingSaves]);

  // ── helpers ───────────────────────────────────────────────────────────────
  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 2500);
  }

  function pushHistory() {
    setHistory((h) => [...h.slice(-9), JSON.parse(JSON.stringify(store))]);
  }

  function undo() {
    if (history.length === 0) return;
    const prev = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setStore(prev);
    showToast("Undo applied.");
  }

  function setCellValue(week: string, day: string, phone: string, val: string) {
    pushHistory();
    setStore((prev) => {
      const next = JSON.parse(JSON.stringify(prev)) as AttendanceStore;
      if (!next[week]) next[week] = {};
      if (!next[week][day]) next[week][day] = {};
      next[week][day][phone] = val;
      return next;
    });
    setPending((p) => [...p, { week, day, records: { [phone]: val } }]);
  }

  const sessions = buildSessions(12);
  // Show only weeks up to the current term week (default 2) plus any later
  // week that already holds marks (added on another device).
  const visibleSessions = sessions.filter(
    (s) =>
      storeWeeks.has(s.week) ||
      parseInt(s.week.replace("Week ", ""), 10) <= numWeeks
  );

  // One tap: mark every student present — only fills cells that are still
  // unmarked, so it never overwrites an existing ✓ (present) or ✗ (absent).
  function markWeekPresent() {
    pushHistory();
    const next = JSON.parse(JSON.stringify(store)) as AttendanceStore;
    for (const sess of visibleSessions) {
      if (!next[sess.week]) next[sess.week] = {};
      if (!next[sess.week][sess.day]) next[sess.week][sess.day] = {};
      const dayRecords: Record<string, string> = {};
      for (const s of students) {
        const key = recKeyOf(students, s);
        if (next[sess.week][sess.day][key] === undefined) {
          next[sess.week][sess.day][key] = "1";
          dayRecords[key] = "1";
        }
      }
      setPending((p) => [...p, { week: sess.week, day: sess.day, records: dayRecords }]);
    }
    setStore(next);
    showToast("Marked unmarked cells present ✓");
  }

  // Inline rename — updates the student everywhere (roster, scores, portal)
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

  // ── unified view: same list, same order, same year as every other tab ─────
  const visibleStudents = unifiedRoster(students, yearFilter);

  // ── render ────────────────────────────────────────────────────────────────
  if (loading) {
    return <div style={{ padding: 32, color: "#6b7280", textAlign: "center" }}>Loading attendance…</div>;
  }

  return (
    <div style={{ padding: "20px 16px" }}>
      {/* header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 16 }}>
        <h2 style={{ fontWeight: 800, fontSize: "1.1rem", color: "#0B192C", margin: 0 }}><Icon name="calendar" className="mr-2" />Attendance — Week {numWeeks}</h2>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
          <YearFilterSelect students={students} year={yearFilter} onChange={setYearFilter} />
          <span style={{ fontSize: ".75rem", color: "#6b7280", fontWeight: 600 }}>
            Showing {visibleStudents.length} of {students.length}
          </span>
          <button onClick={undo} disabled={history.length === 0}
            style={{ padding: "7px 14px", borderRadius: 8, border: "1px solid #e2e8f0", background: "#fff", fontSize: ".8rem", fontWeight: 600, cursor: history.length ? "pointer" : "default", opacity: history.length ? 1 : 0.4 }}>
            <Icon name="rotate" className="mr-1" />Undo
          </button>
          <button
            onClick={() => setNumWeeks(numWeeks + 1)}
            style={{ padding: "7px 14px", borderRadius: 8, border: "1px solid #e2e8f0", background: "#fff", color: "#0B192C", fontSize: ".8rem", fontWeight: 700, cursor: "pointer" }}>
            + Add Week {numWeeks + 1}
          </button>
          <button
            onClick={markWeekPresent}
            style={{ padding: "7px 14px", borderRadius: 8, border: "none", background: "#0B192C", color: "#fff", fontSize: ".8rem", fontWeight: 700, cursor: "pointer" }}>
            ✓ Mark present
          </button>
        </div>
      </div>
      <p style={{ fontSize: ".78rem", color: "#9ca3af", marginBottom: 12 }}>
        Tap <strong>✓ Mark present</strong> to fill unmarked cells, or tap any cell (✓ ⇄ ✗). Attendance counts over 100 in Scores.
      </p>

      <div style={{ overflowX: "auto" }}>
        <table style={{ borderCollapse: "collapse", minWidth: "max-content" }}>
          <thead>
            <tr>
              <th style={{ ...TH, textAlign: "left", minWidth: 160, position: "sticky", left: 0, zIndex: 1, background: "#f8fafc" }}>Student</th>
              <th style={{ ...TH, textAlign: "left", minWidth: 120 }}>Class</th>
              {visibleSessions.map((s) => (
                <th key={`${s.week}-${s.day}`} style={TH}>
                  <div>Wk{s.week.replace("Week ", "")}</div>
                  <div style={{ fontWeight: 500, fontSize: ".65rem", color: "#6b7280" }}>{s.day.slice(0, 3)}</div>
                </th>
              ))}
              <th style={{ ...TH, background: "#eef2ff", color: "#3730a3" }}>Total Present</th>
            </tr>
          </thead>
          <tbody>
            {visibleStudents.map((s, i) => {
              const recKey = recKeyOf(students, s);
              const total = visibleSessions.filter((sess) => getVal(store, sess.week, sess.day, recKey) === "1").length;
              return (
                <tr key={s.id} style={{ background: i % 2 === 0 ? "#fff" : "#fafafa" }}>
                  <td style={{ ...TD, textAlign: "left", fontWeight: 600, position: "sticky", left: 0, background: i % 2 === 0 ? "#fff" : "#fafafa", zIndex: 1 }}>
                    <NameCell value={s.firstName} onSave={(v) => saveStudentField(s.id, "firstName", v)} />{" "}
                    <NameCell value={s.surname} onSave={(v) => saveStudentField(s.id, "surname", v)} />
                    {s.phone && <div style={{ fontWeight: 400, fontSize: ".66rem", color: "#8fa3b5" }}>{s.phone}</div>}
                  </td>
                  <td style={{ ...TD, textAlign: "left", color: "#6b7280", fontSize: ".72rem" }}>{s.course}</td>
                  {visibleSessions.map((sess) => (
                    <td key={`${sess.week}-${sess.day}`} style={TD}>
                      <AttCell
                        value={getVal(store, sess.week, sess.day, recKey)}
                        onSave={(v) => setCellValue(sess.week, sess.day, recKey, v)}
                      />
                    </td>
                  ))}
                  <td style={{ ...TD, fontWeight: 800, color: "#3730a3", background: "#eef2ff" }}>
                    {total}/{visibleSessions.length} · {visibleSessions.length > 0 ? Math.round((total / visibleSessions.length) * 100) : 0}%
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {students.length === 0 && (
        <p style={{ textAlign: "center", color: "#9ca3af", marginTop: 32 }}>No students found. Run the seed script first.</p>
      )}
      {students.length > 0 && visibleStudents.length === 0 && (
        <p style={{ textAlign: "center", color: "#9ca3af", marginTop: 32 }}>
          No students in {yearFilter}. Pick another year or “All years”.
        </p>
      )}

      {toast && (
        <div style={{ position: "fixed", bottom: 24, right: 24, background: "#0B192C", color: "#fff", padding: "10px 18px", borderRadius: 10, fontWeight: 600, fontSize: ".85rem", zIndex: 9999, boxShadow: "0 4px 20px rgba(0,0,0,0.25)" }}>
          {toast}
        </div>
      )}
    </div>
  );
}
