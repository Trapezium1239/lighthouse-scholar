"use client";
import { useState, useEffect, useCallback } from "react";
import { getAuthHeaders } from "@/lib/api";
import { unifiedRoster, useUnifiedYear } from "@/lib/students";
import { YearFilterSelect } from "@/components/admin/YearFilterSelect";
import { Icon } from "@/components/ui/icon";

// ─── types ────────────────────────────────────────────────────────────────────

interface Student {
  id: string;
  regId?: string;
  firstName: string;
  surname: string;
  course: string;
  phone: string;
  totalFee: number;
  paidAmount: number;
  payments?: Payment[];
  locked?: boolean;
}

interface Payment {
  id: string;
  amount: number;
  reference: string;
  date: string;
}

// ─── helpers ──────────────────────────────────────────────────────────────────

function statusBadge(total: number, paid: number): { label: string; bg: string; text: string } {
  const bal = total - paid;
  if (bal <= 0) return { label: "Paid", bg: "#dcfce7", text: "#166534" };
  if (paid > 0) return { label: "Partial", bg: "#fef9c3", text: "#854d0e" };
  return { label: "Pending", bg: "#fee2e2", text: "#991b1b" };
}

function fmt(n: number) {
  return "₦" + Number(n || 0).toLocaleString();
}

/**
 * Record key for payment lookups: phone when unique across the roster, else
 * the id (two students may share one phone number).
 */
function recKeyOf(students: Student[], s: Student): string {
  if (!s.phone) return s.id;
  const dup = students.filter((x) => x.phone === s.phone).length > 1;
  return dup ? s.id : s.phone;
}

const CELL_STYLE: React.CSSProperties = {
  padding: "8px 10px",
  fontSize: ".82rem",
  borderBottom: "1px solid #f1f5f9",
  verticalAlign: "middle",
};

// ─── inline-edit cell ─────────────────────────────────────────────────────────

function EditCell({
  value,
  numeric,
  onSave,
}: {
  value: string | number;
  numeric?: boolean;
  onSave: (v: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(String(value));

  useEffect(() => {
    setDraft(String(value));
  }, [value]);

  if (!editing) {
    return (
      <span
        onClick={() => setEditing(true)}
        title="Click to edit"
        style={{ cursor: "text", borderBottom: "1px dashed #cbd5e1", display: "inline-block", minWidth: 40 }}
      >
        {numeric ? fmt(Number(value)) : value || <span style={{ color: "#6b7280" }}>—</span>}
      </span>
    );
  }

  return (
    <input
      autoFocus
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      onKeyDown={(e) => {
        if (e.key === "Enter") { onSave(draft); setEditing(false); }
        if (e.key === "Escape") { setDraft(String(value)); setEditing(false); }
      }}
      onBlur={() => { onSave(draft); setEditing(false); }}
      style={{ width: numeric ? 90 : 110, padding: "2px 6px", border: "1.5px solid #0B192C", borderRadius: 6, fontSize: ".82rem" }}
    />
  );
}

// ─── component ────────────────────────────────────────────────────────────────

export function RosterPaymentTab() {
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading]   = useState(true);
  const [toast, setToast]       = useState<string | null>(null);
  const [history, setHistory]   = useState<Student[][]>([]);          // undo stack (last 10)
  const [expanded, setExpanded] = useState<string | null>(null);      // expanded student id
  const [payAmt, setPayAmt]     = useState<Record<string, string>>({});
  const [payRef, setPayRef]     = useState<Record<string, string>>({});
  const [saving, setSaving]     = useState<Record<string, boolean>>({});
  const [actionLoading, setActionLoading] = useState<string | null>(null); // pull | remind
  // Unified year filter — ONE shared selection (persisted + cross-tab synced),
  // the SAME intake year drives roster, payments, attendance and scores, so every
  // tab shows the SAME students in the SAME order.
  const [yearFilter, setYearFilter] = useUnifiedYear();
  // Class is a per-tab refinement on top of the shared year choice.
  const [courseFilter, setCourseFilter] = useState<string>("all");

  // ── load ──────────────────────────────────────────────────────────────────
  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/payments", { headers: getAuthHeaders(), cache: "no-store" });
      const j   = await res.json();
      setStudents(j.students || []);
    } catch {
      showToast("Failed to load students.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  // ── helpers ───────────────────────────────────────────────────────────────
  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  }

  function pushHistory(current: Student[]) {
    setHistory((h) => [...h.slice(-9), current.map((s) => ({ ...s }))]);
  }

  function undo() {
    if (history.length === 0) return;
    const prev = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setStudents(prev);
    showToast("Undo applied.");
  }

  // ── field edit (inline cell) ──────────────────────────────────────────────
  async function saveField(id: string, field: keyof Student, raw: string) {
    const value = ["totalFee", "paidAmount"].includes(field as string)
      ? Number(raw.replace(/[^0-9.]/g, ""))
      : raw;

    pushHistory(students);
    const updated = students.map((s) => s.id === id ? { ...s, [field]: value } : s);
    setStudents(updated);

    setSaving((p) => ({ ...p, [id]: true }));
    try {
      const res = await fetch("/api/admin/students", {
        method: "PUT",
        headers: getAuthHeaders(),
        body: JSON.stringify({ id, [field]: value }),
      });
      if (!res.ok) throw new Error((await res.json()).error || "Save failed");
      showToast("Saved ✓");
    } catch (e: any) {
      showToast("Error: " + e.message);
    } finally {
      setSaving((p) => ({ ...p, [id]: false }));
    }
  }

  // ── record payment ────────────────────────────────────────────────────────
  async function recordPayment(student: Student) {
    const amount = Number(payAmt[student.id] || 0);
    if (!amount || amount <= 0) { showToast("Enter a valid amount."); return; }

    setSaving((p) => ({ ...p, [student.id]: true }));
    try {
      const res = await fetch("/api/admin/payments", {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({ phone: recKeyOf(students, student), amount, reference: payRef[student.id] || "" }),
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error || "Failed");
      pushHistory(students);
      setStudents((prev) =>
        prev.map((s) =>
          s.id === student.id
            ? { ...s, paidAmount: j.student.paidAmount, payments: j.student.payments }
            : s
        )
      );
      setPayAmt((p) => ({ ...p, [student.id]: "" }));
      setPayRef((p) => ({ ...p, [student.id]: "" }));
      setExpanded(null);
      showToast("Payment recorded ✓");
    } catch (e: any) {
      showToast("Error: " + e.message);
    } finally {
      setSaving((p) => ({ ...p, [student.id]: false }));
    }
  }

  // ── add blank student ────────────────────────────────────────────────────
  async function addStudent() {
    const blank: Student = {
      id: "new-" + Date.now(),
      firstName: "New",
      surname: "Student",
      course: "Basic Class",
      phone: "",
      totalFee: 15000,
      paidAmount: 0,
    };
    pushHistory(students);
    // Create via the students POST endpoint; server assigns the real id.
    try {
      const res = await fetch("/api/admin/students", {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({
          firstName: blank.firstName,
          surname: blank.surname,
          course: blank.course,
          phone: blank.phone,
          totalFee: blank.totalFee,
        }),
      });
      const j = await res.json();
      if (res.ok && j.student) {
        setStudents((prev) => [...prev, j.student]);
        showToast("Student added — edit the row to fill details.");
      } else {
        showToast(j.error || "Add failed.");
      }
    } catch (e: any) {
      showToast("Error: " + e.message);
    }
  }

  // ── delete ────────────────────────────────────────────────────────────────
  async function deleteStudent(id: string) {
    if (!confirm("Delete this student record? This cannot be undone.")) return;
    pushHistory(students);
    try {
      const res = await fetch(`/api/admin/students?id=${id}`, { method: "DELETE", headers: getAuthHeaders() });
      if (!res.ok) throw new Error((await res.json()).error || "Delete failed");
      setStudents((prev) => prev.filter((s) => s.id !== id));
      showToast("Deleted.");
    } catch (e: any) {
      showToast("Error: " + e.message);
    }
  }
  // ─── toolbar actions ────────────────────────────────────────────────────────

  async function pullRegistrations() {
    setActionLoading("pull");
    try {
      // Step 1: sync Google Forms → KV (if a form is configured)
      const syncRes = await fetch("/api/admin/google-forms/sync", {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({ id: "default", dryRun: false }),
      });
      const syncJson = await syncRes.json();
      const syncMsg = syncRes.ok
        ? `Forms sync: ${syncJson.summary?.matched ?? "—"} matched, ${syncJson.summary?.written ?? "—"} written.`
        : (syncJson.error || "Forms sync skipped (no form configured).");

      // Step 2: import the freshly-synced rows into the roster
      const importRes = await fetch("/api/admin/import-students", {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({ mode: "scoresheet", intake: yearFilter === "all" ? undefined : yearFilter }),
      });
      const importJson = await importRes.json();
      if (!importRes.ok) throw new Error(importJson.error || "Import failed");

      const added = importJson.added ?? 0;
      const updated = importJson.updated ?? 0;
      const skipped = importJson.skipped ?? 0;
      const total = added + updated + skipped;
      showToast(`Pulled ${total} registration(s): ${added} new, ${updated} updated, ${skipped} skipped. ${syncMsg}`);
      load();
    } catch (e: any) {
      showToast("Pull failed: " + e.message);
    } finally {
      setActionLoading(null);
    }
  }

  async function exportCsv() {
    // Export the SAME filtered list the user is looking at (honours the year filter).
    const params = new URLSearchParams();
    if (yearFilter !== "all") params.set("intake", yearFilter);
    const url = "/api/admin/export/students?" + params.toString();
    const res = await fetch(url, { headers: getAuthHeaders(), cache: "no-store" });
    if (!res.ok) {
      const j = await res.json();
      showToast("Export failed: " + (j.error || ""));
      return;
    }
    const blob = await res.blob();
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = blob.type.startsWith("text/csv") ? `students-${yearFilter !== "all" ? yearFilter : "all"}.csv` : "students.csv";
    a.click();
    URL.revokeObjectURL(a.href);
    showToast(`Exported ${visibleStudents.length} student(s).`);
  }

  async function remindDebtors() {
    // Only students in the currently selected year, matching the roster filter.
    setActionLoading("remind");
    try {
      const res = await fetch("/api/admin/reminders", {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({ intake: yearFilter !== "all" ? yearFilter : undefined }),
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error || "Reminder failed");
      showToast(`Reminder sent to ${j.sent} student(s) with outstanding balances${j.errors ? ` (${j.errors} failed)` : ""}.`);
    } catch (e: any) {
      showToast("Reminder failed: " + e.message);
    } finally {
      setActionLoading(null);
    }
  }



  // ─── render ───────────────────────────────────────────────────────────────
  // The SAME intake year drives every Records tab (roster, attendance, scores)
  // so students appear in the SAME order everywhere. `unifiedRoster` is the
  // canonical filter+sort; the class dropdown is a roster-only refinement.
  const courses = Array.from(new Set(students.map((s) => s.course).filter(Boolean))).sort();
  const visibleStudents = unifiedRoster(students, yearFilter)
    .filter((s) => (courseFilter === "all" ? true : s.course === courseFilter));

  if (loading) {
    return <div style={{ padding: 32, color: "#6b7280", textAlign: "center" }}>Loading roster…</div>;
  }

  return (
    <div style={{ padding: "20px 16px" }}>
      {/* header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 16 }}>
        <h2 style={{ fontWeight: 800, fontSize: "1.1rem", color: "#0B192C", margin: 0 }}><Icon name="clipboard" className="mr-2" />Roster &amp; Payment</h2>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button onClick={undo} disabled={history.length === 0}
            style={{ padding: "7px 14px", borderRadius: 8, border: "1px solid #e2e8f0", background: "#fff", fontSize: ".8rem", fontWeight: 600, cursor: history.length ? "pointer" : "default", opacity: history.length ? 1 : 0.4 }}>
            <Icon name="rotate" className="mr-1" />Undo
          </button>
          <button onClick={addStudent}
            style={{ padding: "7px 14px", borderRadius: 8, border: "none", background: "#0B192C", color: "#fff", fontSize: ".8rem", fontWeight: 700, cursor: "pointer" }}>
            + Add Student
          </button>
            <button
              onClick={pullRegistrations}
              disabled={actionLoading === "pull"}
              style={{ padding: "7px 14px", borderRadius: 8, border: "1px solid #cbd5e1", background: "#fff", fontSize: ".8rem", fontWeight: 600, cursor: actionLoading === "pull" ? "default" : "pointer", opacity: actionLoading === "pull" ? 0.6 : 1, color: "#0B192C" }}>
              {actionLoading === "pull" ? "⟳ Syncing..." : "▼ Pull Registrations"}
            </button>
            <button
              onClick={exportCsv}
              disabled={visibleStudents.length === 0 || actionLoading === "export"}
              style={{ padding: "7px 14px", borderRadius: 8, border: "1px solid #cbd5e1", background: "#fff", fontSize: ".8rem", fontWeight: 600, cursor: visibleStudents.length === 0 ? "default" : "pointer", opacity: visibleStudents.length === 0 ? 0.4 : 1, color: "#0B192C" }}>
              <Icon name="download" className="mr-2" />Export CSV
            </button>
            <button
              onClick={remindDebtors}
              disabled={actionLoading === "remind"}
              style={{ padding: "7px 14px", borderRadius: 8, border: "1px solid #cbd5e1", background: "#fff", fontSize: ".8rem", fontWeight: 600, cursor: actionLoading === "remind" ? "default" : "pointer", opacity: actionLoading === "remind" ? 0.6 : 1, color: "#0B192C" }}>
              {actionLoading === "remind" ? "⟳ Sending..." : <><Icon name="envelope" className="mr-2" />Remind Debtors</>}
            </button>
        </div>
      </div>

      {/* unified filters - the same Year / Class choice applies to Attendance and Scores */}
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "flex-end", marginBottom: 14, padding: "12px 14px", background: "#fff", border: "1px solid #e2e8f0", borderRadius: 10 }}>
        <YearFilterSelect students={students} year={yearFilter} onChange={setYearFilter} />
        <label style={{ fontSize: ".75rem", fontWeight: 700, color: "#475569" }}>
          Class
          <select
            value={courseFilter}
            onChange={(e) => setCourseFilter(e.target.value)}
            style={{ display: "block", marginTop: 4, padding: "6px 10px", border: "1.5px solid #e5e7eb", borderRadius: 8, fontSize: ".82rem", background: "#fff", color: "#0B192C" }}>
            <option value="all">All classes</option>
            {courses.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </label>
        <span style={{ fontSize: ".75rem", color: "#64748b", fontWeight: 600 }}>
          Showing {visibleStudents.length} of {students.length}
        </span>
      </div>

      {/* table */}
      <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: ".82rem" }}>
          <thead>
            <tr style={{ background: "#f8fafc" }}>
              {["S/N", "Student Name", "Class", "Phone", "Total Fee", "Amount Paid", "Balance", "Status", ""].map((h) => (
                <th key={h} style={{ ...CELL_STYLE, fontWeight: 700, color: "#374151", textAlign: "left", borderBottom: "2px solid #e5e7eb" }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visibleStudents.map((s, i) => {
              const balance = (s.totalFee || 0) - (s.paidAmount || 0);
              const badge   = statusBadge(s.totalFee || 0, s.paidAmount || 0);
              const isExp   = expanded === s.id;
              const isSav   = saving[s.id];

              return (
                <>
                  <tr key={s.id} style={{ background: isExp ? "#f0f9ff" : i % 2 === 0 ? "#fff" : "#fafafa" }}>
                    <td style={CELL_STYLE}>{i + 1}</td>
                    <td style={CELL_STYLE}>
                      <div style={{ display: "flex", gap: 4, flexDirection: "column" }}>
                        <EditCell value={s.firstName} onSave={(v) => saveField(s.id, "firstName", v)} />
                        <EditCell value={s.surname}   onSave={(v) => saveField(s.id, "surname", v)} />
                      </div>
                    </td>
                    <td style={CELL_STYLE}>
                      <EditCell value={s.course} onSave={(v) => saveField(s.id, "course", v)} />
                    </td>
                    <td style={CELL_STYLE}>
                      <EditCell value={s.phone} onSave={(v) => saveField(s.id, "phone", v)} />
                    </td>
                    <td style={CELL_STYLE}>
                      <EditCell value={s.totalFee} numeric onSave={(v) => saveField(s.id, "totalFee", v)} />
                    </td>
                    <td style={CELL_STYLE}>
                      <EditCell value={s.paidAmount} numeric onSave={(v) => saveField(s.id, "paidAmount", v)} />
                    </td>
                    <td style={{ ...CELL_STYLE, fontWeight: 700, color: balance <= 0 ? "#166534" : "#991b1b" }}>
                      {fmt(Math.max(0, balance))}
                    </td>
                    <td style={CELL_STYLE}>
                      <span style={{ background: badge.bg, color: badge.text, padding: "3px 10px", borderRadius: 999, fontWeight: 700, fontSize: ".75rem" }}>
                        {badge.label}
                      </span>
                    </td>
                    <td style={CELL_STYLE}>
                      <div style={{ display: "flex", gap: 4 }}>
                        <button
                          onClick={() => setExpanded(isExp ? null : s.id)}
                          style={{ padding: "4px 10px", borderRadius: 6, border: "1px solid #0B192C", background: isExp ? "#0B192C" : "#fff", color: isExp ? "#fff" : "#0B192C", fontSize: ".75rem", fontWeight: 700, cursor: "pointer" }}>
                          {isExp ? "▲" : <Icon name="moneyBill" />}
                        </button>
                        <button
                          onClick={() => deleteStudent(s.id)}
                          style={{ padding: "4px 8px", borderRadius: 6, border: "1px solid #fca5a5", background: "#fff", color: "#dc2626", fontSize: ".75rem", cursor: "pointer" }}>
                          <Icon name="trash" />
                        </button>
                      </div>
                    </td>
                  </tr>

                  {/* expanded payment panel */}
                  {isExp && (
                    <tr key={s.id + "-exp"}>
                      <td colSpan={9} style={{ background: "#f0f9ff", padding: "12px 16px", borderBottom: "1px solid #bae6fd" }}>
                        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "flex-end" }}>
                          <label style={{ fontSize: ".8rem", fontWeight: 600 }}>
                            Amount (₦)
                            <input
                              type="number"
                              value={payAmt[s.id] || ""}
                              onChange={(e) => setPayAmt((p) => ({ ...p, [s.id]: e.target.value }))}
                              placeholder="e.g. 5000"
                              style={{ display: "block", marginTop: 4, padding: "7px 10px", border: "1.5px solid #e5e7eb", borderRadius: 8, width: 130, fontSize: ".82rem" }}
                            />
                          </label>
                          <label style={{ fontSize: ".8rem", fontWeight: 600 }}>
                            Reference (optional)
                            <input
                              value={payRef[s.id] || ""}
                              onChange={(e) => setPayRef((p) => ({ ...p, [s.id]: e.target.value }))}
                              placeholder="e.g. transfer ref"
                              style={{ display: "block", marginTop: 4, padding: "7px 10px", border: "1.5px solid #e5e7eb", borderRadius: 8, width: 180, fontSize: ".82rem" }}
                            />
                          </label>
                          <button
                            onClick={() => recordPayment(s)}
                            disabled={isSav}
                            style={{ padding: "8px 18px", borderRadius: 8, border: "none", background: "#0B192C", color: "#fff", fontWeight: 700, fontSize: ".82rem", cursor: "pointer", opacity: isSav ? 0.6 : 1 }}>
                            {isSav ? "Saving…" : "Record Payment"}
                          </button>
                        </div>
                        {/* payment history */}
                        {s.payments && s.payments.length > 0 && (
                          <div style={{ marginTop: 10 }}>
                            <div style={{ fontSize: ".75rem", fontWeight: 700, color: "#64748b", marginBottom: 4 }}>Payment History</div>
                            {s.payments.map((p) => (
                              <div key={p.id} style={{ fontSize: ".75rem", color: "#374151", marginBottom: 2 }}>
                                {new Date(p.date).toLocaleDateString()} — {fmt(p.amount)}{p.reference ? ` (${p.reference})` : ""}
                              </div>
                            ))}
                          </div>
                        )}
                      </td>
                    </tr>
                  )}
                </>
              );
            })}
          </tbody>
        </table>
      </div>

      {visibleStudents.length === 0 && (
        <p style={{ textAlign: "center", color: "#6b7280", marginTop: 32 }}>
          {students.length === 0
            ? "No students found. Add one or run the seed script."
            : "No students match the selected Year / Class filter."}
        </p>
      )}

      {/* toast */}
      {toast && (
        <div style={{ position: "fixed", bottom: 24, right: 24, background: "#0B192C", color: "#fff", padding: "10px 18px", borderRadius: 10, fontWeight: 600, fontSize: ".85rem", zIndex: 9999, boxShadow: "0 4px 20px rgba(0,0,0,0.25)" }}>
          {toast}
        </div>
      )}
    </div>
  );
}
