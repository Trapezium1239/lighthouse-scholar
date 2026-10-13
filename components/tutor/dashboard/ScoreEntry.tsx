"use client";

import { useEffect, useMemo, useState, useCallback } from "react";
import { calcTotalEarned, calcPercentage, gradeInfo, gradeColor, type CourseCfg, type Subject } from "@/lib/calc";
import { Icon } from "@/components/ui/icon";
import { Card, NoAssignment, type Student } from "./shared";

export function ScoreEntry({ auth }: { auth: string }) {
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
    const num = val === "" ? 0 : Number(val);
    setScores((prev) => ({ ...prev, [subject]: { ...(prev[subject] || {}), [comp]: num } }));
  };

  const save = async () => {
    setLoading(true);
    try {
      const payload: { phone: string; scores: Record<string, Record<string, number>>; typingSpeed?: string; typingAccuracy?: string } = { phone: student.phone, scores };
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
    } catch (e) {
      setSaving(false);
      alert(e instanceof Error ? e.message : "Failed");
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
