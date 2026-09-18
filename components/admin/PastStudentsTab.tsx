"use client";
import { Fragment, useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { getAuthHeaders } from "@/lib/api";
import type { CourseScoreConfig } from "@/lib/scores";

const BASE_YEARS = ["2023", "2024", "2025", "2026"];
const COURSES = ["Basic Class", "Master Class", "Professional Class"];

interface PreviewRow {
  name: string;
  phone: string;
  firstName?: string;
  serial: string | null;
  action: "create" | "extend" | "skip";
}

interface Summary {
  createCount: number;
  extendCount: number;
  skipCount: number;
  invalidCount: number;
  rows: PreviewRow[];
  invalid: { raw: string; error?: string }[];
}

interface FilePreview {
  file: File;
  mode: string;
  rows: any[];
  validCount: number;
  invalidCount: number;
}

/** One editable subject block in the marks editor. */
interface MarksSubjectDraft {
  name: string;
  configured: boolean; // part of the class score config (subject name locked)
  rows: { key: string; label: string; max: number; value: string }[];
}

/** Editable cells of one roster row. */
interface RowDraft {
  phone: string;
  resultsTotal: string;
  position: string;
  typingSpeed: string;
  typingAccuracy: string;
}

interface RosterStudent {
  id: string;
  serial: string;
  surname: string;
  firstName: string;
  name: string;
  phone: string;
  intake: string;
  resultsTotal: number | null;
  position: number | null;
  typingSpeed: string | null;
  typingAccuracy: string | null;
  scores: Record<string, Record<string, number>>;
  transcriptReleased: boolean;
}

interface RosterData {
  intake: string;
  course: string;
  count: number;
  students: RosterStudent[];
  config: CourseScoreConfig | null;
  intakes: string[];
}

/** Editable copy of one roster row (phone, result, position, typing). */
interface RowDraft {
  phone: string;
  resultsTotal: string;
  position: string;
  typingSpeed: string;
  typingAccuracy: string;
}

/** Working copy of one student's marks while the marks editor is open. */
interface MarksSubjectDraft {
  name: string;
  configured: boolean;
  rows: { key: string; label: string; max: number; value: string }[];
}

/**
 * Past Students — bulk entry for the 2023, 2024 and 2025 cohorts (plus the
 * current set). Every record gets a serial number automatically, and the phone
 * number entered here is the student's portal login. The roster below lets the
 * admin add phones later, enter marks (new scores) and open new years.
 */
export function PastStudentsTab() {
  const [years, setYears] = useState<string[]>([...BASE_YEARS]);
  const [year, setYear] = useState("2025");
  const [course, setCourse] = useState("Basic Class");
  const [text, setText] = useState("");
  const [summary, setSummary] = useState<Summary | null>(null);
  const [created, setCreated] = useState<{ name: string; phone: string; serial: string }[] | null>(null);
  const [filePreview, setFilePreview] = useState<FilePreview | null>(null);
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const [coverage, setCoverage] = useState<{ total: number; missing: number; nextSerial: string } | null>(null);
  const [roster, setRoster] = useState<RosterData | null>(null);
  const [rosterLoading, setRosterLoading] = useState(false);
  const [drafts, setDrafts] = useState<Record<string, RowDraft>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [marksEdit, setMarksEdit] = useState<MarksSubjectDraft[] | null>(null);
  const [marksSaving, setMarksSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const loadCoverage = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/past-students", { headers: getAuthHeaders(), cache: "no-store" });
      if (res.ok) setCoverage(await res.json());
    } catch {}
  }, []);

  useEffect(() => {
    loadCoverage();
  }, [loadCoverage]);

  /** Load the roster for the selected year + class. */
  const loadRoster = useCallback(async (intake: string, crs: string) => {
    setRosterLoading(true);
    try {
      const j = await post({ action: "roster", intake, course: crs });
      setRoster(j);
      // Fold any years already on file into the year dropdown.
      const known = Array.from(new Set([...BASE_YEARS, ...(j.intakes || [])])).sort();
      setYears(known);
      setDrafts({});
      setExpandedId(null);
      setMarksEdit(null);
    } catch {
      setRoster(null);
    } finally {
      setRosterLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRoster(year, course);
  }, [year, course, loadRoster]);

  /** ➕ New year — prompt for a 4-digit year and open it. */
  const addYear = () => {
    const y = (window.prompt("Open a new year — type the year, e.g. 2027") || "").trim();
    if (!/^(19|20)\d{2}$/.test(y)) {
      if (y) flash("Enter a 4-digit year like 2027.", false);
      return;
    }
    setYears((cur) => (cur.includes(y) ? cur : [...cur, y].sort()));
    setYear(y);
    flash(`Year ${y} is now open — import or add students into it.`, true);
  };

  const flash = (text: string, ok = true) => {
    setMsg({ text, ok });
    setTimeout(() => setMsg(null), 6000);
  };

  const post = async (body: Record<string, unknown>) => {
    const res = await fetch("/api/admin/past-students", {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify(body),
    });
    const j = await res.json();
    if (!res.ok) throw new Error(j.error || "Request failed");
    return j;
  };

  const preview = async () => {
    setBusy(true);
    setCreated(null);
    try {
      setSummary(await post({ action: "preview", intake: year, course, text }));
    } catch (e: any) {
      flash(e.message, false);
    } finally {
      setBusy(false);
    }
  };

  // ── roster row editing ───────────────────────────────────────────────────

  const rowDraft = (s: RosterStudent): RowDraft => ({
    phone: s.phone || "",
    resultsTotal: s.resultsTotal === null || s.resultsTotal === undefined ? "" : String(s.resultsTotal),
    position: s.position === null || s.position === undefined ? "" : String(s.position),
    typingSpeed: s.typingSpeed || "",
    typingAccuracy: s.typingAccuracy || "",
  });

  const draftOf = (s: RosterStudent): RowDraft => drafts[s.id] || rowDraft(s);

  const dirtyOf = (s: RosterStudent): boolean => {
    const d = drafts[s.id];
    if (!d) return false;
    const o = rowDraft(s);
    return (Object.keys(o) as (keyof RowDraft)[]).some((k) => o[k] !== d[k]);
  };

  const setDraft = (id: string, field: keyof RowDraft, value: string) => {
    const s = roster?.students.find((x) => x.id === id);
    if (!s) return;
    setDrafts((cur) => ({ ...cur, [id]: { ...rowDraft(s), ...cur[id], [field]: value } }));
  };

  const resetDraft = (id: string) => {
    setDrafts((cur) => {
      const next = { ...cur };
      delete next[id];
      return next;
    });
  };

  /** Save the edited fields of one roster row (phone, result, position…). */
  const saveRow = async (s: RosterStudent) => {
    const d = drafts[s.id];
    if (!d) return;
    const o = rowDraft(s);
    const patch: Record<string, unknown> = {};
    if (d.phone !== o.phone) patch.phone = d.phone.trim();
    if (d.resultsTotal !== o.resultsTotal) patch.resultsTotal = d.resultsTotal.trim();
    if (d.position !== o.position) patch.position = d.position.trim();
    if (d.typingSpeed !== o.typingSpeed) patch.typingSpeed = d.typingSpeed.trim();
    if (d.typingAccuracy !== o.typingAccuracy) patch.typingAccuracy = d.typingAccuracy.trim();
    if (Object.keys(patch).length === 0) return;
    setSavingId(s.id);
    try {
      await post({ action: "update", id: s.id, patch });
      flash("Saved — the record and its transcript are up to date.", true);
      resetDraft(s.id);
      await loadRoster(year, course);
    } catch (e: any) {
      flash(e.message, false);
    } finally {
      setSavingId(null);
    }
  };

  /** Move one student to another year (their transcript follows the year). */
  const moveStudent = async (s: RosterStudent, newYear: string) => {
    if (newYear === s.intake) return;
    setSavingId(s.id);
    try {
      await post({ action: "update", id: s.id, patch: { intake: newYear } });
      flash(`${s.name} moved to the ${newYear} set.`, true);
      setYear(newYear);
      await loadRoster(newYear, course);
    } catch (e: any) {
      flash(e.message, false);
    } finally {
      setSavingId(null);
    }
  };

  const save = async () => {
    if (!summary) return;
    setBusy(true);
    try {
      const j = await post({ action: "paste", intake: year, course, text });
      setCreated(j.students || []);
      setSummary(null);
      setText("");
      loadCoverage();
      loadRoster(year, course);
      flash(`Imported ${j.created} new record(s) — ${j.extended} added to an existing student.`, true);
    } catch (e: any) {
      flash(e.message, false);
    } finally {
      setBusy(false);
    }
  };

  // ── marks editor (add / change a score) ──────────────────────────────────

  const openMarks = (s: RosterStudent) => {
    if (expandedId === s.id) {
      setExpandedId(null);
      setMarksEdit(null);
      return;
    }
    const config = roster?.config || null;
    const stored = s.scores || {};
    const names = new Set<string>([
      ...(config ? config.subjects.filter((x) => x.name !== "Attendance").map((x) => x.name) : []),
      ...Object.keys(stored),
    ]);
    const subs: MarksSubjectDraft[] = [];
    for (const name of Array.from(names)) {
      const cfgSubject = config?.subjects.find((x) => x.name === name && x.name !== "Attendance");
      if (cfgSubject) {
        const rows = cfgSubject.components.map((c) => ({
          key: c.name,
          label: c.label || c.name,
          max: c.max,
          value: stored[name] && stored[name][c.name] !== undefined ? String(stored[name][c.name]) : "",
        }));
        if (stored[name] && stored[name].total !== undefined) {
          rows.push({ key: "total", label: "Imported total", max: cfgSubject.max, value: String(stored[name].total) });
        }
        subs.push({ name, configured: true, rows });
      } else {
        const m = stored[name] || {};
        const keys = Object.keys(m);
        const rows = keys.length > 0
          ? keys.map((k) => ({ key: k, label: k === "total" ? "Score" : k, max: 100, value: String(m[k] ?? "") }))
          : [{ key: "total", label: "Score", max: 100, value: "" }];
        subs.push({ name, configured: false, rows });
      }
    }
    if (subs.length === 0) {
      subs.push({ name: "", configured: false, rows: [{ key: "total", label: "Score", max: 100, value: "" }] });
    }
    setExpandedId(s.id);
    setMarksEdit(subs);
  };

  const updMark = (si: number, ri: number, value: string) => {
    setMarksEdit((cur) =>
      cur
        ? cur.map((s, i) => (i === si ? { ...s, rows: s.rows.map((r, j) => (j === ri ? { ...r, value } : r)) } : s))
        : cur
    );
  };

  const updSubjectName = (si: number, name: string) => {
    setMarksEdit((cur) => (cur ? cur.map((s, i) => (i === si ? { ...s, name } : s)) : cur));
  };

  const addSubject = () => {
    setMarksEdit((cur) => [
      ...(cur || []),
      { name: "", configured: false, rows: [{ key: "total", label: "Score", max: 100, value: "" }] },
    ]);
  };

  const removeSubject = (si: number) => {
    setMarksEdit((cur) => (cur ? cur.filter((_, i) => i !== si) : cur));
  };

  const closeMarks = () => {
    setExpandedId(null);
    setMarksEdit(null);
  };

  /** Save the marks editor back onto the student (drives their transcript). */
  const saveMarks = async (s: RosterStudent) => {
    if (!marksEdit) return;
    const scores: Record<string, Record<string, number>> = {};
    for (const sub of marksEdit) {
      const name = sub.name.trim();
      if (!name) continue;
      const comps: Record<string, number> = {};
      for (const r of sub.rows) {
        const v = r.value.trim();
        if (v === "") continue;
        comps[r.key] = Math.max(0, Math.min(r.max, Number(v) || 0));
      }
      if (Object.keys(comps).length === 0) continue;
      // For configured subjects a leftover imported "total" is dropped as soon
      // as real parts exist — the transcript recomputes it from the parts.
      if (sub.configured && comps.total !== undefined) {
        const parts = Object.keys(comps).filter((k) => k !== "total");
        if (parts.length > 0) delete comps.total;
      }
      scores[name] = comps;
    }
    setMarksSaving(true);
    try {
      await post({ action: "update", id: s.id, patch: { scores } });
      flash("Marks saved — the transcript updates automatically.", true);
      closeMarks();
      await loadRoster(year, course);
    } catch (e: any) {
      flash(e.message, false);
    } finally {
      setMarksSaving(false);
    }
  };

  /** Assign serial numbers to every existing record that has none yet. */
  const backfill = async () => {
    setBusy(true);
    try {
      const j = await post({ action: "serials" });
      loadCoverage();
      loadRoster(year, course);
      flash(`Serial numbers assigned to ${j.assigned} record(s). Next is ${j.nextSerial}.`, true);
    } catch (e: any) {
      flash(e.message, false);
    } finally {
      setBusy(false);
    }
  };

  /** Upload a spreadsheet (score sheet or student list) for this year + course. */
  const upload = async (file: File) => {
    setBusy(true);
    setSummary(null);
    setCreated(null);
    try {
      const form = new FormData();
      form.append("file", file);
      form.append("options", JSON.stringify({ intake: year, course }));
      form.append("dryRun", "1");
      const res = await fetch("/api/admin/import-students", {
        method: "POST",
        headers: getAuthHeaders(),
        body: form,
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error || "Could not read the file");
      setFilePreview({
        file,
        mode: j.mode || "studentlist",
        rows: j.preview || [],
        validCount: j.validCount || 0,
        invalidCount: j.invalidCount || 0,
      });
      flash(
        `Read ${j.mode === "scoresheet" ? "a score sheet" : "a student list"} — ${(j.preview || []).length || j.validCount || 0} row(s) ready. Press “Import file” to save.`,
        true
      );
    } catch (e: any) {
      flash(e.message, false);
    } finally {
      setBusy(false);
    }
  };

  const importFile = async () => {
    if (!filePreview) return;
    setBusy(true);
    try {
      const form = new FormData();
      form.append("file", filePreview.file);
      form.append("options", JSON.stringify({ intake: year, course }));
      const res = await fetch("/api/admin/import-students", {
        method: "POST",
        headers: getAuthHeaders(),
        body: form,
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error || "Import failed");
      setFilePreview(null);
      if (fileRef.current) fileRef.current.value = "";
      loadCoverage();
      loadRoster(year, course);
      flash(
        j.mode === "scoresheet"
          ? `Score sheet saved — marks attached to ${j.attached} student(s), ${j.created} new record(s) created.`
          : `Imported ${j.added} new / ${j.updated} updated student(s).`,
        true
      );
    } catch (e: any) {
      flash(e.message, false);
    } finally {
      setBusy(false);
    }
  };
const copyList = () => {
    if (!created) return;
    const lines = created.map((s) => `${s.serial}\t${s.name}\t${s.phone}`).join("\n");
    navigator.clipboard.writeText(lines);
    flash("Phone list copied — give each student their number so they can sign in.", true);
  };

  return (
    <div style={{ padding: 24 }} id="past-students">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12, marginBottom: 6 }}>
        <h2 style={{ fontSize: "1.3rem", fontWeight: 800, color: "#0B192C", margin: 0 }}>🎓 Past Students</h2>
        {coverage && (
          <div style={{ display: "flex", gap: 10, fontSize: "0.78rem", flexWrap: "wrap" }}>
            <span style={pill("#f1f5f9", "#334155")}>{coverage.total} record{coverage.total === 1 ? "" : "s"}</span>
            <span style={pill(coverage.missing ? "#fef3c7" : "#dcfce7", coverage.missing ? "#92400e" : "#166534")}>
              {coverage.missing ? `${coverage.missing} without a serial` : "all serials assigned"}
            </span>
            <span style={pill("#dbeafe", "#1e40af")}>next: {coverage.nextSerial}</span>
          </div>
        )}
      </div>

      <p style={{ fontSize: "0.85rem", color: "#64748b", marginTop: 0, marginBottom: 18, maxWidth: 780 }}>
        Import a past cohort by year and class. Each person gets one serial number — kept for life, even when they
        come back for another class — and the phone number you type becomes their portal login (add or fix it any
        time below). Marks from a score sheet build the transcript automatically; press ✎ Marks on a row to add or
        adjust a score. Transcripts stay hidden until you release them on the Transcripts tab.
      </p>

      {msg && (
        <div style={{ padding: "10px 16px", borderRadius: 10, marginBottom: 14, fontSize: "0.85rem", fontWeight: 600, background: msg.ok ? "#dcfce7" : "#fee2e2", color: msg.ok ? "#166534" : "#991b1b" }}>
          {msg.text}
        </div>
      )}

      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 14, alignItems: "center" }}>
        <select value={year} onChange={(e) => setYear(e.target.value)} style={inputStyle}>
          {years.map((y) => (
            <option key={y} value={y}>{y} set</option>
          ))}
        </select>
        <button onClick={addYear} disabled={busy} title="Open a brand-new year" style={btn("#1e40af")}>➕ New year</button>
        <select value={course} onChange={(e) => setCourse(e.target.value)} style={inputStyle}>
          {COURSES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <button onClick={backfill} disabled={busy} style={btn("#0B192C")}>Assign missing serials</button>
      </div>

      {roster && (
        <RosterTable
          roster={roster}
          loading={rosterLoading}
          drafts={drafts}
          savingId={savingId}
          expandedId={expandedId}
          marksEdit={marksEdit}
          marksSaving={marksSaving}
          years={years}
          onDraft={setDraft}
          onSaveRow={saveRow}
          onMove={moveStudent}
          onToggleMarks={openMarks}
          onMark={updMark}
          onSubjectName={updSubjectName}
          onAddSubject={addSubject}
          onRemoveSubject={removeSubject}
          onSaveMarks={saveMarks}
          onCloseMarks={closeMarks}
        />
      )}

      <label style={labelStyle}>Paste the list — one student per line: SURNAME FirstName, 08012345678</label>
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={8}
        placeholder={"Adeyemi Toluwani, 08031234567\nBello Ifeoluwa, 08098765432"}
        style={{ ...inputStyle, width: "100%", fontFamily: "monospace", fontSize: "0.82rem", resize: "vertical" }}
      />

      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 10, alignItems: "center" }}>
        <button onClick={preview} disabled={busy || !text.trim()} style={btn("#1d4ed8")}>Preview</button>
        <button onClick={save} disabled={busy || !summary || summary.createCount + summary.extendCount === 0} style={btn("#15803d")}>
          Import {summary ? `${summary.createCount + summary.extendCount} student(s)` : "list"}
        </button>
        {summary && <button onClick={() => setSummary(null)} style={btn("#64748b")}>Cancel</button>}
      </div>

      <div style={{ marginTop: 18, paddingTop: 14, borderTop: "1px solid #e5e7eb" }}>
        <label style={labelStyle}>Or upload a spreadsheet (.xlsx / .csv) — a student list or a Lighthouse score sheet</label>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
          <input
            ref={fileRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) upload(f);
            }}
            style={{ fontSize: "0.82rem" }}
          />
          {filePreview && (
            <button onClick={importFile} disabled={busy} style={btn("#15803d")}>
              Import file ({filePreview.rows.length || filePreview.validCount} rows)
            </button>
          )}
        </div>
        <p style={{ fontSize: "0.75rem", color: "#94a3b8", marginTop: 6 }}>
          Score sheets are recognised automatically: their “N.” row numbers become the serial numbers and the marks
          are attached to the matching student. Phones are added per student afterwards.
        </p>
      </div>

      {filePreview && (
        <PreviewTable
          title={`File preview — ${filePreview.mode === "scoresheet" ? "score sheet" : "student list"}`}
          head={["No.", "Name", "Serial", "Average / Phone", "Action"]}
          rows={filePreview.rows.slice(0, 30).map((r: any) => [
            String(r.sheetSerial || ""),
            r.name,
            r.serial || "auto",
            r.sheetSerial !== undefined ? String(r.average ?? "—") : String(r.phone || ""),
            String(r.action || ""),
          ])}
        />
      )}

      {summary && (
        <PreviewTable
          title={`Preview — ${summary.createCount} new · ${summary.extendCount} added to an existing student · ${summary.skipCount} already on file · ${summary.invalidCount} need fixing`}
          head={["Name", "First name", "Phone", "Serial", "Action"]}
          rows={summary.rows.map((r) => [r.name, r.firstName || "", r.phone, r.serial || "auto", r.action])}
        />
      )}

      {summary && summary.invalid.length > 0 && (
        <PreviewTable
          title="Lines that need fixing"
          head={["Line", "Problem"]}
          rows={summary.invalid.map((r) => [r.raw, r.error || "Invalid"])}
          tone="#fff7f7"
        />
      )}

      {created && created.length > 0 && (
        <div style={{ marginTop: 18 }}>
          <div style={{ display: "flex", gap: 10, alignItems: "center", marginBottom: 8, flexWrap: "wrap" }}>
            <strong style={{ fontSize: "0.9rem", color: "#0B192C" }}>{created.length} student(s) added</strong>
            <button onClick={copyList} style={btn("#1d4ed8")}>Copy phone list</button>
          </div>
          <PreviewTable
            title=""
            head={["Serial", "Name", "Phone (portal login)"]}
            rows={created.map((s) => [s.serial, s.name, s.phone])}
          />
        </div>
      )}
    </div>
  );
}

function PreviewTable({ title, head, rows, tone = "#fff" }: { title: string; head: string[]; rows: string[][]; tone?: string }) {
  if (rows.length === 0) return null;
  return (
    <div style={{ marginTop: 16 }}>
      {title && <div style={{ fontSize: "0.82rem", fontWeight: 700, color: "#0B192C", marginBottom: 8 }}>{title}</div>}
      <div style={{ background: tone, border: "1px solid #e5e7eb", borderRadius: 12, overflow: "hidden" }}>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.8rem" }}>
            <thead>
              <tr style={{ background: "#f9fafb" }}>
                {head.map((h) => (
                  <th key={h} style={thStyle}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i} style={{ borderTop: "1px solid #f3f4f6" }}>
                  {r.map((c, j) => (
                    <td key={j} style={{ padding: "8px 12px", color: "#334155" }}>{c}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

const pill = (bg: string, color: string): CSSProperties => ({
  background: bg,
  color,
  padding: "3px 10px",
  borderRadius: 999,
  fontWeight: 700,
});

const btn = (bg: string): CSSProperties => ({
  padding: "10px 16px",
  background: bg,
  color: "#fff",
  borderRadius: 8,
  fontWeight: 700,
  fontSize: "0.82rem",
  border: "none",
  cursor: "pointer",
});

const inputStyle: CSSProperties = {
  padding: "10px 12px",
  border: "1.5px solid #e5e7eb",
  borderRadius: 8,
  fontSize: "0.85rem",
  background: "#fff",
};

const labelStyle: CSSProperties = {
  display: "block",
  fontSize: "0.8rem",
  fontWeight: 700,
  color: "#374151",
  marginBottom: 6,
};

const thStyle: CSSProperties = {
  padding: "9px 12px",
  textAlign: "left",
  fontSize: "0.68rem",
  fontWeight: 700,
  color: "#6b7280",
  textTransform: "uppercase",
};

// ── roster table ─────────────────────────────────────────────────────────────

interface RosterTableProps {
  roster: RosterData;
  loading: boolean;
  drafts: Record<string, RowDraft>;
  savingId: string | null;
  expandedId: string | null;
  marksEdit: MarksSubjectDraft[] | null;
  marksSaving: boolean;
  years: string[];
  onDraft: (id: string, field: keyof RowDraft, value: string) => void;
  onSaveRow: (s: RosterStudent) => void;
  onMove: (s: RosterStudent, newYear: string) => void;
  onToggleMarks: (s: RosterStudent) => void;
  onMark: (si: number, ri: number, value: string) => void;
  onSubjectName: (si: number, name: string) => void;
  onAddSubject: () => void;
  onRemoveSubject: (si: number) => void;
  onSaveMarks: (s: RosterStudent) => void;
  onCloseMarks: () => void;
}

function RosterTable(p: RosterTableProps) {
  const { roster, loading, drafts } = p;
  const students = roster.students;
  if (loading) {
    return <p style={{ fontSize: "0.85rem", color: "#64748b", padding: "18px 0" }}>Loading roster…</p>;
  }
  if (students.length === 0) {
    return (
      <div style={{ marginTop: 16, padding: 18, background: "#f8fafc", border: "1px solid #e5e7eb", borderRadius: 12, fontSize: "0.85rem", color: "#64748b" }}>
        No {roster.course} records for the {roster.intake} set yet — import the list or score sheet below.
      </div>
    );
  }
  return (
    <div style={{ marginTop: 4 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, margin: "4px 0 8px", flexWrap: "wrap" }}>
        <strong style={{ fontSize: "0.9rem", color: "#0B192C" }}>
          {roster.intake} · {roster.course} — {students.length} student{students.length === 1 ? "" : "s"}
        </strong>
        <span style={pill("#f1f5f9", "#334155")}>{students.filter((x) => x.transcriptReleased).length} transcript{students.filter((x) => x.transcriptReleased).length === 1 ? "" : "s"} released</span>
      </div>
      <div style={{ background: "#fff", border: "1px solid #e5e7eb", borderRadius: 12, overflow: "hidden" }}>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.8rem" }}>
            <thead>
              <tr style={{ background: "#f9fafb" }}>
                {["Serial", "Name", "Phone (login)", "Average", "Position", "Typing", ""].map((h) => (
                  <th key={h} style={thStyle}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {students.map((s) => {
                const dirty = drafts[s.id] !== undefined;
                const expanded = p.expandedId === s.id;
                return (
                  <Fragment key={s.id}>
                    <tr style={{ borderTop: "1px solid #f3f4f6", background: expanded ? "#f8fafc" : undefined }}>
                      <td style={{ padding: "8px 12px", color: "#334155", fontWeight: 700, whiteSpace: "nowrap" }}>{s.serial}</td>
                      <td style={{ padding: "8px 12px", color: "#0B192C", fontWeight: 600 }}>{s.name}</td>
                      <td style={{ padding: "4px 8px" }}>
                        <input
                          value={(drafts[s.id] || { phone: s.phone }).phone}
                          onChange={(e) => p.onDraft(s.id, "phone", e.target.value)}
                          placeholder="add phone…"
                          style={{ ...inputStyle, padding: "5px 8px", width: 130, fontSize: "0.78rem", borderColor: dirty ? "#f59e0b" : "#e5e7eb" }}
                        />
                      </td>
                      <td style={{ padding: "4px 8px" }}>
                        <input
                          value={(drafts[s.id] || { resultsTotal: s.resultsTotal === null || s.resultsTotal === undefined ? "" : String(s.resultsTotal) }).resultsTotal}
                          onChange={(e) => p.onDraft(s.id, "resultsTotal", e.target.value)}
                          style={{ ...inputStyle, padding: "5px 8px", width: 70, fontSize: "0.78rem", borderColor: dirty ? "#f59e0b" : "#e5e7eb" }}
                        />
                      </td>
                      <td style={{ padding: "4px 8px" }}>
                        <input
                          value={(drafts[s.id] || { position: s.position === null || s.position === undefined ? "" : String(s.position) }).position}
                          onChange={(e) => p.onDraft(s.id, "position", e.target.value)}
                          style={{ ...inputStyle, padding: "5px 8px", width: 54, fontSize: "0.78rem", borderColor: dirty ? "#f59e0b" : "#e5e7eb" }}
                        />
                      </td>
                      <td style={{ padding: "4px 8px", whiteSpace: "nowrap" }}>
                        <input
                          value={(drafts[s.id] || { typingSpeed: s.typingSpeed || "" }).typingSpeed}
                          onChange={(e) => p.onDraft(s.id, "typingSpeed", e.target.value)}
                          placeholder="wpm"
                          style={{ ...inputStyle, padding: "5px 8px", width: 70, fontSize: "0.78rem", borderColor: dirty ? "#f59e0b" : "#e5e7eb" }}
                        />
                        <input
                          value={(drafts[s.id] || { typingAccuracy: s.typingAccuracy || "" }).typingAccuracy}
                          onChange={(e) => p.onDraft(s.id, "typingAccuracy", e.target.value)}
                          placeholder="acc"
                          style={{ ...inputStyle, padding: "5px 8px", width: 58, fontSize: "0.78rem", marginLeft: 4, borderColor: dirty ? "#f59e0b" : "#e5e7eb" }}
                        />
                      </td>

                      <td style={{ padding: "4px 8px", whiteSpace: "nowrap", textAlign: "right" }}>
                        <select
                          value={s.intake}
                          onChange={(e) => p.onMove(s, e.target.value)}
                          title="Move to another year"
                          style={{ ...inputStyle, padding: "4px 6px", fontSize: "0.72rem" }}
                        >
                          {p.years.map((y) => (
                            <option key={y} value={y}>{y}</option>
                          ))}
                        </select>
                        {dirty && (
                          <button onClick={() => p.onSaveRow(s)} disabled={p.savingId === s.id} style={{ ...btn("#15803d"), padding: "5px 10px", marginLeft: 6 }}>
                            {p.savingId === s.id ? "…" : "Save"}
                          </button>
                        )}
                        <button onClick={() => p.onToggleMarks(s)} style={{ ...btn(expanded ? "#334155" : "#1d4ed8"), padding: "5px 10px", marginLeft: 6 }}>
                          ✎ Marks
                        </button>
                      </td>
                    </tr>
                    {expanded && p.marksEdit && (
                      <tr style={{ borderTop: "1px solid #f3f4f6", background: "#f8fafc" }}>
                        <td colSpan={7} style={{ padding: "12px 16px" }}>
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                            <strong style={{ fontSize: "0.82rem", color: "#0B192C" }}>Marks — {s.name}</strong>
                            <button onClick={p.onCloseMarks} style={{ ...btn("#64748b"), padding: "4px 10px" }}>Close</button>
                          </div>
                          {p.marksEdit.map((sub, si) => (
                            <div key={si} style={{ marginBottom: 10, display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                              {sub.configured ? (
                                <span style={{ ...pill("#e0e7ff", "#3730a3"), minWidth: 150, textAlign: "center" }}>{sub.name}</span>
                              ) : (
                                <input
                                  value={sub.name}
                                  onChange={(e) => p.onSubjectName(si, e.target.value)}
                                  placeholder="Subject name"
                                  style={{ ...inputStyle, padding: "5px 8px", width: 150, fontSize: "0.78rem", fontWeight: 700 }}
                                />
                              )}
                              {sub.rows.map((r, ri) => (
                                <span key={r.key} style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                                  <span style={{ fontSize: "0.7rem", color: "#64748b" }}>{r.label}</span>
                                  <input
                                    value={r.value}
                                    onChange={(e) => p.onMark(si, ri, e.target.value)}
                                    style={{ ...inputStyle, padding: "5px 8px", width: 56, fontSize: "0.78rem" }}
                                  />
                                  <span style={{ fontSize: "0.7rem", color: "#94a3b8" }}>/{r.max}</span>
                                </span>
                              ))}
                              {!sub.configured && (
                                <button onClick={() => p.onRemoveSubject(si)} title="Remove this subject" style={{ ...btn("#b91c1c"), padding: "4px 8px" }}>✕</button>
                              )}
                            </div>
                          ))}
                          <div style={{ display: "flex", gap: 10, marginTop: 8 }}>
                            <button onClick={p.onAddSubject} style={{ ...btn("#1e40af"), padding: "6px 12px" }}>＋ Subject</button>
                            <button onClick={() => p.onSaveMarks(s)} disabled={p.marksSaving} style={{ ...btn("#15803d"), padding: "6px 12px" }}>
                              {p.marksSaving ? "Saving…" : "Save marks"}
                            </button>
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
      <p style={{ fontSize: "0.75rem", color: "#94a3b8", marginTop: 6 }}>
        Edit any cell and press Save. The phone number is the student&apos;s portal login; the Average drives the
        transcript&apos;s cumulative result and grade; Position shows on the transcript when released.
      </p>
    </div>
  );
}
