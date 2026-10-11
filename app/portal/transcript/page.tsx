"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { PortalNav } from "@/components/PortalNav";
import { PHONE_KEY, withToken, clearPortalSession } from "@/lib/portalSession";
import { Icon } from "@/components/ui/icon";

export default function PortalTranscriptPage() {
  const router = useRouter();
  const [phone, setPhone] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    let p: string | null = null;
    try { p = localStorage.getItem(PHONE_KEY); } catch (err) { console.warn("PortalTranscriptPage failed to read phone", err); }
    if (!p) {
      router.replace("/portal");
      return;
    }
    setPhone(p);
    fetch(withToken(`/api/portal/transcript?phone=${encodeURIComponent(p)}`), { cache: "no-store" })
      .then(async (res) => {
        const j = await res.json();
        if (res.status === 401) {
          router.replace("/portal");
          throw new Error("Session expired. Please sign in again.");
        }
        if (!res.ok) throw new Error(j.error || "Could not load transcript");
        return j;
      })
      .then((j) => setData(j))
      .catch((e: any) => setError(e.message || "Could not load transcript."))
      .finally(() => setLoading(false));
  }, [router]);

  function signOut() {
    try { clearPortalSession(); } catch (err) { console.warn("PortalTranscriptPage failed to clear session", err); }
    router.replace("/portal");
  }

  return (
    <>
      <style>{`
        @media print {
          body { background: #fff !important; }
          header, footer, nav, .no-print { display: none !important; }
          #transcript-print {
            box-shadow: none !important;
            border: none !important;
            border-radius: 0 !important;
          }
          #transcript-print * {
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
          main { padding: 0 !important; background: #fff !important; }
        }
      `}</style>
      <Header />
      <main style={{ minHeight: "100vh", background: "#f1f5f9" }}>
        {loading && (
          <div style={{ textAlign: "center", padding: "80px 20px", color: "#6b7280" }}>Loading your transcript…</div>
        )}

        {error && (
          <div style={{ maxWidth: 520, margin: "0 auto", padding: "60px 20px" }}>
            <div style={{ background: "#fff", border: "1px solid #e5e7eb", borderRadius: 14, padding: 28, textAlign: "center" }}>
              <p style={{ color: "#b45309", marginBottom: 12 }}>{error}</p>
              <Link href="/portal/dashboard" style={{ color: "#0B192C", fontWeight: 700, textDecoration: "underline" }}>Back to dashboard</Link>
            </div>
          </div>
        )}

        {!loading && !error && data && (
          <div style={{ maxWidth: 820, margin: "0 auto", padding: "24px 16px 64px" }}>
            {/* Action bar */}
            <div className="no-print" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12, flexWrap: "wrap", gap: 10 }}>
              <Link href="/portal/dashboard" style={{ display: "inline-flex", alignItems: "center", gap: 6, color: "#0B192C", fontSize: "0.85rem", fontWeight: 600, textDecoration: "none" }}>
                <span aria-hidden>←</span> Back to dashboard
              </Link>
              <div style={{ display: "flex", gap: 8 }}>
                {data.released && (
                  <button
                    onClick={() => window.print()}
                    style={{ padding: "10px 20px", background: "#0B192C", color: "#fff", borderRadius: 10, fontWeight: 700, fontSize: "0.85rem", border: "none", cursor: "pointer" }}
                  >
                    <Icon name="download" className="mr-1" />Download PDF
                  </button>
                )}
                <button
                  onClick={signOut}
                  style={{ padding: "10px 20px", background: "#dc2626", color: "#fff", borderRadius: 10, fontWeight: 700, fontSize: "0.85rem", border: "none", cursor: "pointer" }}
                >
                  Sign Out
                </button>
              </div>
            </div>
            <div className="no-print" style={{ marginBottom: 16 }}>
              <PortalNav current="/portal/transcript" />
            </div>

            {!data.released ? (
              <div style={{ background: "#fff", border: "1px solid #e5e7eb", borderRadius: 14, padding: 48, textAlign: "center", boxShadow: "0 8px 30px rgba(0,0,0,0.06)" }}>
                <div style={{ fontSize: "2.4rem", marginBottom: 12 }}><Icon name="lock" /></div>
                <h1 style={{ fontSize: "1.3rem", fontWeight: 800, color: "#0B192C", margin: "0 0 8px" }}>Transcript Not Yet Released</h1>
                <p style={{ color: "#64748b", fontSize: "0.9rem", maxWidth: 420, margin: "0 auto" }}>
                  Your official transcript for <strong>{data.courseTitle}</strong> is still being processed.
                  Once your result has been reviewed and released, it will appear here for you to view and download.
                </p>
              </div>
            ) : (
              <TranscriptDocument transcript={data.transcript} />
            )}

            <p className="no-print" style={{ textAlign: "center", color: "#94a3b8", fontSize: "0.75rem", marginTop: 18 }}>
              For PDF, click &quot;Download PDF&quot; and choose &quot;Save as PDF&quot; in the print dialog.
            </p>
          </div>
        )}
      </main>
      <Footer />
    </>
  );
}

function TranscriptDocument({ transcript }: { transcript: any }) {
  const gc = gradeColor(transcript.grade);
  return (
    <div id="transcript-print" style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 14, boxShadow: "0 12px 40px rgba(0,0,0,0.12)", overflow: "hidden" }}>
      {/* Gold header rule */}
      <div style={{ height: 6, background: "#0B192C" }} />

      {/* Header */}
      <div style={{ padding: "28px 40px 18px", textAlign: "center", borderBottom: "3px double #0B192C" }}>
        <div style={{ fontSize: "1.6rem", fontWeight: 900, letterSpacing: "0.06em", color: "#0B192C" }}>
          LIGHTHOUSE INTEL ACADEMY
        </div>
        <div style={{ fontSize: "0.8rem", color: "#C9A227", fontStyle: "italic", marginTop: 4, letterSpacing: "0.04em" }}>
          “Transforming the world, one byte at a time”
        </div>
        <div style={{ fontSize: "0.85rem", fontWeight: 800, letterSpacing: "0.35em", color: "#0B192C", marginTop: 10 }}>
          O F F I C I A L &nbsp; T R A N S C R I P T
        </div>
      </div>

      {/* Student info */}
      <div style={{ padding: "18px 40px 6px", display: "grid", gridTemplateColumns: "1fr 1fr", gap: "6px 24px", fontSize: "0.85rem" }}>
        <InfoRow label="NAME" value={transcript.name} />
        {transcript.serial ? <InfoRow label="SERIAL NO" value={transcript.serial} /> : null}
        <InfoRow label="YEAR" value={transcript.year} />
        <InfoRow label="CLASS" value={transcript.class} />
        {transcript.position ? <InfoRow label="POSITION" value={String(transcript.position)} /> : null}
        <InfoRow label="COURSE TITLE" value={transcript.courseTitle} />
      </div>

      {/* Course sections */}
      <div style={{ padding: "14px 40px 10px" }}>
        {transcript.subjects.map((subject: any, i: number) => (
          <CourseSection key={i} subject={subject} />
        ))}

        {/* Typing + Cumulative */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginTop: 14 }}>
          <div style={{ border: "1px solid #0B192C", borderRadius: 8, overflow: "hidden" }}>
            <div style={{ background: "#0B192C", color: "#fff", textAlign: "center", padding: "7px 0", fontSize: "0.78rem", fontWeight: 800, letterSpacing: "0.08em" }}>
              TYPING
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", textAlign: "center", padding: "10px 0" }}>
              <div>
                <div style={{ fontSize: "0.68rem", color: "#64748b", fontWeight: 700 }}>SPEED</div>
                <div style={{ fontSize: "1rem", fontWeight: 800, color: "#0B192C" }}>{transcript.typingSpeed || "—"}</div>
              </div>
              <div style={{ borderLeft: "1px solid #e2e8f0" }}>
                <div style={{ fontSize: "0.68rem", color: "#64748b", fontWeight: 700 }}>ACCURACY</div>
                <div style={{ fontSize: "1rem", fontWeight: 800, color: "#0B192C" }}>{transcript.typingAccuracy || "—"}</div>
              </div>
            </div>
          </div>

          <div style={{ border: "1px solid #C9A227", borderRadius: 8, overflow: "hidden" }}>
            <div style={{ background: "#C9A227", color: "#0B192C", textAlign: "center", padding: "7px 0", fontSize: "0.78rem", fontWeight: 800, letterSpacing: "0.08em" }}>
              TOTAL CUMULATIVE
            </div>
            <div style={{ textAlign: "center", padding: "10px 0" }}>
              <div style={{ fontSize: "1.3rem", fontWeight: 900, color: "#0B192C" }}>{transcript.cumulative}%</div>
              <span style={{ display: "inline-block", marginTop: 4, minWidth: 30, padding: "2px 12px", borderRadius: 999, fontSize: "0.78rem", fontWeight: 800, background: gc.bg, color: gc.text }}>
                Grade {transcript.grade}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div style={{ padding: "14px 40px 26px", borderTop: "3px double #0B192C", marginTop: 8, textAlign: "center" }}>
        <div style={{ fontSize: "0.85rem", fontWeight: 800, color: "#0B192C", letterSpacing: "0.08em" }}>LIGHTHOUSE INTEL ACADEMY</div>
        <div style={{ fontSize: "0.72rem", color: "#C9A227", fontStyle: "italic", marginTop: 2 }}>
          “Transforming the world, one byte at a time”
        </div>
        <div style={{ fontSize: "0.68rem", color: "#94a3b8", marginTop: 8 }}>
          This transcript was issued electronically and is valid only for the student named above.
        </div>
      </div>
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ display: "flex", gap: 8, alignItems: "baseline" }}>
      <span style={{ fontWeight: 800, color: "#0B192C", minWidth: 92 }}>{label}:</span>
      <span style={{ fontWeight: 600, color: "#334155", textTransform: "uppercase", letterSpacing: "0.02em" }}>{value}</span>
    </div>
  );
}

function CourseSection({ subject }: { subject: any }) {
  return (
    <div style={{ marginTop: 14 }}>
      <div style={{ borderBottom: "2px solid #0B192C", paddingBottom: 4, marginBottom: 8 }}>
        <div style={{ fontSize: "0.85rem", fontWeight: 900, color: "#0B192C", letterSpacing: "0.05em" }}>
          COURSE TITLE: {subject.label}
        </div>
      </div>
      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.8rem" }}>
        <thead>
          <tr>
            {subject.groups.map((g: any, i: number) => (
              <th key={i} style={{ border: "1px solid #cbd5e1", background: "#0B192C", color: "#fff", padding: "6px 8px", textAlign: "center", fontSize: "0.72rem", fontWeight: 700 }}>
                {g.label}
              </th>
            ))}
            <th style={{ border: "1px solid #cbd5e1", background: "#0B192C", color: "#C9A227", padding: "6px 8px", textAlign: "center", fontSize: "0.72rem", fontWeight: 800 }}>
              PERCENTAGE
            </th>
          </tr>
        </thead>
        <tbody>
          <tr>
            {subject.groups.map((g: any, i: number) => (
              <td key={i} style={{ border: "1px solid #cbd5e1", padding: "7px 8px", textAlign: "center", fontWeight: 700, color: "#0B192C" }}>
                {g.earned} <span style={{ color: "#94a3b8", fontWeight: 500 }}>/{g.max}</span>
              </td>
            ))}
            <td style={{ border: "1px solid #cbd5e1", padding: "7px 8px", textAlign: "center", fontWeight: 900, color: subject.percentage >= 50 ? "#15803d" : "#b91c1c" }}>
              {subject.percentage}%
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

function gradeColor(grade: string) {
  switch (grade) {
    case "A": return { bg: "#dcfce7", text: "#166534" };
    case "B": return { bg: "#dbeafe", text: "#1e40af" };
    case "C": return { bg: "#fef9c3", text: "#854d0e" };
    case "D": return { bg: "#fed7aa", text: "#9a3412" };
    default: return { bg: "#fee2e2", text: "#991b1b" };
  }
}
