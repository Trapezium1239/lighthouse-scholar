"use client";
import { useState, useEffect, useCallback, useMemo, type CSSProperties } from "react";
import { getAuthHeaders } from "@/lib/api";
import { Icon } from "@/components/ui/icon";

interface TranscriptRow {
  id: string;
  serial: string;
  phone: string;
  name: string;
  courseTitle: string;
  class: string;
  year: string;
  cumulative: number;
  grade: string;
  released: boolean;
  releasedAt: string | null;
  subjectCount: number;
}

export function TranscriptsTab() {
  const [rows, setRows] = useState<TranscriptRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null);
  const [statusFilter, setStatusFilter] = useState("");
  const [yearFilter, setYearFilter] = useState("");

  const fetchRows = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/transcripts", { headers: getAuthHeaders(), cache: "no-store" });
      if (res.ok) {
        const j = await res.json();
        const mapped = (j.transcripts || []).map((t: any) => ({
          id: t.phone + "|" + (t.courseTitle || "") + "|" + (t.year || ""),
          serial: t.serial || "",
          phone: t.phone,
          name: t.name,
          courseTitle: t.courseTitle,
          class: t.class,
          year: t.year,
          cumulative: t.cumulative,
          grade: t.grade,
          released: t.released,
          releasedAt: t.releasedAt,
          subjectCount: t.subjects?.length || 0,
        }));
        setRows(mapped);
      }
    } catch (err) { console.error("TranscriptsTab load/mutation failed", err); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchRows(); }, [fetchRows]);

  const action = async (kind: "release" | "revoke", phones?: string[], all?: boolean) => {
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch("/api/admin/transcripts", {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({ action: kind, phones, all }),
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error || "Failed");
      const word = kind === "release" ? "Released" : "Revoked";
      setSelected(new Set());
      setMsg({ text: `${word} transcripts for ${j.changed} student(s)`, ok: true });
      fetchRows();
      setTimeout(() => setMsg(null), 3000);
    } catch (e: any) {
      setMsg({ text: e.message, ok: false });
    } finally { setBusy(false); }
  };

  const toggle = (phone: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(phone)) next.delete(phone);
      else next.add(phone);
      return next;
    });
  };

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return rows.filter((r) => {
      if (statusFilter === "released" && !r.released) return false;
      if (statusFilter === "draft" && r.released) return false;
      if (yearFilter && r.year !== yearFilter) return false;
      if (!q) return true;
      return (
        r.name.toLowerCase().includes(q) ||
        r.phone.includes(q) ||
        (r.serial || "").toLowerCase().includes(q)
      );
    });
  }, [rows, search, statusFilter, yearFilter]);

  // Years present in the data (2023 → 2026), for the session filter.
  const years = Array.from(new Set(rows.map((r) => String(r.year || "")).filter(Boolean))).sort();

  const releasedCount = rows.filter((r) => r.released).length;
  const gradeColor = (g: string) => {
    switch (g) {
      case "A": return { bg: "#dcfce7", text: "#166534" };
      case "B": return { bg: "#dbeafe", text: "#1e40af" };
      case "C": return { bg: "#fef9c3", text: "#854d0e" };
      case "D": return { bg: "#fed7aa", text: "#9a3412" };
      default: return { bg: "#fee2e2", text: "#991b1b" };
    }
  };

  return (
    <div style={{ padding: "24px" }} id="transcripts">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px", flexWrap: "wrap", gap: "12px" }}>
        <h2 style={{ fontSize: "1.3rem", fontWeight: 800, color: "#0B192C" }}><Icon name="scroll" className="mr-2" />Transcripts</h2>
        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          <button
            onClick={() => action("release", undefined, true)}
            disabled={busy}
            style={btnStyle("#15803d")}
          >
            Release All
          </button>
          <button
            onClick={() => action("revoke", undefined, true)}
            disabled={busy}
            style={btnStyle("#b91c1c")}
          >
            Revoke All
          </button>
          <button
            onClick={() => selected.size && action("release", Array.from(selected))}
            disabled={busy || selected.size === 0}
            style={{ ...btnStyle("#0B192C"), opacity: selected.size === 0 ? 0.4 : 1 }}
          >
            Release Selected ({selected.size})
          </button>
        </div>
      </div>

      {msg && (
        <div style={{
          padding: "10px 16px", borderRadius: "10px", marginBottom: "14px", fontSize: "0.85rem", fontWeight: 600,
          background: msg.ok ? "#dcfce7" : "#fee2e2", color: msg.ok ? "#166534" : "#991b1b",
        }}>
          {msg.text}
        </div>
      )}

      <div style={{
        display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(150px,1fr))", gap: 12, marginBottom: 18,
      }}>
        <Stat label="Total Students" value={rows.length} />
        <Stat label="Released" value={releasedCount} color="#166534" bg="#dcfce7" />
        <Stat label="Not Released" value={rows.length - releasedCount} color="#991b1b" bg="#fee2e2" />
      </div>

      <div style={{ display: "flex", gap: "8px", marginBottom: "12px", flexWrap: "wrap" }}>
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search name or phone…"
          style={{ padding: "8px 12px", border: "1.5px solid #e5e7eb", borderRadius: 8, width: 240, fontSize: "0.85rem" }}
        />
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} style={{ padding: "8px 12px", border: "1.5px solid #e5e7eb", borderRadius: 8, fontSize: "0.85rem" }}>
          <option value="">All</option>
          <option value="released">Released</option>
          <option value="draft">Not Released</option>
        </select>
        <select value={yearFilter} onChange={(e) => setYearFilter(e.target.value)} style={{ padding: "8px 12px", border: "1.5px solid #e5e7eb", borderRadius: 8, fontSize: "0.85rem" }}>
          <option value="">All years</option>
          {years.map((y) => (
            <option key={y} value={y}>{y}</option>
          ))}
        </select>
      </div>

      <div style={{ background: "#fff", border: "1px solid #e5e7eb", borderRadius: 12, overflow: "hidden" }}>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.82rem" }}>
            <thead>
              <tr style={{ background: "#f9fafb" }}>
                <th style={{ ...thStyle, width: 36 }}>
                  <input type="checkbox" checked={selected.size === filtered.length && filtered.length > 0} onChange={() => {
                    if (selected.size === filtered.length) setSelected(new Set());
                    else setSelected(new Set(filtered.map((r) => r.phone)));
                  }} />
                </th>
                <th style={thStyle}>Student</th>
                <th style={thStyle}>Serial</th>
                <th style={thStyle}>Course</th>
                <th style={thStyle}>Session</th>
                <th style={thStyle}>Subjects</th>
                <th style={{ ...thStyle, textAlign: "right" }}>Cumulative</th>
                <th style={{ ...thStyle, textAlign: "center" }}>Grade</th>
                <th style={{ ...thStyle, textAlign: "center" }}>Status</th>
                <th style={{ ...thStyle, textAlign: "center" }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={10} style={{ padding: 24, textAlign: "center", color: "#6b7280" }}>Loading…</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={10} style={{ padding: 24, textAlign: "center", color: "#6b7280" }}>No students match.</td></tr>
              ) : filtered.map((r) => {
                const gc = gradeColor(r.grade);
                const isSelected = selected.has(r.phone);
                return (
                  <tr key={r.id} style={{ borderTop: "1px solid #f3f4f6", background: isSelected ? "#f8fafc" : "#fff" }}>
                    <td style={{ padding: "10px 12px" }}>
                      <input type="checkbox" checked={isSelected} onChange={() => toggle(r.phone)} />
                    </td>
                    <td style={{ padding: "10px 12px" }}>
                      <div style={{ fontWeight: 700, color: "#0B192C" }}>{r.name}</div>
                      <div style={{ fontSize: "0.72rem", color: "#6b7280", fontFamily: "monospace" }}>{r.phone}</div>
                    </td>
                    <td style={{ padding: "10px 12px", fontFamily: "monospace", fontWeight: 700, color: "#0B192C" }}>{r.serial || "—"}</td>
                    <td style={{ padding: "10px 12px" }}>{r.class || r.courseTitle}</td>
                    <td style={{ padding: "10px 12px", color: "#64748b" }}>{r.year}</td>
                    <td style={{ padding: "10px 12px", textAlign: "center", color: "#64748b" }}>{r.subjectCount}</td>
                    <td style={{ padding: "10px 12px", textAlign: "right", fontWeight: 800, color: "#0B192C" }}>{r.cumulative}%</td>
                    <td style={{ padding: "10px 12px", textAlign: "center" }}>
                      <span style={{ display: "inline-block", minWidth: 28, padding: "2px 8px", borderRadius: 999, fontSize: "0.72rem", fontWeight: 800, background: gc.bg, color: gc.text }}>{r.grade}</span>
                    </td>
                    <td style={{ padding: "10px 12px", textAlign: "center" }}>
                      {r.released ? (
                        <span style={{ padding: "3px 10px", borderRadius: 999, fontSize: "0.68rem", fontWeight: 700, background: "#dcfce7", color: "#166534" }}>Released</span>
                      ) : (
                        <span style={{ padding: "3px 10px", borderRadius: 999, fontSize: "0.68rem", fontWeight: 700, background: "#fef3c7", color: "#92400e" }}>Draft</span>
                      )}
                    </td>
                    <td style={{ padding: "10px 12px", textAlign: "center" }}>
                      <button
                        onClick={() => action(r.released ? "revoke" : "release", [r.phone])}
                        disabled={busy}
                        style={{
                          padding: "5px 12px", borderRadius: 6, fontSize: "0.72rem", fontWeight: 700, border: "none", cursor: "pointer",
                          background: r.released ? "#fee2e2" : "#dcfce7", color: r.released ? "#991b1b" : "#166534",
                        }}
                      >
                        {r.released ? "Revoke" : "Release"}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value, color = "#0B192C", bg = "#f9fafb" }: { label: string; value: number; color?: string; bg?: string }) {
  return (
    <div style={{ background: bg, borderRadius: 12, padding: 14, border: "1px solid #e5e7eb" }}>
      <div style={{ fontSize: "0.68rem", color: color, fontWeight: 700, textTransform: "uppercase", marginBottom: 2 }}>{label}</div>
      <div style={{ fontSize: "1.4rem", fontWeight: 800, color }}>{value}</div>
    </div>
  );
}

const btnStyle = (bg: string) => ({
  padding: "8px 14px", background: bg, color: "#fff", borderRadius: 8, fontWeight: 700, fontSize: "0.8rem", border: "none", cursor: "pointer",
});
const thStyle: CSSProperties = { padding: "10px 12px", textAlign: "left", fontSize: "0.68rem", fontWeight: 700, color: "#6b7280", textTransform: "uppercase" };
