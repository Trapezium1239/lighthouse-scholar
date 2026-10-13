"use client";

import { useEffect, useState, useCallback } from "react";
import { Icon } from "@/components/ui/icon";
import { Card, NoAssignment } from "./shared";

interface AttendanceStudent {
  phone: string;
  firstName: string;
  surname: string;
  attendanceRate: number;
  presentDays: number;
  totalDays: number;
  dateMarked?: boolean;
}

interface AttendanceData {
  noAssignment?: boolean;
  students: AttendanceStudent[];
}

export function Attendance({ auth }: { auth: string }) {
  const [data, setData] = useState<AttendanceData | null>(null);
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [marks, setMarks] = useState<Record<string, boolean>>({});
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch(`/api/tutor/attendance?date=${date}`, { headers: { Authorization: `Bearer ${auth}` }, cache: "no-store" });
    if (res.ok) {
      const j: AttendanceData = await res.json();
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
    } catch (e) { alert(e instanceof Error ? e.message : "Failed"); }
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
            {data.students.map((s) => {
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
