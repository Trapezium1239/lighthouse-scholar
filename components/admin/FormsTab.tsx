"use client";
import { useState, useEffect, useCallback, type CSSProperties } from "react";
import { getAuthHeaders } from "@/lib/api";

interface AnswerItem {
  header: string;
  correct: string;
  marks: number;
  type: "exact" | "open";
}

interface FormConfig {
  id: string;
  name: string;
  spreadsheetId: string;
  tabName?: string;
  subject: string;
  answerKey: AnswerItem[];
  mirror: "both" | "simple-only";
  updatedAt: string;
}

interface SyncSummary {
  formId: string;
  formName: string;
  subject: string;
  sheetTitle: string;
  tabTitle: string;
  rowsRead: number;
  rowsScored: number;
  matched: number;
  unmatched: number;
  written: number;
  skipped: number;
  dryRun: boolean;
  details: {
    row: number;
    name: string;
    email: string;
    phone: string;
    matched: boolean;
    matchedKey: string;
    matchedName: string;
    mark: number;
    max: number;
    notes: string[];
  }[];
  errors: string[];
  syncedAt: string;
}

const card: CSSProperties = {
  background: "#fff",
  borderRadius: 14,
  padding: 18,
  boxShadow: "0 1px 4px rgba(0,0,0,0.06)",
  border: "1px solid #e2e8f0",
  marginBottom: 16,
};

const input: CSSProperties = {
  width: "100%",
  padding: "9px 12px",
  borderRadius: 8,
  border: "1.5px solid #cbd5e1",
  fontSize: ".88rem",
};

const btnPrimary: CSSProperties = {
  padding: "9px 18px",
  borderRadius: 9,
  border: "none",
  background: "linear-gradient(135deg, #0B192C, #1e3a5f)",
  color: "#fff",
  fontWeight: 700,
  fontSize: ".85rem",
  cursor: "pointer",
};

const btnGhost: CSSProperties = {
  padding: "9px 18px",
  borderRadius: 9,
  border: "1.5px solid #cbd5e1",
  background: "#fff",
  color: "#0B192C",
  fontWeight: 700,
  fontSize: ".85rem",
  cursor: "pointer",
};

function emptyAnswer(): AnswerItem {
  return { header: "", correct: "", marks: 1, type: "exact" };
}

export function FormsTab() {
  const [configs, setConfigs] = useState<FormConfig[]>([]);
  const [syncState, setSyncState] = useState<Record<string, any>>({});
  const [configured, setConfigured] = useState(true);
  const [saEmail, setSaEmail] = useState("");
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<FormConfig | null>(null);
  const [showNew, setShowNew] = useState(false);
  const [testResult, setTestResult] = useState<any>(null);
  const [testing, setTesting] = useState(false);
  const [syncing, setSyncing] = useState<string | null>(null);
  const [lastSummary, setLastSummary] = useState<SyncSummary | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/google-forms", { headers: getAuthHeaders(), cache: "no-store" });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error || "Failed to load");
      setConfigs(j.configs || []);
      setSyncState(j.syncState || {});
      setConfigured(!!j.configured);
      setSaEmail(j.serviceAccount || "");
    } catch (e: any) {
      setMsg(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const openNew = () => {
    setEditing({ id: "", name: "", spreadsheetId: "", tabName: "", subject: "", answerKey: [emptyAnswer()], mirror: "both", updatedAt: "" });
    setShowNew(true);
    setTestResult(null);
  };

  const openEdit = (c: FormConfig) => {
    setEditing({ ...c, answerKey: c.answerKey.length ? [...c.answerKey] : [emptyAnswer()] });
    setShowNew(true);
    setTestResult(null);
  };

  const saveConfig = async () => {
    if (!editing) return;
    try {
      const res = await fetch("/api/admin/google-forms", {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify(editing),
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error || "Save failed");
      setShowNew(false);
      setEditing(null);
      setMsg(`Saved "${j.config.name}"`);
      setTimeout(() => setMsg(null), 2500);
      load();
    } catch (e: any) {
      alert(e.message);
    }
  };

  const deleteConfig = async (id: string, name: string) => {
    if (!confirm(`Remove the link "${name}"? Already-written scores stay in Scores / Transcripts.`)) return;
    try {
      const res = await fetch(`/api/admin/google-forms?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
        headers: getAuthHeaders(),
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error || "Delete failed");
      load();
    } catch (e: any) {
      alert(e.message);
    }
  };

  const testConnection = async () => {
    if (!editing?.spreadsheetId?.trim()) {
      alert("Enter a spreadsheet ID first");
      return;
    }
    setTesting(true);
    setTestResult(null);
    try {
      const res = await fetch("/api/admin/google-forms/test", {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({ spreadsheetId: editing.spreadsheetId.trim(), tabName: editing.tabName }),
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error || "Connection failed");
      setTestResult(j.info);
      // If the tab field is empty, lock it to the detected tab.
      if (j.info?.activeTab && !editing.tabName) {
        setEditing({ ...editing, tabName: j.info.activeTab });
      }
    } catch (e: any) {
      setTestResult({ error: e.message });
    } finally {
      setTesting(false);
    }
  };

  const runSync = async (id: string, dryRun: boolean) => {
    setSyncing(id + (dryRun ? "-dry" : ""));
    try {
      const res = await fetch("/api/admin/google-forms/sync", {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({ id, dryRun }),
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error || "Sync failed");
      setLastSummary(j.summary);
      if (!dryRun) load();
    } catch (e: any) {
      alert(e.message);
    } finally {
      setSyncing(null);
    }
  };

  const addAllHeadersToKey = () => {
    if (!editing || !testResult?.headers) return;
    const existing = new Set(editing.answerKey.map((a) => a.header.trim().toLowerCase()));
    const additions: AnswerItem[] = (testResult.headers as string[])
      .filter((h) => h && !existing.has(h.trim().toLowerCase()))
      .map((h) => ({ header: h, correct: "", marks: 1, type: "exact" as const }));
    if (!additions.length) return;
    const base = editing.answerKey.filter((a) => a.header.trim() !== "");
    setEditing({ ...editing, answerKey: [...base, ...additions] });
  };

  if (loading) return <p style={{ color: "#6b7280" }}>Loading form links…</p>;

  return (
    <div>
      {!configured && (
        <div style={{ ...card, borderLeft: "4px solid #dc2626", background: "#fef2f2" }}>
          <strong style={{ color: "#991b1b" }}>Google not connected.</strong>
          <p style={{ fontSize: ".85rem", color: "#7f1d1d", margin: "6px 0 0" }}>
            Set <code>GOOGLE_SERVICE_ACCOUNT_JSON</code> (or <code>GOOGLE_SA_CLIENT_EMAIL</code> +{" "}
            <code>GOOGLE_SA_PRIVATE_KEY</code>) in the environment, then share each response spreadsheet
            with that service-account email as <strong>Viewer</strong>.
          </p>
        </div>
      )}
      {configured && saEmail && (
        <div style={{ ...card, borderLeft: "4px solid #16a34a", background: "#f0fdf4" }}>
          <p style={{ fontSize: ".85rem", color: "#166534", margin: 0 }}>
            Connected as <code>{saEmail}</code> — share each response spreadsheet with this email (Viewer is enough).
          </p>
        </div>
      )}
      {msg && (
        <div style={{ ...card, borderLeft: "4px solid #2563eb", background: "#eff6ff" }}>
          <p style={{ fontSize: ".85rem", color: "#1e40af", margin: 0 }}>{msg}</p>
        </div>
      )}

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12, flexWrap: "wrap", gap: 8 }}>
        <h2 style={{ fontSize: "1.05rem", fontWeight: 800, color: "#0B192C", margin: 0 }}>
          Google Forms ({configs.length})
        </h2>
        <button onClick={openNew} style={btnPrimary}>+ Link a form</button>
      </div>

      {configs.length === 0 && (
        <div style={card}>
          <p style={{ fontSize: ".88rem", color: "#64748b", margin: 0 }}>
            No forms linked yet. Click <strong>+ Link a form</strong>: paste the response spreadsheet ID,
            test the connection, then type the correct answer for each question. Students are matched by
            their response <strong>email first, then phone</strong>, and the mark lands in Scores,
            Transcripts and the student portal under the subject you name.
          </p>
        </div>
      )}

      {configs.map((c) => {
        const st = syncState[c.id];
        const autoMax = c.answerKey.filter((a) => a.type !== "open").reduce((s, a) => s + (Number(a.marks) || 0), 0);
        const openCount = c.answerKey.filter((a) => a.type === "open").length;
        return (
          <div key={c.id} style={card}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 10 }}>
              <div>
                <div style={{ fontWeight: 800, color: "#0B192C", fontSize: ".95rem" }}>{c.name}</div>
                <div style={{ fontSize: ".8rem", color: "#64748b", marginTop: 4 }}>
                  Subject: <strong>{c.subject}</strong> · {c.answerKey.length} question{c.answerKey.length === 1 ? "" : "s"}
                  {autoMax > 0 && <> · auto max {autoMax}</>}
                  {openCount > 0 && <> · {openCount} open-ended (skipped)</>}
                </div>
                <div style={{ fontSize: ".78rem", color: "#94a3b8", marginTop: 4 }}>
                  Sheet <code>{c.spreadsheetId.slice(0, 18)}…</code>
                  {c.tabName && <> · tab <code>{c.tabName}</code></>}
                  {st?.syncedAt && <> · last sync {new Date(st.syncedAt).toLocaleString()} — {st.matched} matched, {st.unmatched} unmatched</>}
                </div>
              </div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <button onClick={() => runSync(c.id, true)} disabled={syncing !== null} style={btnGhost}>
                  {syncing === c.id + "-dry" ? "Previewing…" : "Preview"}
                </button>
                <button onClick={() => runSync(c.id, false)} disabled={syncing !== null} style={btnPrimary}>
                  {syncing === c.id ? "Syncing…" : "Sync now"}
                </button>
                <button onClick={() => openEdit(c)} style={btnGhost}>Edit</button>
                <button
                  onClick={() => deleteConfig(c.id, c.name)}
                  style={{ ...btnGhost, borderColor: "#fecaca", color: "#dc2626" }}
                >
                  Remove
                </button>
              </div>
            </div>
          </div>
        );
      })}

      {showNew && editing && (
        <div style={{ ...card, border: "2px solid #0B192C" }}>
          <h3 style={{ margin: "0 0 12px", fontSize: ".95rem", fontWeight: 800, color: "#0B192C" }}>
            {editing.id ? "Edit form link" : "Link a Google Form"}
          </h3>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <div style={{ gridColumn: "1 / -1" }}>
              <label style={{ fontSize: ".78rem", fontWeight: 700, color: "#475569" }}>Name</label>
              <input
                style={input}
                placeholder="Week 3 Quiz — Basic Class"
                value={editing.name}
                onChange={(e) => setEditing({ ...editing, name: e.target.value })}
              />
            </div>
            <div style={{ gridColumn: "1 / -1" }}>
              <label style={{ fontSize: ".78rem", fontWeight: 700, color: "#475569" }}>
                Spreadsheet ID <span style={{ fontWeight: 400 }}>(from the response sheet URL: …/d/&lt;ID&gt;/…)</span>
              </label>
              <input
                style={{ ...input, fontFamily: "monospace", fontSize: ".8rem" }}
                placeholder="1BxiMVs0XRA5nFMd…"
                value={editing.spreadsheetId}
                onChange={(e) => setEditing({ ...editing, spreadsheetId: e.target.value.trim() })}
              />
            </div>
            <div>
              <label style={{ fontSize: ".78rem", fontWeight: 700, color: "#475569" }}>Tab name (blank = first tab)</label>
              <input
                style={input}
                placeholder="Form Responses 1"
                value={editing.tabName || ""}
                onChange={(e) => setEditing({ ...editing, tabName: e.target.value })}
              />
            </div>
            <div>
              <label style={{ fontSize: ".78rem", fontWeight: 700, color: "#475569" }}>
                Subject <span style={{ fontWeight: 400 }}>(add same name in Settings scoring pattern)</span>
              </label>
              <input
                style={input}
                placeholder="Weekly Quiz"
                value={editing.subject}
                onChange={(e) => setEditing({ ...editing, subject: e.target.value })}
              />
            </div>
          </div>

          <div style={{ display: "flex", gap: 8, marginTop: 12, flexWrap: "wrap" }}>
            <button onClick={testConnection} disabled={testing} style={btnGhost}>
              {testing ? "Testing…" : "Test connection"}
            </button>
            {testResult?.headers && (
              <button onClick={addAllHeadersToKey} style={btnGhost}>
                + Add all {testResult.headers.length} sheet columns as questions
              </button>
            )}
          </div>

          {testResult && (
            <div style={{
              marginTop: 10, padding: 12, borderRadius: 10, fontSize: ".82rem",
              background: testResult.error ? "#fef2f2" : "#f0fdf4",
              border: `1px solid ${testResult.error ? "#fecaca" : "#bbf7d0"}`,
              color: testResult.error ? "#991b1b" : "#166534",
            }}>
              {testResult.error ? (
                <>⚠️ {testResult.error}</>
              ) : (
                <>
                  ✅ <strong>{testResult.title}</strong> · tab <strong>{testResult.activeTab}</strong> ·{" "}
                  {testResult.rowCount} response{testResult.rowCount === 1 ? "" : "s"} · tabs: {testResult.tabs.join(", ")}
                  <div style={{ marginTop: 6, color: "#475569" }}>
                    Columns: {(testResult.headers as string[]).join(" | ")}
                  </div>
                </>
              )}
            </div>
          )}

          <h4 style={{ margin: "16px 0 8px", fontSize: ".85rem", fontWeight: 800, color: "#0B192C" }}>
            Answer key <span style={{ fontWeight: 400, color: "#64748b" }}>(header text must match the sheet column exactly; open-ended = skipped for manual marking)</span>
          </h4>
          {editing.answerKey.map((a, i) => (
            <div key={i} style={{ display: "grid", gridTemplateColumns: "2fr 2fr 70px 130px 32px", gap: 6, marginBottom: 6 }}>
              <input
                style={{ ...input, padding: "7px 10px", fontSize: ".8rem" }}
                placeholder="Question column header"
                value={a.header}
                onChange={(e) => {
                  const k = [...editing.answerKey];
                  k[i] = { ...k[i], header: e.target.value };
                  setEditing({ ...editing, answerKey: k });
                }}
              />
              <input
                style={{ ...input, padding: "7px 10px", fontSize: ".8rem" }}
                placeholder={a.type === "open" ? "Open-ended — no answer" : "Correct answer"}
                value={a.correct}
                disabled={a.type === "open"}
                onChange={(e) => {
                  const k = [...editing.answerKey];
                  k[i] = { ...k[i], correct: e.target.value };
                  setEditing({ ...editing, answerKey: k });
                }}
              />
              <input
                type="number"
                min={0}
                style={{ ...input, padding: "7px 10px", fontSize: ".8rem" }}
                title="Marks"
                value={a.marks}
                disabled={a.type === "open"}
                onChange={(e) => {
                  const k = [...editing.answerKey];
                  k[i] = { ...k[i], marks: Math.max(0, Number(e.target.value) || 0) };
                  setEditing({ ...editing, answerKey: k });
                }}
              />
              <select
                style={{ ...input, padding: "7px 10px", fontSize: ".8rem" }}
                value={a.type}
                onChange={(e) => {
                  const k = [...editing.answerKey];
                  k[i] = { ...k[i], type: e.target.value as "exact" | "open" };
                  setEditing({ ...editing, answerKey: k });
                }}
              >
                <option value="exact">Exact match</option>
                <option value="open">Open-ended</option>
              </select>
              <button
                onClick={() => {
                  const k = editing.answerKey.filter((_, j) => j !== i);
                  setEditing({ ...editing, answerKey: k.length ? k : [emptyAnswer()] });
                }}
                style={{ border: "1.5px solid #fecaca", background: "#fff", color: "#dc2626", borderRadius: 8, cursor: "pointer", fontWeight: 800 }}
                title="Remove question"
              >
                ×
              </button>
            </div>
          ))}
          <button
            onClick={() => setEditing({ ...editing, answerKey: [...editing.answerKey, emptyAnswer()] })}
            style={{ ...btnGhost, marginTop: 4 }}
          >
            + Add question
          </button>

          <div style={{ display: "flex", gap: 8, marginTop: 14, flexWrap: "wrap", alignItems: "center" }}>
            <button onClick={saveConfig} style={btnPrimary}>Save</button>
            <button onClick={() => { setShowNew(false); setEditing(null); setTestResult(null); }} style={btnGhost}>
              Cancel
            </button>
            <label style={{ fontSize: ".8rem", color: "#475569", marginLeft: 8 }}>
              <input
                type="checkbox"
                checked={editing.mirror === "both"}
                onChange={(e) => setEditing({ ...editing, mirror: e.target.checked ? "both" : "simple-only" })}
                style={{ marginRight: 6 }}
              />
              Also write into portal scores (recommended)
            </label>
          </div>
        </div>
      )}

      {lastSummary && (
        <div style={{ ...card, border: "2px solid #16a34a" }}>
          <h3 style={{ margin: "0 0 8px", fontSize: ".92rem", fontWeight: 800, color: "#0B192C" }}>
            {lastSummary.dryRun ? "Preview" : "Sync result"} — {lastSummary.formName}
            <span style={{ fontWeight: 400, color: "#64748b", fontSize: ".8rem" }}>
              {" "}· {new Date(lastSummary.syncedAt).toLocaleString()}
            </span>
          </h3>
          <p style={{ fontSize: ".85rem", color: "#334155", margin: "0 0 10px" }}>
            {lastSummary.sheetTitle} · {lastSummary.tabTitle} · {lastSummary.rowsRead} rows ·{" "}
            <strong style={{ color: "#16a34a" }}>{lastSummary.matched} matched</strong> ·{" "}
            <strong style={{ color: "#dc2626" }}>{lastSummary.unmatched} unmatched</strong>
            {lastSummary.dryRun ? <> · nothing written (preview)</> : <> · {lastSummary.written} marks written → {lastSummary.subject}</>}
          </p>
          {lastSummary.errors.length > 0 && (
            <p style={{ fontSize: ".82rem", color: "#991b1b" }}>{lastSummary.errors.join(" ")}</p>
          )}
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: ".8rem" }}>
              <thead>
                <tr style={{ background: "#f8fafc", textAlign: "left" }}>
                  <th style={{ padding: "6px 8px" }}>Row</th>
                  <th style={{ padding: "6px 8px" }}>Respondent</th>
                  <th style={{ padding: "6px 8px" }}>Match</th>
                  <th style={{ padding: "6px 8px" }}>Mark</th>
                  <th style={{ padding: "6px 8px" }}>Notes</th>
                </tr>
              </thead>
              <tbody>
                {lastSummary.details.map((d, i) => (
                  <tr key={i} style={{ borderTop: "1px solid #e2e8f0" }}>
                    <td style={{ padding: "6px 8px" }}>{d.row}</td>
                    <td style={{ padding: "6px 8px" }}>{d.name || d.email || d.phone || "—"}</td>
                    <td style={{ padding: "6px 8px" }}>
                      {d.matched ? <>✅ {d.matchedName}</> : "❌ unmatched"}
                    </td>
                    <td style={{ padding: "6px 8px", fontWeight: 700 }}>{d.mark}/{d.max}</td>
                    <td style={{ padding: "6px 8px", color: "#64748b" }}>{d.notes.join(" ")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <button onClick={() => setLastSummary(null)} style={{ ...btnGhost, marginTop: 10 }}>Dismiss</button>
        </div>
      )}
    </div>
  );
}
