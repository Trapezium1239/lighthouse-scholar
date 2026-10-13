"use client";
import { useState, useEffect, useCallback } from "react";
import { getAuthSecret, getAuthHeaders } from "@/lib/api";
import { COURSE_NAMES } from "@/lib/classConfig";
import { Icon } from "@/components/ui/icon";

const EMPTY = { course: "", subjects: [], totalMax: 0 };

export function ScoringPatterns() {
  const [configs, setConfigs] = useState<Record<string, any>>({});
  const [drafts, setDrafts] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const secret = getAuthSecret();
      const res = await fetch("/api/admin/class-config", { headers: { Authorization: `Bearer ${secret}` }, cache: "no-store" });
      if (res.ok) {
        const j = await res.json();
        setConfigs(j.configs || {});
      }
    } catch (err) { console.error("ScoringPatterns load/mutation failed", err); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    setDrafts((prev) => {
      const next: Record<string, any> = {};
      for (const course of COURSE_NAMES) {
        const base = configs[course] || prev[course] || { ...EMPTY, course };
        next[course] = prev[course] ? prev[course] : structuredClone(base);
      }
      return next;
    });
  }, [configs]);

  const recalc = (cfg: any) => {
    let total = 0;
    for (const s of cfg.subjects || []) {
      s.max = (s.components || []).reduce((a: number, c: any) => a + (Number(c.max) || 0), 0);
      total += s.max;
    }
    cfg.totalMax = total;
    return { ...cfg };
  };

  const updateCourse = (course: string, updater: (cfg: any) => any) => {
    setDrafts((prev) => {
      const next = { ...prev };
      next[course] = updater({ ...prev[course] });
      return next;
    });
  };

  const addSubject = (course: string) => {
    updateCourse(course, (cfg) => recalc({ ...cfg, subjects: [...(cfg.subjects || []), { name: `Subject ${(cfg.subjects || []).length + 1}`, components: [{ name: "test", max: 50, label: "Test" }, { name: "exam", max: 50, label: "Exam" }] }] }));
  };

  const removeSubject = (course: string, idx: number) => {
    updateCourse(course, (cfg) => recalc({ ...cfg, subjects: cfg.subjects.filter((_: any, i: number) => i !== idx) }));
  };

  const renameSubject = (course: string, idx: number, name: string) => {
    updateCourse(course, (cfg) => recalc({ ...cfg, subjects: cfg.subjects.map((s: any, i: number) => i === idx ? { ...s, name } : s) }));
  };

  const addComponent = (course: string, subjIdx: number) => {
    updateCourse(course, (cfg) => recalc({ ...cfg, subjects: cfg.subjects.map((s: any, i: number) => {
      if (i !== subjIdx) return s;
      const parts = s.components || [];
      const num = parts.length + 1;
      return { ...s, components: [...parts, { name: `component${num}`, max: 10, label: `Part ${num}` }] };
    }) }));
  };

  const removeComponent = (course: string, subjIdx: number, compIdx: number) => {
    updateCourse(course, (cfg) => recalc({ ...cfg, subjects: cfg.subjects.map((s: any, i: number) => {
      if (i !== subjIdx) return s;
      return { ...s, components: s.components.filter((_: any, j: number) => j !== compIdx) };
    }) }));
  };

  const setComponent = (course: string, subjIdx: number, compIdx: number, key: "name" | "label" | "max", value: any) => {
    updateCourse(course, (cfg) => recalc({ ...cfg, subjects: cfg.subjects.map((s: any, i: number) => {
      if (i !== subjIdx) return s;
      return { ...s, components: s.components.map((c: any, j: number) => j === compIdx ? { ...c, [key]: value } : c) };
    }) }));
  };

  const save = async (course: string) => {
    setSaving(true);
    try {
      const config = drafts[course];
      const res = await fetch("/api/admin/class-config", {
        method: "PUT",
        headers: getAuthHeaders(),
        body: JSON.stringify({ course, config }),
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error || "Failed");
      setMsg((m) => ({ ...m, [course]: "Saved — tutors, calculators and charts now use this pattern." }));
      setTimeout(() => setMsg((m) => ({ ...m, [course]: "" })), 2500);
    } catch (e: any) {
      alert(e.message);
    } finally { setSaving(false); }
  };

  const reset = async (course: string) => {
    try {
      const secret = getAuthSecret();
      const res = await fetch(`/api/admin/class-config?course=${encodeURIComponent(course)}`, { method: "DELETE", headers: getAuthHeaders() });
      if (!res.ok) throw new Error("Failed");
      load();
    } catch (e: any) { alert(e.message); }
  };

  return (
    <div style={{ background: "#fff", border: "1px solid #e5e7eb", borderRadius: "12px", padding: "16px", marginBottom: "16px" }}>
      <h3 style={{ fontSize: "1rem", fontWeight: 700, color: "#0B192C", marginBottom: "6px" }}><Icon name="layerGroup" className="mr-2" />Scoring Patterns (Calculator)</h3>
      <p style={{ fontSize: "0.78rem", color: "#6b7280", marginBottom: "12px" }}>
        Define the subjects and mark weights (parts) for each class. Totals, percentages, grades and
        tutor portal calculations update instantly when you save.
      </p>

      {loading ? (
        <p style={{ color: "#6b7280", fontSize: "0.85rem" }}>Loading patterns…</p>
      ) : (
        <div style={{ display: "grid", gap: "16px" }}>
          {COURSE_NAMES.map((course) => {
            const cfg = drafts[course];
            return (
              <div key={course} style={{ border: "1px solid #e2e8f0", padding: "14px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "8px" }}>
                  <strong style={{ color: "#0B192C", fontSize: "0.95rem" }}>{course}</strong>
                  <span style={{ fontSize: "0.75rem", color: "#64748b" }}>
                    {cfg?.subjects?.length || 0} subjects · max {cfg?.totalMax ?? 0}
                  </span>
                </div>

                {cfg?.subjects?.map((subject: any, si: number) => (
                  <div key={si} style={{ marginTop: "10px", background: "#f9fafb", borderRadius: "8px", padding: "10px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                      <input value={subject.name} onChange={(e) => renameSubject(course, si, e.target.value)} style={{ flex: 1, minWidth: "160px", padding: "6px 8px", border: "1px solid #e5e7eb", borderRadius: "6px", fontSize: "0.82rem", fontWeight: 600 }} />
                      <button onClick={() => addComponent(course, si)} style={{ padding: "4px 8px", background: "#dbeafe", color: "#1e40af", borderRadius: "6px", fontSize: "0.7rem", fontWeight: 600, border: "none" }}>+ Part</button>
                      <button onClick={() => removeSubject(course, si)} style={{ padding: "4px 8px", background: "#fee2e2", color: "#991b1b", borderRadius: "6px", fontSize: "0.7rem", fontWeight: 600, border: "none" }}><Icon name="xmark" className="mr-2" />Subject</button>
                    </div>
                    <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginTop: "8px" }}>
                      {subject.components.map((c: any, ci: number) => (
                        <div key={ci} style={{ display: "flex", alignItems: "center", gap: "4px", background: "#fff", border: "1px solid #e5e7eb", borderRadius: "6px", padding: "4px 6px" }}>
                          <input value={c.label || ""} onChange={(e) => setComponent(course, si, ci, "label", e.target.value)} placeholder="Label" style={{ width: 70, padding: "4px 6px", border: "none", fontSize: "0.75rem" }} />
                          <input value={c.max} type="number" min={1} onChange={(e) => setComponent(course, si, ci, "max", Number(e.target.value))} style={{ width: 56, padding: "4px 6px", border: "1px solid #e5e7eb", borderRadius: 6, fontSize: "0.75rem", textAlign: "center" }} />
                          <span style={{ fontSize: "0.7rem", color: "#6b7280", fontFamily: "monospace", width: 90 }}>{c.name}</span>
                          <button onClick={() => removeComponent(course, si, ci)} style={{ border: "none", background: "transparent", color: "#ef4444", fontWeight: 700, cursor: "pointer" }}><Icon name="xmark" /></button>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}

                <div style={{ display: "flex", gap: "8px", marginTop: "12px", flexWrap: "wrap", alignItems: "center" }}>
                  <button onClick={() => addSubject(course)} style={{ padding: "6px 12px", background: "#f3f4f6", color: "#0B192C", borderRadius: "6px", fontSize: "0.75rem", fontWeight: 600, border: "1px solid #e5e7eb" }}>+ Add Subject</button>
                  <button onClick={() => save(course)} disabled={saving} style={{ padding: "6px 14px", background: "#0B192C", color: "#fff", borderRadius: "6px", fontSize: "0.78rem", fontWeight: 700, border: "none", opacity: saving ? 0.6 : 1 }}>
                    {saving ? "Saving…" : "Save Pattern"}
                  </button>
                  <button onClick={() => { if (confirm(`Reset ${course} to its default pattern?`)) reset(course); }} style={{ padding: "6px 12px", background: "#fff", color: "#ef4444", borderRadius: "6px", fontSize: "0.75rem", fontWeight: 600, border: "1px solid #fecaca" }}>Reset to Default</button>
                  {msg[course] && <span style={{ fontSize: "0.78rem", color: "#166534" }}>✓ {msg[course]}</span>}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}