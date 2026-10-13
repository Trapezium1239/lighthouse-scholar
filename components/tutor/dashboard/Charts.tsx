"use client";

import { useEffect, useState } from "react";
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Cell,
  LineChart, Line, CartesianGrid, Legend, PieChart, Pie,
} from "recharts";
import { Card, NoAssignment, Stat, gradeCSS } from "./shared";

interface ChartDatum {
  name: string;
  cum: number;
  grade: string;
  average: number;
  count: number;
  date: string;
  rate: number;
}

interface CourseData {
  course: string;
  studentCount: number;
  average: number;
  avgAttendance: number;
  best?: { name: string; cum: number };
  studentSeries: ChartDatum[];
  subjectStats: ChartDatum[];
  gradeBuckets: ChartDatum[];
  attendanceTrend: ChartDatum[];
  attendanceByStudent: ChartDatum[];
}

interface Analytics {
  noAssignment?: boolean;
  courseData?: CourseData[];
}

export function Charts({ auth }: { auth: string }) {
  const [data, setData] = useState<Analytics | null>(null);
  useEffect(() => {
    fetch("/api/tutor/analytics", { headers: { Authorization: `Bearer ${auth}` }, cache: "no-store" })
      .then((r) => r.json()).then(setData).catch((err) => { console.error("TutorDashboard failed", err); });
  }, [auth]);

  if (!data) return <Card title="Loading charts…"><p style={{ color: "#6b7280" }}>Crunching the numbers…</p></Card>;
  if (data.noAssignment) return <NoAssignment />;
  if (!data.courseData?.length) return <Card title="No data"><p style={{ color: "#6b7280" }}>Nothing to chart yet for your class.</p></Card>;

  return (
    <div style={{ display: "grid", gap: 16 }}>
      {data.courseData.map((c) => (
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
                  <Tooltip formatter={(v) => [`${v}%`, "cumulative"]} />
                  <Bar dataKey="cum" radius={[0, 6, 6, 0]}>
                    {c.studentSeries.map((s, i) => (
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
                  <Tooltip formatter={(v) => [`${v}%`, "average"]} />
                  <Bar dataKey="average" fill="#3b82f6" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </Card>

            <Card title="Grade distribution" sub="A–F across your class.">
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie data={c.gradeBuckets} dataKey="count" nameKey="grade" cx="50%" cy="50%" outerRadius={80} label>
                    {c.gradeBuckets.map((g, i) => (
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
                    <Tooltip formatter={(v) => [`${v}%`, "present"]} />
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
                  <Tooltip formatter={(v) => [`${v}%`, "present"]} />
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
