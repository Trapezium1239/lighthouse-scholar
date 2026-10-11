"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { PortalNav } from "@/components/PortalNav";
import { PHONE_KEY, getPortalToken } from "@/lib/portalSession";
import { Icon } from "@/components/ui/icon";

const MAT_KEY = "course_materials";

interface Student {
  name?: string;
  course?: string;
  intake?: string;
  phone?: string;
}

export default function PortalMaterials() {
  const router = useRouter();
  const [phone, setPhone] = useState<string | null>(null);
  const [student, setStudent] = useState<Student | null>(null);
  const [materials, setMaterials] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [course, setCourse] = useState("Basic Class");

  useEffect(() => {
    const p = localStorage.getItem(PHONE_KEY);
    if (!p) {
      router.replace("/portal");
      return;
    }
    setPhone(p);

    // Fetch student profile
    fetch("/api/portal/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone: p, token: getPortalToken() }),
      cache: "no-store",
    })
      .then((r) => {
        if (r.status === 401) {
          router.replace("/portal/login");
          return null;
        }
        return r.ok ? r.json() : null;
      })
      .then((j) => {
        if (j?.student) {
          setStudent(j.student);
          setCourse(j.student.course || "Basic Class");
        }
      })
      .catch((err) => { console.error("PortalMaterials failed", err); });

    // Fetch course materials (token-scoped for this student; falls back to public list)
    fetch(`/api/portal/materials?phone=${encodeURIComponent(p)}&token=${encodeURIComponent(getPortalToken() || "")}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (j?.materials) setMaterials(j.materials);
        else {
          return fetch("/api/course-materials", { cache: "no-store" })
            .then((r) => (r.ok ? r.json() : null))
            .then((k) => {
              if (k?.materials) setMaterials(k.materials);
            });
        }
      })
      .catch((err) => { console.error("PortalMaterials failed", err); });

    setLoading(false);
  }, [router]);

  const signOut = () => {
    localStorage.removeItem(PHONE_KEY);
    router.push("/portal");
  };

  const courseMaterials = materials.filter(
    (m) => !m.course || m.course === course || m.course === "All"
  );

  return (
    <>
      <Header />
      <main style={{ minHeight: "100vh", background: "#f8fafc" }}>
        {/* Header */}
        <div style={{
          background: "#0B192C",
          padding: "40px 20px",
          color: "#fff",
        }}>
          <div style={{ maxWidth: 800, margin: "0 auto" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
              <div>
                <Link href="/portal/dashboard" style={{ display: "inline-flex", alignItems: "center", gap: 6, color: "#94a3b8", fontSize: "0.8rem", textDecoration: "none", marginBottom: 12 }}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="15 18 9 12 15 6"/></svg>
                  Dashboard
                </Link>
                <h1 style={{ fontSize: "1.6rem", fontWeight: 800, margin: 0 }}><Icon name="bookOpen" className="mr-2" />Materials</h1>
                {student?.name && <p style={{ color: "#94a3b8", margin: "6px 0 0" }}>{student.name} — {student.course}</p>}
              </div>
              <button onClick={signOut} style={{
                padding: "8px 18px", borderRadius: 10, background: "rgba(239,68,68,0.9)",
                color: "#fff", fontWeight: 700, border: "none", cursor: "pointer", fontSize: "0.8rem",
              }}>Sign Out</button>
            </div>
          </div>
        </div>

        <div style={{ maxWidth: 800, margin: "0 auto", padding: "24px 20px" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20, flexWrap: "wrap", gap: 12 }}>
            <h2 style={{ fontSize: "1.1rem", fontWeight: 700, color: "#0B192C", margin: 0 }}>
              {course} — Study Materials
            </h2>
            <Link href="/resources" style={{
              padding: "10px 18px", borderRadius: 10, background: "#0B192C", color: "#fff",
              fontWeight: 600, fontSize: "0.85rem", textDecoration: "none",
            }}>Browse All Resources</Link>
          </div>

          {loading && <p style={{ color: "#94a3b8", padding: "40px 0", textAlign: "center" }}>Loading materials…</p>}

          {!loading && courseMaterials.length === 0 && (
            <div style={{ textAlign: "center", padding: "48px 0", color: "#94a3b8" }}>
              <p style={{ fontSize: "1rem" }}>No materials published yet for {course}.</p>
              <p style={{ fontSize: "0.85rem" }}>Check back soon, or browse the general resources.</p>
            </div>
          )}

          <div style={{ display: "grid", gap: 10 }}>
            {courseMaterials.map((m: any, i: number) => (
              <a
                key={i}
                href={m.link || `/resources/${m.slug || ""}`}
                target={m.link ? "_blank" : undefined}
                rel={m.link ? "noopener" : undefined}
                style={{
                  display: "flex", alignItems: "center", gap: 14, padding: "16px 18px",
                  background: "#fff", border: "1px solid #e2e8f0", borderRadius: 12,
                  textDecoration: "none", transition: "box-shadow 0.15s",
                }}
              >
                <div style={{
                  width: 40, height: 40, borderRadius: 10, background: "#f0f4ff", color: "#0B192C",
                  display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
                }}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/>
                  </svg>
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: "0.92rem", fontWeight: 600, color: "#0B192C" }}>{m.name || m.title}</div>
                  <div style={{ fontSize: "0.8rem", color: "#64748b", marginTop: 2 }}>{m.description || (m as any).type}</div>
                  {(m.videoLink || m.audioLink) && (
                    <div style={{ display: "flex", gap: 8, marginTop: 6, flexWrap: "wrap" }}>
                      {m.videoLink && (
                        <a href={m.videoLink} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()} style={{ fontSize: "0.72rem", fontWeight: 700, color: "#dc2626", background: "#fee2e2", padding: "3px 10px", borderRadius: 999, textDecoration: "none" }}><Icon name="video" className="mr-1" />Video</a>
                      )}
                      {m.audioLink && (
                        <a href={m.audioLink} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()} style={{ fontSize: "0.72rem", fontWeight: 700, color: "#4338ca", background: "#e0e7ff", padding: "3px 10px", borderRadius: 999, textDecoration: "none" }}><Icon name="music" className="mr-1" />Audio</a>
                      )}
                    </div>
                  )}
                </div>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="2" style={{ flexShrink: 0 }}>
                  <line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>
                </svg>
              </a>
            ))}
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
