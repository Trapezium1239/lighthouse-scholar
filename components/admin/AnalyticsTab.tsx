"use client";
import { getAuthSecret } from '@/lib/api';
import { Icon } from "@/components/ui/icon";
import { useState, useEffect, useCallback } from "react";

interface ChartSeries {
  labels: string[];
  data: number[];
}

type Range = "7d" | "30d" | "90d";

export function AnalyticsTab() {
  const [range, setRange] = useState<Range>("30d");
  const [charts, setCharts] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const fetchStats = useCallback(async () => {
    setLoading(true);
    try {
      const secret = getAuthSecret();
      const res = await fetch("/api/admin/stats", { headers: { Authorization: `Bearer ${secret}` }, cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setCharts(data.charts || {});
      }
    } catch (err) { console.error("AnalyticsTab load/mutation failed", err); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchStats(); const i = setInterval(fetchStats, 60000); return () => clearInterval(i); }, [fetchStats]);

  const registrations: ChartSeries = charts?.registrations?.[range] || charts?.registrations?.["30d"] || { labels: [], data: [] };
  const revenue: ChartSeries = charts?.revenue || { labels: [], data: [] };
  const codeUsage: ChartSeries = charts?.codeUsage || { labels: [], data: [] };
  const tutors: ChartSeries = charts?.tutors || { labels: [], data: [] };

  const toCSV = (): string => {
    const rows: string[][] = [];
    const add = (title: string, s: ChartSeries) => {
      rows.push([title], ["Label", "Value"]);
      s.labels.forEach((l, i) => rows.push([l, String(s.data[i] ?? 0)]));
      rows.push([]);
    };
    add("Registrations", registrations);
    add("Revenue (est.)", revenue);
    add("Code Usage", codeUsage);
    add("Tutors", tutors);
    return rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
  };

  const download = (content: string, mime: string, ext: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `analytics-${new Date().toISOString().slice(0, 10)}.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div style={{ padding: "24px" }}>
      <h2 style={{ fontSize: "1.3rem", fontWeight: 800, color: "#0B192C", marginBottom: "16px" }}><Icon name="chartLine" className="mr-2" />Analytics Dashboard</h2>
      <div style={{ display: "flex", gap: "8px", marginBottom: "16px", flexWrap: "wrap", alignItems: "center" }}>
        <div style={{ display: "flex", gap: "8px" }}>
          {(["7d", "30d", "90d"] as Range[]).map(r => (
            <button key={r} onClick={() => setRange(r)} style={{ padding: "6px 14px", borderRadius: "8px", background: range === r ? "#0B192C" : "#f3f4f6", color: range === r ? "#fff" : "#374151", border: "none", fontWeight: 600, fontSize: "0.8rem" }}>{r}</button>
          ))}
        </div>
        <span style={{ fontSize: "0.7rem", color: "#94a3b8" }}>Live data from Redis — refreshes every 60s</span>
      </div>

      {loading && charts === null ? (
        <div style={{ padding: "48px", textAlign: "center", color: "#6b7280" }}>Loading real analytics…</div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(400px, 1fr))", gap: "16px" }}>
          <ChartCard title={`Registrations (last ${range.replace("d", "")} days)`} data={registrations} color="#0B192C" />
          <ChartCard title="Revenue (est., 4 weeks)" data={revenue} color="#16a34a" currency />
          <ChartCard title="Code Usage" data={codeUsage} color="#f59e0b" />
          <ChartCard title="Tutor Pipeline" data={tutors} color="#3b82f6" />
        </div>
      )}

      <div style={{ marginTop: "24px" }}>
        <div style={{ display: "flex", gap: "8px" }}>
          <button onClick={() => download(toCSV(), "text/csv", "csv")} style={{ padding: "8px 16px", background: "#0B192C", color: "#fff", borderRadius: "8px", fontWeight: 600, border: "none" }}>Export CSV</button>
          <button onClick={() => download(JSON.stringify(charts, null, 2), "application/json", "json")} style={{ padding: "8px 16px", background: "#f3f4f6", color: "#374151", borderRadius: "8px", fontWeight: 600, border: "1px solid #e5e7eb" }}>Export JSON</button>
        </div>
      </div>
    </div>
  );
}

function ChartCard({ title, data, color, currency = false }: { title: string; data: ChartSeries; color: string; currency?: boolean }) {
  const empty = !data || !data.data || data.data.length === 0 || data.data.every(v => v === 0);
  const max = Math.max(...(data.data || []), 1);
  return (
    <div style={{ background: "#fff", border: "1px solid #e5e7eb", borderRadius: "12px", padding: "16px" }}>
      <h3 style={{ fontSize: "1rem", fontWeight: 700, color: "#0B192C", marginBottom: "12px" }}>{title}</h3>
      {empty ? (
        <div style={{ height: 200, display: "flex", alignItems: "center", justifyContent: "center", color: "#6b7280", fontSize: "0.85rem" }}>No data yet</div>
      ) : (
        <div style={{ height: "200px", display: "flex", alignItems: "end", justifyContent: "space-around", paddingBottom: "20px" }}>
          {data.data.map((v: number, i: number) => (
            <div key={i} style={{ display: "flex", flexDirection: "column", alignItems: "center", flex: 1 }}>
              <div style={{
                width: "40px",
                height: `${Math.round((v / max) * 180)}px`,
                background: color,
                borderRadius: "4px 4px 0 0",
                transition: "height 0.3s",
                minHeight: v > 0 ? 4 : 2,
              }} />
              <span style={{ fontSize: "0.65rem", color: "#6b7280", marginTop: "8px", textAlign: "center", width: "60px" }}>{data.labels?.[i]}</span>
              <span style={{ fontSize: "0.75rem", fontWeight: 700, color: "#0B192C", marginTop: "4px" }}>{currency ? `₦${(v as number).toLocaleString()}` : (v as number).toLocaleString()}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}