"use client";
import { useState, useEffect } from "react";

export function AnalyticsTab() {
  const [range, setRange] = useState("30d");
  const [data, setData] = useState<any>({});

  useEffect(() => {
    // mock data for now
    setData({
      registrations: { labels: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"], data: [12, 19, 8, 22, 15, 28, 18] },
      revenue: { labels: ["Week 1", "Week 2", "Week 3", "Week 4"], data: [150000, 280000, 190000, 320000] },
      codeUsage: { labels: ["Unused", "Used", "Expired"], data: [32, 18, 5] },
      tutors: { labels: ["Pending", "Approved", "Rejected"], data: [3, 12, 1] },
    });
  }, []);

  return (
    <div style={{ padding: "24px" }}>
      <h2 style={{ fontSize: "1.3rem", fontWeight: 800, color: "#0B192C", marginBottom: "16px" }}>📈 Analytics Dashboard</h2>
      <div style={{ display: "flex", gap: "8px", marginBottom: "16px" }}>
        {["7d", "30d", "90d", "custom"].map(r => (
          <button key={r} onClick={() => setRange(r)} style={{ padding: "6px 14px", borderRadius: "8px", background: range === r ? "#0B192C" : "#f3f4f6", color: range === r ? "#fff" : "#374151", border: "none", fontWeight: 600, fontSize: "0.8rem" }}>{r}</button>
        ))}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(400px, 1fr))", gap: "16px" }}>
        <ChartCard title="Registrations (7 days)" data={data.registrations} color="#0B192C" />
        <ChartCard title="Revenue (4 weeks)" data={data.revenue} color="#16a34a" />
        <ChartCard title="Code Usage" data={data.codeUsage} color="#f59e0b" />
        <ChartCard title="Tutor Pipeline" data={data.tutors} color="#3b82f6" />
      </div>

      <div style={{ marginTop: "24px" }}>
        <div style={{ display: "flex", gap: "8px", marginBottom: "12px" }}>
          <button style={{ padding: "8px 16px", background: "#0B192C", color: "#fff", borderRadius: "8px", fontWeight: 600, border: "none" }}>Export CSV</button>
          <button style={{ padding: "8px 16px", background: "#f3f4f6", color: "#374151", borderRadius: "8px", fontWeight: 600, border: "1px solid #e5e7eb" }}>Export JSON</button>
          <button style={{ padding: "8px 16px", background: "#fef3c7", color: "#92400e", borderRadius: "8px", fontWeight: 600, border: "1px solid #fde68a" }}>Sync to Google Sheets</button>
        </div>
      </div>
    </div>
  );
}

function ChartCard({ title, data, color }: { title: string; data: { labels: string[]; data: number[] }; color: string }) {
  return (
    <div style={{ background: "#fff", border: "1px solid #e5e7eb", borderRadius: "12px", padding: "16px" }}>
      <h3 style={{ fontSize: "1rem", fontWeight: 700, color: "#0B192C", marginBottom: "12px" }}>{title}</h3>
      <div style={{ height: "200px", display: "flex", alignItems: "end", justifyContent: "space-around", paddingBottom: "20px" }}>
        {data.data.map((v: number, i: number) => (
          <div key={i} style={{ display: "flex", flexDirection: "column", alignItems: "center", flex: 1 }}>
            <div style={{
              width: "40px",
              height: `${(v / Math.max(...data.data)) * 180}px`,
              background: color,
              borderRadius: "4px 4px 0 0",
              transition: "height 0.3s"
            }} />
            <span style={{ fontSize: "0.65rem", color: "#6b7280", marginTop: "8px", textAlign: "center", width: "60px" }}>{data.labels[i]}</span>
            <span style={{ fontSize: "0.75rem", fontWeight: 700, color: "#0B192C", marginTop: "4px" }}>{v.toLocaleString()}</span>
          </div>
        ))}
      </div>
    </div>
  );
}