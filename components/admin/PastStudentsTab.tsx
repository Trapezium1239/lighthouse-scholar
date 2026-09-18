"use client";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { getAuthHeaders } from "@/lib/api";

const YEARS = ["2023", "2024", "2025", "2026"];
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

/**
 * Past Students — bulk entry for the 2023, 2024 and 2025 cohorts (plus the
 * current set). Every record gets a serial number automatically, and the phone
 * number entered here is the student's portal login.
 */
export function PastStudentsTab() {
  const [year, setYear] = useState("2025");
  const [course, setCourse] = useState("Basic Class");
  const [text, setText] = useState("");
  const [summary, setSummary] = useState<Summary | null>(null);
  const [created, setCreated] = useState<{ name: string; phone: string; serial: string }[] | null>(null);
  const [filePreview, setFilePreview] = useState<FilePreview | null>(null);
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const [coverage, setCoverage] = useState<{ total: number; missing: number; nextSerial: string } | null>(null);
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

  const save = async () => {
    if (!summary) return;
    setBusy(true);
    try {
      const j = await post({ action: "paste", intake: year, course, text });
      setCreated(j.students || []);
      setSummary(null);
      setText("");
      loadCoverage();
      flash(`Imported ${j.created} new record(s) — ${j.extended} added to an existing student.`, true);
    } catch (e: any) {
      flash(e.message, false);
    } finally {
      setBusy(false);
    }
  };

  /** Assign serial numbers to every existing record that has none yet. */
  const backfill = async () => {
    setBusy(true);
    try {
      const j = await post({ action: "serials" });
      loadCoverage();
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
        Add the students we already have on paper for 2023, 2024 and 2025. Each person gets one serial number —
        kept for life, even when they come back for another class — and the phone number you enter here becomes
        their portal login, so they can sign in and see their record the moment it is saved. Transcripts stay
        hidden until you release them on the Transcripts tab.
      </p>

      {msg && (
        <div style={{ padding: "10px 16px", borderRadius: 10, marginBottom: 14, fontSize: "0.85rem", fontWeight: 600, background: msg.ok ? "#dcfce7" : "#fee2e2", color: msg.ok ? "#166534" : "#991b1b" }}>
          {msg.text}
        </div>
      )}

      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 14 }}>
        <select value={year} onChange={(e) => setYear(e.target.value)} style={inputStyle}>
          {YEARS.map((y) => (
            <option key={y} value={y}>{y} set</option>
          ))}
        </select>
        <select value={course} onChange={(e) => setCourse(e.target.value)} style={inputStyle}>
          {COURSES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <button onClick={backfill} disabled={busy} style={btn("#0B192C")}>Assign missing serials</button>
      </div>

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