"use client";
import { useState, useMemo } from "react";
import Link from "next/link";
import resourcesData from "@/data/resources.json";

const ICONS: Record<string, JSX.Element> = {
  monitor: <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>,
  "file-text": <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>,
  globe: <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>,
  cpu: <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/><line x1="9" y1="1" x2="9" y2="4"/><line x1="15" y1="1" x2="15" y2="4"/><line x1="9" y1="20" x2="9" y2="23"/><line x1="15" y1="20" x2="15" y2="23"/><line x1="20" y1="9" x2="23" y2="9"/><line x1="20" y1="14" x2="23" y2="14"/><line x1="1" y1="9" x2="4" y2="9"/><line x1="1" y1="14" x2="4" y2="14"/></svg>,
  "bar-chart": <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="20" x2="12" y2="10"/><line x1="18" y1="20" x2="18" y2="4"/><line x1="6" y1="20" x2="6" y2="16"/></svg>,
  "file-check": <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><path d="M9 15l2 2 4-4"/></svg>,
};

const DIFFICULTY_COLORS: Record<string, { bg: string; text: string }> = {
  Beginner: { bg: "#dcfce7", text: "#166534" },
  Intermediate: { bg: "#dbeafe", text: "#1e40af" },
  Advanced: { bg: "#fef3c7", text: "#92400e" },
};

export default function ResourcesPage() {
  const [search, setSearch] = useState("");
  const [expandedCat, setExpandedCat] = useState<string | null>(null);
  const categories = (resourcesData as any).categories || [];

  const filtered = useMemo(() => {
    if (!search.trim()) return categories;
    const q = search.toLowerCase();
    return categories
      .map((cat: any) => ({
        ...cat,
        materials: cat.materials.filter(
          (m: any) =>
            m.title.toLowerCase().includes(q) ||
            m.description.toLowerCase().includes(q) ||
            cat.title.toLowerCase().includes(q)
        ),
      }))
      .filter((cat: any) => cat.materials.length > 0);
  }, [search, categories]);

  const totalMaterials = categories.reduce((sum: number, c: any) => sum + c.materials.length, 0);

  return (
    <main style={{ minHeight: "100vh", background: "#f8fafc" }}>
      {/* Hero */}
      <section style={{ background: "linear-gradient(135deg, #0B192C 0%, #1e3a5f 100%)", padding: "60px 20px 48px", textAlign: "center" }}>
        <div style={{ maxWidth: 640, margin: "0 auto" }}>
          <div style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", width: 56, height: 56, borderRadius: 16, background: "rgba(255,255,255,0.1)", marginBottom: 16 }}>
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>
          </div>
          <h1 style={{ fontSize: "2rem", fontWeight: 800, color: "#fff", margin: 0 }}>Learning Resources</h1>
          <p style={{ color: "#94a3b8", marginTop: 8, fontSize: "0.95rem" }}>{totalMaterials} materials across {categories.length} topics</p>
        </div>
      </section>

      <div style={{ maxWidth: 900, margin: "0 auto", padding: "0 20px" }}>
        {/* Search */}
        <div style={{ marginTop: -24, marginBottom: 32, position: "relative" }}>
          <div style={{ position: "absolute", left: 16, top: "50%", transform: "translateY(-50%)", color: "#9ca3af" }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          </div>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search materials..."
            style={{
              width: "100%", padding: "14px 16px 14px 44px", fontSize: "0.95rem",
              border: "1px solid #e2e8f0", borderRadius: 14, boxShadow: "0 4px 20px rgba(0,0,0,0.08)",
              outline: "none", background: "#fff", boxSizing: "border-box",
            }}
          />
        </div>

        {/* Categories */}
        {filtered.length === 0 && (
          <div style={{ textAlign: "center", padding: "48px 0", color: "#94a3b8" }}>
            <p style={{ fontSize: "1.1rem" }}>No materials found for &ldquo;{search}&rdquo;</p>
          </div>
        )}

        {filtered.map((cat: any) => (
          <div key={cat.id} style={{ marginBottom: 28 }}>
            {/* Category Header */}
            <button
              onClick={() => setExpandedCat(expandedCat === cat.id ? null : cat.id)}
              style={{
                width: "100%", display: "flex", alignItems: "center", gap: 14,
                padding: "18px 20px", background: "#fff", border: "1px solid #e2e8f0",
                borderRadius: 14, cursor: "pointer", textAlign: "left",
                boxShadow: "0 1px 4px rgba(0,0,0,0.04)",
              }}
            >
              <div style={{ color: "#0B192C", flexShrink: 0 }}>{ICONS[cat.icon] || ICONS.monitor}</div>
              <div style={{ flex: 1 }}>
                <h2 style={{ fontSize: "1.05rem", fontWeight: 700, color: "#0B192C", margin: 0 }}>{cat.title}</h2>
                <p style={{ fontSize: "0.8rem", color: "#94a3b8", margin: "2px 0 0" }}>{cat.description}</p>
              </div>
              <span style={{ fontSize: "0.75rem", color: "#94a3b8", background: "#f1f5f9", padding: "4px 10px", borderRadius: 8, fontWeight: 600 }}>{cat.materials.length}</span>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="2" style={{ transform: expandedCat === cat.id ? "rotate(180deg)" : "rotate(0deg)", transition: "transform 0.2s", flexShrink: 0 }}><polyline points="6 9 12 15 18 9"/></svg>
            </button>

            {/* Materials List */}
            {expandedCat === cat.id && (
              <div style={{ marginTop: 8, display: "grid", gap: 8 }}>
                {cat.materials.map((mat: any) => {
                  const diff = DIFFICULTY_COLORS[mat.difficulty] || DIFFICULTY_COLORS.Beginner;
                  return (
                    <Link
                      key={mat.slug}
                      href={`/resources/${mat.slug}`}
                      style={{
                        display: "flex", alignItems: "center", gap: 14,
                        padding: "14px 18px", background: "#fff", border: "1px solid #f1f5f9",
                        borderRadius: 12, textDecoration: "none", transition: "all 0.15s",
                        boxShadow: "0 1px 3px rgba(0,0,0,0.03)",
                      }}
                      onMouseEnter={(e) => { e.currentTarget.style.borderColor = "#0B192C"; e.currentTarget.style.boxShadow = "0 2px 8px rgba(0,0,0,0.08)"; }}
                      onMouseLeave={(e) => { e.currentTarget.style.borderColor = "#f1f5f9"; e.currentTarget.style.boxShadow = "0 1px 3px rgba(0,0,0,0.03)"; }}
                    >
                      <div style={{ flex: 1 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                          <span style={{ fontSize: "0.9rem", fontWeight: 600, color: "#0B192C" }}>{mat.title}</span>
                          <span style={{ fontSize: "0.65rem", fontWeight: 700, padding: "2px 8px", borderRadius: 6, background: diff.bg, color: diff.text }}>{mat.difficulty}</span>
                        </div>
                        <p style={{ fontSize: "0.8rem", color: "#64748b", margin: "3px 0 0" }}>{mat.description}</p>
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: 6, color: "#94a3b8", fontSize: "0.75rem", flexShrink: 0 }}>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                        {mat.readTime}
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Footer spacer */}
      <div style={{ height: 80 }} />
    </main>
  );
}
