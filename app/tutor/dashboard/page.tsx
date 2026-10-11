"use client";
import { useEffect, useMemo, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useSecretAuth } from "@/lib/useSecretAuth";
import { calcTotalEarned, calcPercentage, gradeInfo, gradeColor, type CourseCfg, type Subject } from "@/lib/calc";
import { Icon } from "@/components/ui/icon";
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Cell,
  LineChart, Line, CartesianGrid, Legend, PieChart, Pie,
} from "recharts";

const COLORS = ["#0B192C", "#3b82f6", "#10b981", "#f59e0b", "#ef4444"];

const TABS = [
  { id: "scores", label: "Enter & auto-calc scores", icon: "pen" },
  { id: "charts", label: "Improvement charts", icon: "chartLine" },
  { id: "attendance", label: "Attendance", icon: "calendar" },
  { id: "typing-game", label: "Typing Game", icon: "keyboard" },
] as const;

type Student = {
  phone: string; firstName: string; surname: string; course: string;
  scores: Record<string, Record<string, number>>;
  totalEarned: number; totalMax: number; cumulative: number; grade: string;
  typingSpeed?: string | number | null; typingAccuracy?: string | number | null;
};

export default function TutorDashboard() {
  const { isTutor, isAdmin, isSuper, tutorName, secret, superSecret, hydrated, logoutAll } = useSecretAuth();
  const router = useRouter();
  const [tab, setTab] = useState<"scores" | "charts" | "attendance" | "typing-game">("scores");
  const [auth, setAuth] = useState<string | null>(null);
  const [role, setRole] = useState<"tutor" | "staff">("tutor");

  useEffect(() => {
    if (isTutor && tutorName) { setAuth(tutorName); setRole("tutor"); }
    else if (isSuper && superSecret) { setAuth(superSecret); setRole("staff"); }
    else if (isAdmin && secret) { setAuth(secret); setRole("staff"); }
    else { setAuth(null); }
  }, [isTutor, isAdmin, isSuper, tutorName, secret, superSecret]);

  if (!hydrated) return <Center>Checking your access…</Center>;
  if (!auth) {
    return (
      <Center>
        <h1 style={{ fontSize: "1.2rem", fontWeight: 800, color: "#0B192C" }}>Tutor / Staff Portal</h1>
        <p style={{ color: "#6b7280", marginTop: 8 }}>Please open the chat bubble (bottom-right) and enter your staff name or access code to continue.</p>
      </Center>
    );
  }

  return (
    <div style={{ background: "#f4f6f9", minHeight: "100vh", paddingBottom: 40 }}>
      <header style={{ background: "#0B192C", color: "#fff", padding: "18px 24px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12, maxWidth: 1200, margin: "0 auto" }}>
          <div>
            <h1 style={{ fontSize: "1.15rem", fontWeight: 800 }}>Tutor Dashboard</h1>
            <p style={{ fontSize: "0.78rem", color: "#9fb3c8", marginTop: 2 }}>
              {role === "tutor" ? `Signed in as tutor: ${tutorName}` : "Signed in as admin / super admin (full access to all classes)"}
            </p>
          </div>
          <button onClick={() => { logoutAll(); router.push("/tutor"); }} style={{ padding: "8px 14px", background: "rgba(255,255,255,0.12)", color: "#fff", borderRadius: 8, border: "none", fontSize: "0.8rem", fontWeight: 700, cursor: "pointer" }}>Sign out</button>
        </div>
        <div style={{ maxWidth: 1200, margin: "14px auto 0", display: "flex", gap: 8, flexWrap: "wrap" }}>
          {TABS.map((t) => (
            <button key={t.id} onClick={() => setTab(t.id)}
              style={{ padding: "8px 16px", borderRadius: 8, border: "none", cursor: "pointer", fontSize: "0.82rem", fontWeight: 700, background: tab === t.id ? "#fff" : "rgba(255,255,255,0.12)", color: tab === t.id ? "#0B192C" : "#fff" }}>
              <Icon name={t.icon} className="mr-1" />{t.label}
            </button>
          ))}
        </div>
      </header>

      <main style={{ maxWidth: 1200, margin: "0 auto", padding: "24px 20px" }}>
        {tab === "scores" && <ScoreEntry auth={auth} />}
        {tab === "charts" && <Charts auth={auth} />}
        {tab === "attendance" && <Attendance auth={auth} />}
        {tab === "typing-game" && <iframe src="/typing-game" style={{ width: "100%", height: "90vh", border: "none", borderRadius: "12px", boxShadow: "0 4px 24px rgba(0,0,0,0.1)" }} />}
      </main>
    </div>
  );
}

function Center({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: "#f4f6f9", padding: 24, textAlign: "center" }}>
      {children}
    </div>
  );
}

function Card({ title, children, sub }: { title: string; children: React.ReactNode; sub?: string }) {
  return (
    <div style={{ background: "#fff", border: "1px solid #e5e7eb", borderRadius: 12, padding: 18, marginBottom: 16 }}>
      <h3 style={{ fontSize: "0.95rem", fontWeight: 800, color: "#0B192C", marginBottom: sub ? 2 : 10 }}>{title}</h3>
      {sub && <p style={{ fontSize: "0.76rem", color: "#6b7280", marginBottom: 10 }}>{sub}</p>}
      {children}
    </div>
  );
}

function NoAssignment() {
  return (
    <Card title="No class assigned yet" sub="Your tutor account has been created but an admin hasn't assigned a course track to you yet.">
      <p style={{ fontSize: "0.85rem", color: "#6b7280" }}>
        Please contact an administrator to assign your course (Basic / Master / Professional Class) from the admin Settings → Tutors tab. You&apos;ll then be able to see and edit only your class&apos;s students, scores and attendance.
      </p>
    </Card>
  );
}

/* ---------------- Score Entry (with live auto-calc) ---------------- */

function ScoreEntry({ auth }: { auth: string }) {
  const [data, setData] = useState<{ students: Student[]; configs: Record<string, CourseCfg>; noAssignment?: boolean } | null>(null);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await fetch("/api/tutor/scores", { headers: { Authorization: `Bearer ${auth}` }, cache: "no-store" });
    if (res.ok) setData(await res.json());
  }, [auth]);

  useEffect(() => { load(); }, [load]);

  return (
    <div>
      {!data ? (
        <Card title="Loading your class…"><p style={{ color: "#6b7280" }}>Fetching students…</p></Card>
      ) : data.noAssignment ? (
        <NoAssignment />
      ) : data.students.length === 0 ? (
        <Card title="No students to show"><p style={{ color: "#6b7280" }}>There are no students in your assigned class yet.</p></Card>
      ) : (
        <div style={{ display: "grid", gap: 16 }}>
          {savedMsg && <div style={{ padding: "10px 14px", background: "#dcfce7", color: "#166534", borderRadius: 8, fontSize: "0.85rem", fontWeight: 600 }}>✓ {savedMsg}</div>}
          {data.students.map((s) => (
            <StudentRow key={s.phone} student={s} config={data.configs[s.course]} auth={auth} onSaved={(msg) => { setSavedMsg(msg); setTimeout(() => setSavedMsg(null), 2500); load(); }} setSaving={setSaving} />
          ))}
        </div>
      )}
      {saving && <div style={{ position: "fixed", bottom: 24, left: "50%", transform: "translateX(-50%)", background: "#0B192C", color: "#fff", padding: "12px 24px", borderRadius: 999, fontSize: "0.85rem", fontWeight: 600 }}>Saving…</div>}
    </div>
  );
}

function StudentRow({ student, config, auth, onSaved, setSaving }: {
  student: Student; config?: CourseCfg; auth: string;
  onSaved: (m: string) => void; setSaving: (b: boolean) => void;
}) {
  const [scores, setScores] = useState<Record<string, Record<string, number>>>({});
  const [typing, setTyping] = useState({ speed: "", accuracy: "" });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const init: Record<string, Record<string, number>> = {};
    for (const k of Object.keys(student.scores || {})) init[k] = { ...student.scores[k] };
    setScores(init);
    setTyping({ speed: student.typingSpeed ? String(student.typingSpeed) : "", accuracy: "" });
  }, [student.phone, student.scores, student.typingSpeed]);

  const official = useMemo(() => Number(student.cumulative) || 0, [student]);

  const live = useMemo(() => {
    if (!config) return null;
    const totals = calcTotalEarned(config, scores);
    const pct = calcPercentage(config, totals);
    const g = gradeInfo(pct);
    return { totals, pct, grade: g.grade, label: g.label };
  }, [config, scores]);

  const setComp = (subject: string, comp: string, val: string) => {
    const v = val === "" ? "" : Math.max(0, Number(val));
    const num = val === "" ? 0 : Number(val);
    setScores((prev) => ({ ...prev, [subject]: { ...(prev[subject] || {}), [comp]: num } }));
  };

  const save = async () => {
    setLoading(true);
    try {
      const payload: any = { phone: student.phone, scores };
      if (typing.speed) payload.typingSpeed = typing.speed;
      if (typing.accuracy) payload.typingAccuracy = typing.accuracy;
      const res = await fetch("/api/tutor/scores", {
        method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${auth}` }, body: JSON.stringify(payload),
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error || "Failed");
      setSaving(true);
      onSaved(`Saved scores for ${student.firstName} ${student.surname}`);
      setSaving(false);
    } catch (e: any) {
      setSaving(false);
      alert(e.message);
    } finally { setLoading(false); }
  };

  const name = `${student.firstName || ""} ${student.surname || ""}`.trim();
  const liveColor = live ? gradeColor(live.grade) : { bg: "#f3f4f6", text: "#374151" };
  const hasOfficial = Number.isFinite(official) && official > 0;

  return (
    <div style={{ background: "#fff", border: "1px solid #e5e7eb", borderRadius: 12, padding: 16 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10, marginBottom: 12 }}>
        <div>
          <strong style={{ fontSize: "0.95rem", color: "#0B192C" }}>{name}</strong>
          <span style={{ marginLeft: 8, fontSize: "0.72rem", color: "#6b7280" }}>{student.course}</span>
        </div>
        <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
          <span style={{ background: "#eef2ff", color: "#3730a3", borderRadius: 6, padding: "4px 10px", fontSize: "0.72rem", fontWeight: 700 }}>
            Official: {hasOfficial ? `${official}% (${student.grade})` : "—"}
          </span>
          {live && (
            <span style={{ background: liveColor.bg, color: liveColor.text, borderRadius: 6, padding: "4px 10px", fontSize: "0.72rem", fontWeight: 700 }}>
              Auto-calc: {live.pct}% ({live.grade})
            </span>
          )}
        </div>
      </div>

      {!config ? (
        <p style={{ fontSize: "0.8rem", color: "#ef4444" }}>No scoring pattern configured for this course.</p>
      ) : (
        <div style={{ display: "grid", gap: 10 }}>
          {config.subjects.filter((s) => s.name !== "Attendance").map((subject) => (
            <SubjectGrid key={subject.name} subject={subject} values={scores[subject.name] || {}} onSet={(c, v) => setComp(subject.name, c, v)} />
          ))}

          <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 4 }}>
            <label style={{ fontSize: "0.78rem", fontWeight: 600, color: "#374151" }}>
              Typing speed (WPM)
              <input value={typing.speed} onChange={(e) => setTyping({ ...typing, speed: e.target.value })} type="number" min={0} style={{ display: "block", marginTop: 4, padding: "6px 8px", border: "1px solid #e5e7eb", borderRadius: 6, width: 110, fontSize: "0.8rem" }} />
            </label>
            <label style={{ fontSize: "0.78rem", fontWeight: 600, color: "#374151" }}>
              Typing accuracy ({`%`})
              <input value={typing.accuracy} onChange={(e) => setTyping({ ...typing, accuracy: e.target.value })} type="number" min={0} max={100} style={{ display: "block", marginTop: 4, padding: "6px 8px", border: "1px solid #e5e7eb", borderRadius: 6, width: 110, fontSize: "0.8rem" }} />
            </label>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 16, justifyContent: "space-between", flexWrap: "wrap", marginTop: 6 }}>
            <div style={{ fontSize: "0.82rem" }}>
              {live ? (
                <>
                  <strong style={{ color: "#0B192C" }}>Total: {live.totals} / {config.totalMax}</strong>
                  <span style={{ marginLeft: 10, color: "#6b7280" }}>≈ {live.pct}% · Grade <b style={{ color: liveColor.text }}>{live.grade}</b></span>
                </>
              ) : (
                <span style={{ color: "#6b7280" }}>No pattern</span>
              )}
            </div>
            <button onClick={save} disabled={loading} style={{ padding: "8px 18px", background: "#0B192C", color: "#fff", borderRadius: 8, fontWeight: 700, border: "none", cursor: "pointer", opacity: loading ? 0.6 : 1 }}>
              {loading ? "Saving…" : <><Icon name="floppyDisk" className="mr-1" />Save scores</>}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function SubjectGrid({ subject, values, onSet }: { subject: Subject; values: Record<string, number>; onSet: (comp: string, val: string) => void }) {
  return (
    <div style={{ border: "1px solid #eef2f7", borderRadius: 8, padding: 10 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
        <strong style={{ fontSize: "0.82rem", color: "#0B192C" }}>{subject.name}</strong>
        <span style={{ fontSize: "0.72rem", color: "#6b7280" }}>max {subject.max}</span>
      </div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        {subject.components.map((comp) => (
          <label key={comp.name} style={{ fontSize: "0.7rem", fontWeight: 600, color: "#374151" }}>
            {comp.label || comp.name} <span style={{ fontWeight: 400 }}>(/{comp.max})</span>
            <input
              type="number" min={0} max={comp.max} value={values[comp.name] ?? ""}
              onChange={(e) => onSet(comp.name, e.target.value)}
              placeholder="—"
              style={{ display: "block", marginTop: 3, padding: "5px 8px", border: "1px solid #e5e7eb", borderRadius: 6, width: 74, fontSize: "0.8rem", textAlign: "center" }}
            />
          </label>
        ))}
      </div>
    </div>
  );
}

/* ---------------- Charts (recharts) ---------------- */

function Charts({ auth }: { auth: string }) {
  const [data, setData] = useState<any>(null);
  useEffect(() => {
    fetch("/api/tutor/analytics", { headers: { Authorization: `Bearer ${auth}` }, cache: "no-store" })
      .then((r) => r.json()).then(setData).catch((err) => { console.error("TutorDashboard failed", err); });
  }, [auth]);

  if (!data) return <Card title="Loading charts…"><p style={{ color: "#6b7280" }}>Crunching the numbers…</p></Card>;
  if (data.noAssignment) return <NoAssignment />;
  if (!data.courseData?.length) return <Card title="No data"><p style={{ color: "#6b7280" }}>Nothing to chart yet for your class.</p></Card>;

  return (
    <div style={{ display: "grid", gap: 16 }}>
      {data.courseData.map((c: any) => (
        <div key={c.course}>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 12 }}>
            <Stat label="Class" value={c.course} />
            <Stat label="Students" value={String(c.studentCount)} />
            <Stat label="Class average" value={`${c.average}%`} />
            <Stat label="Attendance" value={`${c.avgAttendance}%`} />
            {c.best && <Stat label="Top student" value={c.best.name} sub={`${c.best.cum}%`} />}
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 16 }}>
            <Card title="Class ranking by cumulative %" sub="Computed from the current scoring pattern.">
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={c.studentSeries} layout="vertical" margin={{ left: 30 }}>
                  <XAxis type="number" domain={[0, 100]} hide />
                  <YAxis type="category" dataKey="name" width={130} tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(v: any) => [`${v}%`, "cumulative"]} />
                  <Bar dataKey="cum" radius={[0, 6, 6, 0]}>
                    {c.studentSeries.map((s: any, i: number) => (
                      <Cell key={i} fill={gradeCSS(s.grade).bar} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </Card>

            <Card title="Subject averages (%)" sub="Average of each tested component across your class.">
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={c.subjectStats} margin={{ left: -10 }}>
                  <XAxis dataKey="name" tick={{ fontSize: 10 }} interval={0} angle={-15} textAnchor="end" height={60} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(v: any) => [`${v}%`, "average"]} />
                  <Bar dataKey="average" fill="#3b82f6" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </Card>

            <Card title="Grade distribution" sub="A–F across your class.">
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie data={c.gradeBuckets} dataKey="count" nameKey="grade" cx="50%" cy="50%" outerRadius={80} label>
                    {c.gradeBuckets.map((g: any, i: number) => (
                      <Cell key={i} fill={gradeCSS(g.grade).bar} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </Card>

            <Card title="Attendance trend over time" sub="Present % for the days you've marked.">
              {c.attendanceTrend.length ? (
                <ResponsiveContainer width="100%" height={220}>
                  <LineChart data={c.attendanceTrend} margin={{ left: -10 }}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                    <Tooltip formatter={(v: any) => [`${v}%`, "present"]} />
                    <Line type="monotone" dataKey="rate" stroke="#10b981" strokeWidth={2} dot={{ r: 4 }} />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <p style={{ color: "#6b7280", fontSize: "0.82rem" }}>No attendance recorded yet — mark some in the Attendance tab.</p>
              )}
            </Card>

            <Card title="Per-student attendance" sub="Present % by student.">
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={c.attendanceByStudent} layout="vertical" margin={{ left: 30 }}>
                  <XAxis type="number" domain={[0, 100]} hide />
                  <YAxis type="category" dataKey="name" width={140} tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(v: any) => [`${v}%`, "present"]} />
                  <Bar dataKey="rate" radius={[0, 6, 6, 0]} fill="#8b5cf6" />
                </BarChart>
              </ResponsiveContainer>
            </Card>
          </div>
        </div>
      ))}
    </div>
  );
}

function gradeCSS(g: string) {
  switch (g) {
    case "A": return { bar: "#10b981" };
    case "B": return { bar: "#3b82f6" };
    case "C": return { bar: "#f59e0b" };
    case "D": return { bar: "#f97316" };
    default: return { bar: "#ef4444" };
  }
}

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div style={{ background: "#fff", border: "1px solid #e5e7eb", borderRadius: 10, padding: "10px 14px" }}>
      <div style={{ fontSize: "0.68rem", textTransform: "uppercase", letterSpacing: "0.04em", color: "#9ca3af", fontWeight: 700 }}>{label}</div>
      <div style={{ fontSize: "1rem", fontWeight: 800, color: "#0B192C" }}>{value}</div>
      {sub && <div style={{ fontSize: "0.7rem", color: "#6b7280" }}>{sub}</div>}
    </div>
  );
}

/* ---------------- Attendance ---------------- */

function Attendance({ auth }: { auth: string }) {
  const [data, setData] = useState<any>(null);
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [marks, setMarks] = useState<Record<string, boolean>>({});
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch(`/api/tutor/attendance?date=${date}`, { headers: { Authorization: `Bearer ${auth}` }, cache: "no-store" });
    if (res.ok) {
      const j = await res.json();
      setData(j);
      const init: Record<string, boolean> = {};
      for (const s of j.students) init[s.phone] = s.dateMarked ?? false;
      setMarks(init);
    }
  }, [auth, date]);

  useEffect(() => { load(); }, [load]);

  const toggle = (phone: string) => setMarks((m) => ({ ...m, [phone]: !m[phone] }));

  const save = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/tutor/attendance", {
        method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${auth}` }, body: JSON.stringify({ records: { [date]: marks } }),
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error || "Failed");
      alert(`Attendance saved for ${j.marked} students.`);
      load();
    } catch (e: any) { alert(e.message); }
    finally { setSaving(false); }
  };

  if (!data) return <Card title="Loading attendance…"><p style={{ color: "#6b7280" }}>…</p></Card>;
  if (data.noAssignment) return <NoAssignment />;

  const present = Object.values(marks).filter(Boolean).length;

  return (
    <div>
      <Card title="Mark attendance" sub="Select a date and tick present students, then save.">
        <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} style={{ padding: "8px 10px", border: "1px solid #e5e7eb", borderRadius: 8, fontSize: "0.85rem" }} />
          <span style={{ fontSize: "0.78rem", color: "#6b7280" }}>Marked {present} of {data.students.length} present</span>
          <button onClick={save} disabled={saving} style={{ marginLeft: "auto", padding: "8px 18px", background: "#0B192C", color: "#fff", borderRadius: 8, fontWeight: 700, border: "none" }}>
            {saving ? "Saving…" : <><Icon name="floppyDisk" className="mr-1" />Save attendance</>}
          </button>
        </div>
      </Card>

      <Card title={`Students · ${data.students.length}`} sub="Tap the toggle to mark present / absent for the selected date.">
        {data.students.length === 0 ? (
          <p style={{ color: "#6b7280" }}>No students in your class.</p>
        ) : (
          <div style={{ display: "grid", gap: 8 }}>
            {data.students.map((s: any) => {
              const name = `${s.firstName} ${s.surname}`.trim();
              const on = marks[s.phone];
              return (
                <div key={s.phone} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", background: on ? "#f0fdf4" : "#fff", border: `1px solid ${on ? "#bbf7d0" : "#e5e7eb"}`, borderRadius: 8, padding: "10px 12px" }}>
                  <div>
                    <strong style={{ fontSize: "0.85rem", color: "#0B192C" }}>{name}</strong>
                    <div style={{ fontSize: "0.72rem", color: "#6b7280" }}>Rate: {s.attendanceRate}% ({s.presentDays}/{s.totalDays})</div>
                  </div>
                  <button onClick={() => toggle(s.phone)} style={{ padding: "6px 14px", borderRadius: 8, border: "none", fontWeight: 700, fontSize: "0.78rem", cursor: "pointer", background: on ? "#16a34a" : "#e5e7eb", color: on ? "#fff" : "#374151" }}>
                    {on ? "✓ Present" : "Absent"}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
}