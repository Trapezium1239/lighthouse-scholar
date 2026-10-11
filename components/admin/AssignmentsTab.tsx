"use client";
import { useCallback, useEffect, useState } from "react";
import { getAuthHeaders } from "@/lib/api";
import { appliesToCourse, subKeyFor } from "@/lib/assignments";
import { Icon } from "@/components/ui/icon";

interface Assignment {
  id: string;
  title: string;
  instructions: string;
  course: string;
  dueDate?: string;
  maxScore: number;
  createdAt: string;
  updatedAt?: string;
}

interface Submission {
  assignmentId: string;
  recId: string;
  name: string;
  course: string;
  answer: string;
  submittedAt: string;
  resubmitted?: boolean;
  score?: number | null;
  feedback?: string;
  gradedAt?: string;
}

type GradeDraft = { score: string; feedback: string };

const DEFAULT_COURSES = ["Basic Class", "Master Class", "Pro Class"];

export function AssignmentsTab() {
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [courses, setCourses] = useState<string[]>(DEFAULT_COURSES);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  // composer
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [course, setCourse] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [maxScore, setMaxScore] = useState("100");
  const [instructions, setInstructions] = useState("");
  const [saving, setSaving] = useState(false);

  // review
  const [openId, setOpenId] = useState<string | null>(null);
  const [grades, setGrades] = useState<Record<string, GradeDraft>>({});

  const flash = (text: string, error = false) => {
    if (error) setErr(text);
    else setMsg(text);
    setTimeout(() => { setMsg(null); setErr(null); }, 3000);
  };

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const H = getAuthHeaders();
      const [aRes, sRes, stRes] = await Promise.all([
        fetch("/api/admin/assignments", { headers: H, cache: "no-store" }),
        fetch("/api/admin/assignments/submissions", { headers: H, cache: "no-store" }),
        fetch("/api/admin/students?limit=3000", { headers: H, cache: "no-store" }),
      ]);
      if (aRes.ok) setAssignments((await aRes.json()).assignments || []);
      if (sRes.ok) setSubmissions((await sRes.json()).submissions || []);
      if (stRes.ok) {
        const list: any[] = (await stRes.json()).students || [];
        setStudents(list);
        const set = new Set<string>();
        for (const s of list) {
          const c = String(s?.course || s?.track || "").trim();
          if (c) set.add(c);
        }
        const known = Array.from(set).sort((a, b) => a.localeCompare(b));
        setCourses(known.length > 0 ? known : DEFAULT_COURSES);
      }
    } catch (err) { console.error("AssignmentsTab load/mutation failed", err); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);
  const subsFor = (assignmentId: string) => submissions.filter((s) => s.assignmentId === assignmentId);

  const save = async () => {
    if (!title.trim() || !instructions.trim()) {
      flash("Title and instructions are required.", true);
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/admin/assignments", {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({ id: editingId, title, course, dueDate, maxScore, instructions }),
      });
      const j = await res.json().catch(() => ({}));
      if (res.ok) {
        flash(editingId ? "Assignment updated" : "Assignment published ✅");
        setEditingId(null);
        setTitle(""); setCourse(""); setDueDate(""); setMaxScore("100"); setInstructions("");
        await load();
      } else {
        flash(j.error || "Could not save the assignment.", true);
      }
    } catch { flash("Network error — try again.", true); }
    finally { setSaving(false); }
  };

  const edit = (a: Assignment) => {
    setEditingId(a.id);
    setTitle(a.title);
    setCourse(a.course || "");
    setDueDate(a.dueDate || "");
    setMaxScore(String(a.maxScore || 100));
    setInstructions(a.instructions);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const remove = async (a: Assignment) => {
    if (!confirm(`Delete "${a.title}" and all its submissions? This cannot be undone.`)) return;
    try {
      const res = await fetch(`/api/admin/assignments?id=${a.id}`, { method: "DELETE", headers: getAuthHeaders() });
      if (res.ok) {
        flash("Assignment deleted");
        if (openId === a.id) setOpenId(null);
        await load();
      }
    } catch (err) { console.error("AssignmentsTab load/mutation failed", err); }
  };

  const saveGrade = async (a: Assignment, sub: Submission) => {
    const draft = grades[sub.recId];
    const score = Number(draft?.score ?? sub.score ?? NaN);
    if (!Number.isFinite(score) || score < 0) {
      flash("Enter a score first.", true);
      return;
    }
    try {
      const res = await fetch("/api/admin/assignments/submissions", {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({ assignmentId: a.id, recId: sub.recId, score, feedback: draft?.feedback ?? sub.feedback ?? "" }),
      });
      const j = await res.json().catch(() => ({}));
      if (res.ok) {
        flash(`Graded ${sub.name}: ${score}/${a.maxScore}`);
        await load();
      } else {
        flash(j.error || "Could not save the grade.", true);
      }
    } catch { flash("Network error — try again.", true); }
  };

  const fmtDate = (iso?: string) =>
    iso ? new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" }) : "—";
  const fmtDue = (d?: string) =>
    d ? new Date(d + (d.length === 10 ? "T00:00:00" : "")).toLocaleDateString(undefined, { dateStyle: "medium" }) : "No due date";

  const courseOf = (s: any) => String(s?.course || s?.track || "").trim();
  return (
    <div style={{ padding: "24px" }}>
      <h2 style={{ fontSize: "1.3rem", fontWeight: 800, color: "#0B192C", marginBottom: 4 }}><Icon name="listCheck" className="mr-2" />Assignments</h2>
      <p style={{ fontSize: "0.85rem", color: "#64748b", marginBottom: 18 }}>
        Publish work for a class — students see and submit it in their portal, then you grade their answers here.
      </p>

      {msg && <div style={{ padding: "10px 16px", borderRadius: 10, marginBottom: 14, fontSize: "0.85rem", fontWeight: 600, background: "#dcfce7", color: "#166534" }}>{msg}</div>}
      {err && <div style={{ padding: "10px 16px", borderRadius: 10, marginBottom: 14, fontSize: "0.85rem", fontWeight: 600, background: "#fee2e2", color: "#991b1b" }}>{err}</div>}

      {/* Composer */}
      <div style={{ background: "#fff", border: "1px solid #e5e7eb", borderRadius: 12, padding: 16, marginBottom: 20 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
          <h3 style={{ fontSize: "0.95rem", fontWeight: 800, color: "#0B192C", margin: 0 }}>
            {editingId ? <><Icon name="pen" className="mr-2" />Edit assignment</> : <><Icon name="plus" className="mr-2" />New assignment</>}
          </h3>
          {editingId && (
            <button onClick={() => { setEditingId(null); setTitle(""); setCourse(""); setDueDate(""); setMaxScore("100"); setInstructions(""); }}
              style={{ padding: "6px 12px", background: "#f1f5f9", color: "#334155", borderRadius: 6, fontSize: "0.75rem", fontWeight: 700, border: "none", cursor: "pointer" }}>
              Cancel edit
            </button>
          )}
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr 0.7fr", gap: 10, marginBottom: 10 }}>
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Assignment title (e.g. Week 2 — Letter formats)"
            style={{ padding: "10px 12px", border: "1.5px solid #e5e7eb", borderRadius: 8, fontSize: "0.88rem" }} />
          <select value={course} onChange={(e) => setCourse(e.target.value)}
            style={{ padding: "10px 12px", border: "1.5px solid #e5e7eb", borderRadius: 8, fontSize: "0.88rem" }}>
            <option value="">All classes</option>
            {courses.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)}
            style={{ padding: "10px 12px", border: "1.5px solid #e5e7eb", borderRadius: 8, fontSize: "0.88rem" }} />
          <input type="number" min={1} max={1000} value={maxScore} onChange={(e) => setMaxScore(e.target.value)} placeholder="Max score"
            style={{ padding: "10px 12px", border: "1.5px solid #e5e7eb", borderRadius: 8, fontSize: "0.88rem" }} />
        </div>
        <textarea value={instructions} onChange={(e) => setInstructions(e.target.value)} rows={4}
          placeholder="Type the full instructions the students will see — questions, what to write, how long the answer should be…"
          style={{ width: "100%", padding: "10px 12px", border: "1.5px solid #e5e7eb", borderRadius: 8, fontSize: "0.88rem", boxSizing: "border-box", resize: "vertical", fontFamily: "inherit" }} />
        <button onClick={save} disabled={saving}
          style={{ marginTop: 10, padding: "10px 22px", background: "#0B192C", color: "#fff", fontWeight: 800, fontSize: "0.85rem", border: "none", borderRadius: 8, cursor: saving ? "wait" : "pointer", opacity: saving ? 0.7 : 1 }}>
          {saving ? "Saving…" : editingId ? "Save changes" : "Publish assignment"}
        </button>
      </div>
      {/* Assignment list */}
      {loading ? (
        <div style={{ padding: 40, textAlign: "center", color: "#6b7280" }}>Loading…</div>
      ) : assignments.length === 0 ? (
        <div style={{ padding: 40, textAlign: "center", color: "#9ca3af" }}>
          No assignments yet — publish the first one above.
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {assignments.map((a) => {
            const subs = subsFor(a.id);
            const graded = subs.filter((s) => s.score !== null && s.score !== undefined).length;
            const roster = students.filter((st) => appliesToCourse(a, courseOf(st)));
            const open = openId === a.id;
            return (
              <div key={a.id} style={{ background: "#fff", border: "1px solid #e5e7eb", borderRadius: 12, padding: 16 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap" }}>
                  <div style={{ flex: 1, minWidth: 220 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                      <span style={{ fontWeight: 800, color: "#0B192C", fontSize: "0.95rem" }}>{a.title}</span>
                      <span style={{ fontSize: "0.7rem", fontWeight: 700, background: "#e0e7ff", color: "#3730a3", padding: "2px 10px", borderRadius: 999 }}>
                        {a.course || "All classes"}
                      </span>
                      {a.dueDate && (
                        <span style={{ fontSize: "0.72rem", color: "#b45309", background: "#fef3c7", padding: "2px 10px", borderRadius: 999 }}>
                          Due {fmtDue(a.dueDate)}
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: "0.78rem", color: "#94a3b8", marginTop: 4 }}>
                      {subs.length}/{roster.length} submitted · {graded} graded · max {a.maxScore} pts · published {fmtDate(a.createdAt)}
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: 6, flexShrink: 0 }}>
                    <button onClick={() => setOpenId(open ? null : a.id)}
                      style={{ padding: "7px 14px", background: "#e0f2fe", color: "#075985", borderRadius: 6, fontSize: "0.75rem", fontWeight: 700, border: "none", cursor: "pointer" }}>
                      {open ? "Hide" : `Review (${subs.length})`}
                    </button>
                    <button onClick={() => edit(a)}
                      style={{ padding: "7px 14px", background: "#f1f5f9", color: "#334155", borderRadius: 6, fontSize: "0.75rem", fontWeight: 700, border: "none", cursor: "pointer" }}>
                      Edit
                    </button>
                    <button onClick={() => remove(a)}
                      style={{ padding: "7px 14px", background: "#fee2e2", color: "#991b1b", borderRadius: 6, fontSize: "0.75rem", fontWeight: 700, border: "none", cursor: "pointer" }}>
                      Delete
                    </button>
                  </div>
                </div>

                <p style={{ fontSize: "0.85rem", color: "#475569", margin: "10px 0 0", whiteSpace: "pre-wrap" }}>{a.instructions}</p>

                {open && (
                  <div style={{ marginTop: 14, borderTop: "1px solid #f1f5f9", paddingTop: 12 }}>
                    {roster.length === 0 && subs.length === 0 && (
                      <div style={{ padding: 16, textAlign: "center", color: "#9ca3af", fontSize: "0.85rem" }}>
                        No students registered for {a.course || "any class"} yet.
                      </div>
                    )}
                    {(() => {
                      const rows = roster
                        .map((st) => ({ st, sub: subs.find((s) => s.recId === subKeyFor(st)) }))
                        .sort((x, y) => String(y.sub?.submittedAt || "").localeCompare(String(x.sub?.submittedAt || "")));
                      const orphans = subs.filter((s) => !roster.some((st) => subKeyFor(st) === s.recId));
                      const all = [...rows.map((r) => ({ st: r.st, sub: r.sub })), ...orphans.map((sub) => ({ st: null, sub }))];
                      return all.map(({ st, sub }) => {
                        const label = (st ? `${st.firstName || ""} ${st.surname || ""}`.trim() || st.name || "" : "") || sub?.name || "Student";
                        const isGraded = !!sub && sub.score !== null && sub.score !== undefined;
                        const draft = sub ? grades[sub.recId] : undefined;
                        return (
                          <div key={sub?.recId || st?.id || label}
                            style={{ border: "1px solid #f1f5f9", padding: 12, marginBottom: 8, background: sub ? "#fafbfc" : "#fff" }}>
                            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                              <span style={{ fontWeight: 700, color: "#0B192C", fontSize: "0.88rem" }}>{label}</span>
                              <span style={{ fontSize: "0.7rem", color: "#64748b" }}>{st ? courseOf(st) : sub?.course || "—"}</span>
                              {isGraded ? (
                                <span style={{ fontSize: "0.72rem", fontWeight: 700, background: "#dcfce7", color: "#166534", padding: "2px 10px", borderRadius: 999 }}>
                                  {sub!.score}/{a.maxScore} · graded
                                </span>
                              ) : sub ? (
                                <span style={{ fontSize: "0.72rem", fontWeight: 700, background: "#fef9c3", color: "#854d0e", padding: "2px 10px", borderRadius: 999 }}>
                                  submitted {fmtDate(sub.submittedAt)}{sub.resubmitted ? " · re-submitted" : ""}
                                </span>
                              ) : (
                                <span style={{ fontSize: "0.72rem", fontWeight: 700, background: "#f1f5f9", color: "#94a3b8", padding: "2px 10px", borderRadius: 999 }}>
                                  not submitted
                                </span>
                              )}
                            </div>

                            {sub && (
                              <>
                                <p style={{ fontSize: "0.85rem", color: "#334155", background: "#fff", border: "1px solid #e5e7eb", borderRadius: 8, padding: 10, margin: "10px 0", whiteSpace: "pre-wrap" }}>{sub.answer}</p>
                                {isGraded && sub.feedback && (
                                  <p style={{ fontSize: "0.8rem", color: "#065f46", background: "#ecfdf5", borderRadius: 8, padding: 8, margin: "0 0 8px" }}><Icon name="comment" className="mr-2" />{sub.feedback}</p>
                                )}
                                <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                                  <input type="number" min={0} max={a.maxScore} value={draft?.score ?? (sub.score ?? "")}
                                    onChange={(e) => setGrades((g) => ({ ...g, [sub.recId]: { score: e.target.value, feedback: g[sub.recId]?.feedback ?? sub.feedback ?? "" } }))}
                                    placeholder={`Score (0-${a.maxScore})`}
                                    style={{ padding: "8px 10px", border: "1.5px solid #e5e7eb", borderRadius: 6, width: 130, fontSize: "0.85rem" }} />
                                  <input value={draft?.feedback ?? sub.feedback ?? ""}
                                    onChange={(e) => setGrades((g) => ({ ...g, [sub.recId]: { score: g[sub.recId]?.score ?? String(sub.score ?? ""), feedback: e.target.value } }))}
                                    placeholder="Feedback for the student (optional)"
                                    style={{ flex: 1, minWidth: 200, padding: "8px 10px", border: "1.5px solid #e5e7eb", borderRadius: 6, fontSize: "0.85rem" }} />
                                  <button onClick={() => saveGrade(a, sub)}
                                    style={{ padding: "8px 16px", background: "#0B192C", color: "#fff", fontWeight: 800, fontSize: "0.78rem", border: "none", borderRadius: 6, cursor: "pointer" }}>
                                    {isGraded ? "Update grade" : "Save grade"}
                                  </button>
                                </div>
                              </>
                            )}
                          </div>
                        );
                      });
                    })()}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}