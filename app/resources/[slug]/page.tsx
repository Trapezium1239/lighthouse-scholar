"use client";
import { useParams } from "next/navigation";
import Link from "next/link";
import { useMemo } from "react";
import resourcesData from "@/data/resources.json";

const DIFFICULTY_COLORS: Record<string, { bg: string; text: string }> = {
  Beginner: { bg: "#dcfce7", text: "#166534" },
  Intermediate: { bg: "#dbeafe", text: "#1e40af" },
  Advanced: { bg: "#fef3c7", text: "#92400e" },
};

export default function MaterialPage() {
  const params = useParams();
  const slug = params?.slug as string;

  const material = useMemo(() => {
    const categories = (resourcesData as any).categories || [];
    for (const cat of categories) {
      for (const mat of cat.materials) {
        if (mat.slug === slug) return { ...mat, category: cat };
      }
    }
    return null;
  }, [slug]);

  if (!material) {
    return (
      <main style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#f8fafc" }}>
        <div style={{ textAlign: "center" }}>
          <h1 style={{ fontSize: "1.5rem", fontWeight: 800, color: "#0B192C" }}>Material not found</h1>
          <Link href="/resources" style={{ color: "#2563eb", marginTop: 12, display: "inline-block" }}>Back to Resources</Link>
        </div>
      </main>
    );
  }

  const diff = DIFFICULTY_COLORS[material.difficulty] || DIFFICULTY_COLORS.Beginner;

  return (
    <main style={{ minHeight: "100vh", background: "#f8fafc" }}>
      {/* Header */}
      <div style={{ background: "linear-gradient(135deg, #0B192C 0%, #1e3a5f 100%)", padding: "40px 20px 36px" }}>
        <div style={{ maxWidth: 760, margin: "0 auto" }}>
          <Link href="/resources" style={{ display: "inline-flex", alignItems: "center", gap: 6, color: "#94a3b8", fontSize: "0.8rem", textDecoration: "none", marginBottom: 16 }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="15 18 9 12 15 6"/></svg>
            Resources
          </Link>
          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", marginBottom: 8 }}>
            <h1 style={{ fontSize: "1.6rem", fontWeight: 800, color: "#fff", margin: 0 }}>{material.title}</h1>
            <span style={{ fontSize: "0.65rem", fontWeight: 700, padding: "3px 10px", borderRadius: 6, background: diff.bg, color: diff.text }}>{material.difficulty}</span>
          </div>
          <p style={{ color: "#94a3b8", fontSize: "0.9rem", margin: 0 }}>{material.description}</p>
          <div style={{ display: "flex", alignItems: "center", gap: 16, marginTop: 12, fontSize: "0.75rem", color: "#64748b" }}>
            <span>{material.category.title}</span>
            <span style={{ display: "flex", alignItems: "center", gap: 4 }}>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
              {material.readTime}
            </span>
          </div>
        </div>
      </div>

      {/* Content */}
      <div style={{ maxWidth: 760, margin: "0 auto", padding: "32px 20px 80px" }}>
        {material.sections?.map((section: any, i: number) => (
          <div key={i} style={{ marginBottom: 32 }}>
            <h2 style={{ fontSize: "1.15rem", fontWeight: 700, color: "#0B192C", marginBottom: 10, paddingBottom: 8, borderBottom: "1px solid #e2e8f0" }}>
              {section.heading}
            </h2>
            {section.content && (
              <div style={{ fontSize: "0.92rem", color: "#334155", lineHeight: 1.75, marginBottom: section.bullets ? 8 : 0 }}>
                {section.content}
              </div>
            )}
            {section.bullets && (
              <ul style={{ margin: "8px 0 0", paddingLeft: 20 }}>
                {section.bullets.map((b: string, j: number) => (
                  <li key={j} style={{ fontSize: "0.9rem", color: "#475569", marginBottom: 5, lineHeight: 1.6 }}>{b}</li>
                ))}
              </ul>
            )}
            {section.table && (
              <div style={{ overflowX: "auto", marginTop: 8 }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.85rem" }}>
                  <thead>
                    <tr style={{ background: "#f1f5f9" }}>
                      {section.table.headers?.map((h: string, hi: number) => (
                        <th key={hi} style={{ padding: "8px 12px", textAlign: "left", fontWeight: 700, color: "#475569", borderBottom: "2px solid #e2e8f0" }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {section.table.rows?.map((row: string[], ri: number) => (
                      <tr key={ri} style={{ borderTop: "1px solid #f1f5f9" }}>
                        {row.map((cell: string, ci: number) => (
                          <td key={ci} style={{ padding: "8px 12px", color: "#334155" }}>{cell}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ))}

        {/* Navigation */}
        <div style={{ marginTop: 40, paddingTop: 24, borderTop: "1px solid #e2e8f0", display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
          <Link href="/resources" style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "10px 18px", borderRadius: 10, border: "1px solid #e2e8f0", background: "#fff", color: "#0B192C", fontWeight: 600, fontSize: "0.85rem", textDecoration: "none" }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="15 18 9 12 15 6"/></svg>
            All Resources
          </Link>
        </div>
      </div>
    </main>
  );
}
