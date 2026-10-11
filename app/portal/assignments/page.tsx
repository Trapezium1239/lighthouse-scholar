"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { PortalShell } from "@/components/PortalNav";
import { PHONE_KEY, getPortalToken, withToken } from "@/lib/portalSession";
import { Icon } from "@/components/ui/icon";

interface PortalAssignment {
  id: string;
  title: string;
  instructions: string;
  dueDate: string;
  maxScore: number;
  status: "graded" | "submitted" | "pending";
  answer: string;
  submittedAt: string;
  score: number | null;
  feedback: string;
}

const chipStyle = (bg: string, color: string): React.CSSProperties => ({
  fontSize: "0.72rem",
  fontWeight: 700,
  background: bg,
  color,
  padding: "3px 10px",
  borderRadius: 999,
  whiteSpace: "nowrap",
});

export default function PortalAssignments() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [course, setCourse] = useState("");
  const [items, setItems] = useState<PortalAssignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [openId, setOpenId] = useState<string | null>(null);
  const [answer, setAnswer] = useState("");
  const [sending, setSending] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const loadData = async (phone: string) => {
    const res = await fetch(withToken("/api/portal/assignments?phone=" + encodeURIComponent(phone)), { cache: "no-store" });
    if (res.status === 401) { router.replace("/portal/login"); return; }
    if (res.ok) setItems(((await res.json()).assignments || []) as PortalAssignment[]);
  };

  useEffect(() => {
    const phone = localStorage.getItem(PHONE_KEY);
    if (!phone) { router.replace("/portal"); return; }
    (async () => {
      try {
        const res = await fetch("/api/portal/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ phone, token: getPortalToken() }),
          cache: "no-store",
        });
        if (res.status === 401) { router.replace("/portal/login"); return; }
        const j = await res.json().catch(() => null);
        if (j?.student) {
          setName(j.student.name || "");
          setCourse(j.student.course || "");
        }
        await loadData(phone);
      } catch (err) { console.error("PortalAssignments failed to load student", err); }
      finally { setLoading(false); }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router]);
  const toggle = (a: PortalAssignment) => {
    if (openId === a.id) { setOpenId(null); return; }
    setOpenId(a.id);
    setAnswer(a.answer || "");
    setMsg(null);
    setErr(null);
  };

  const submit = async (a: PortalAssignment) => {
    const phone = localStorage.getItem(PHONE_KEY) || "";
    const token = getPortalToken() || "";
    if (answer.trim().length < 2) { setErr("Please type your answer before submitting."); return; }
    setSending(true);
    setErr(null);
    try {
      const res = await fetch("/api/portal/assignments", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
        body: JSON.stringify({ phone, assignmentId: a.id, answer }),
      });
      const j = await res.json().catch(() => ({}));
      if (res.ok) {
        setMsg(j.resubmitted ? "Re-submitted — your teacher will grade the new version." : "Submitted — well done!");
        await loadData(phone);
      } else {
        setErr(j.error || "Could not submit. Try again.");
      }
    } catch { setErr("Network error — try again."); }
    finally { setSending(false); }
  };

  const fmtDate = (iso: string) =>
    iso ? new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" }) : "";
  const fmtDue = (d: string) =>
    d ? new Date(d + (d.length === 10 ? "T00:00:00" : "")).toLocaleDateString(undefined, { dateStyle: "medium" }) : "";
  return (
    <PortalShell current="/portal/assignments" title={<><Icon name="listCheck" className="mr-2" />Assignments</>} subtitle={name ? name + (course ? " — " + course : "") : undefined}>
      {loading && <p style={{ color: "#64748b", textAlign: "center", padding: 24 }}>Loading assignments…</p>}

      {!loading && items.length === 0 && (
        <div style={{ textAlign: "center", padding: "36px 12px", color: "#64748b" }}>
          <p style={{ fontWeight: 600 }}>No assignments for your class yet.</p>
          <p style={{ fontSize: "0.85rem", marginTop: 4 }}>New assignments from your teacher will appear here.</p>
        </div>
      )}

      {msg && <div style={{ padding: "10px 16px", borderRadius: 10, marginBottom: 12, fontSize: "0.85rem", fontWeight: 600, background: "#dcfce7", color: "#166534" }}>{msg}</div>}
      {err && <div style={{ padding: "10px 16px", borderRadius: 10, marginBottom: 12, fontSize: "0.85rem", fontWeight: 600, background: "#fee2e2", color: "#991b1b" }}>{err}</div>}

      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        {items.map((a) => {
          const expanded = openId === a.id;
          return (
            <div key={a.id} style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 12, overflow: "hidden" }}>
              <button onClick={() => toggle(a)}
                style={{ width: "100%", textAlign: "left", background: "none", border: "none", padding: "16px 18px", cursor: "pointer", display: "block" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10, flexWrap: "wrap" }}>
                  <div style={{ fontWeight: 800, color: "#0B192C", fontSize: "0.95rem" }}>{a.title}</div>
                  {a.status === "graded" ? (
                    <span style={chipStyle("#dcfce7", "#166534")}>{"Graded: " + a.score + "/" + a.maxScore}</span>
                  ) : a.status === "submitted" ? (
                    <span style={chipStyle("#fef9c3", "#854d0e")}>Submitted ✓</span>
                  ) : (
                    <span style={chipStyle("#e2e8f0", "#475569")}>To do</span>
                  )}
                </div>
                <div style={{ fontSize: "0.78rem", color: "#94a3b8", marginTop: 4 }}>
                  {a.dueDate ? "Due " + fmtDue(a.dueDate) : "No due date"}
                  {a.status === "graded" ? " · graded" : a.submittedAt ? " · submitted " + fmtDate(a.submittedAt) : ""}
                </div>
              </button>
              {expanded && (
                <div style={{ padding: "0 18px 16px" }}>
                  <div style={{ borderTop: "1px solid #e2e8f0", paddingTop: 12, fontSize: "0.88rem", color: "#334155", whiteSpace: "pre-wrap" }}>
                    {a.instructions}
                  </div>

                  {a.status === "graded" && (
                    <div style={{ marginTop: 12 }}>
                      <span style={{ fontWeight: 800, color: "#166534", background: "#dcfce7", borderRadius: 10, padding: "6px 14px", fontSize: "0.95rem", display: "inline-block" }}>
                        {"Score: " + a.score + "/" + a.maxScore}
                      </span>
                      {a.feedback && (
                        <p style={{ marginTop: 10, fontSize: "0.88rem", color: "#065f46", background: "#ecfdf5", borderRadius: 10, padding: 12 }}><Icon name="comment" className="mr-1" />{a.feedback}</p>
                      )}
                      <p style={{ marginTop: 10, fontSize: "0.85rem", color: "#475569", whiteSpace: "pre-wrap" }}>{a.answer}</p>
                    </div>
                  )}

                  {a.status !== "graded" && (
                    <div style={{ marginTop: 12 }}>
                      {a.submittedAt && (
                        <p style={{ fontSize: "0.8rem", color: "#854d0e", marginBottom: 8 }}>
                          You submitted this on {fmtDate(a.submittedAt)}. You can still edit and re-submit.
                        </p>
                      )}
                      <textarea value={answer} onChange={(e) => { setAnswer(e.target.value); setErr(null); }} rows={6}
                        placeholder="Type your answer here…"
                        style={{ width: "100%", padding: "12px 14px", border: "1.5px solid #e2e8f0", borderRadius: 10, fontSize: "0.9rem", boxSizing: "border-box", resize: "vertical", fontFamily: "inherit" }} />
                      <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 10, flexWrap: "wrap" }}>
                        <button onClick={() => submit(a)} disabled={sending}
                          style={{ padding: "11px 24px", background: "#0B192C", color: "#fff", fontWeight: 800, fontSize: "0.88rem", border: "none", borderRadius: 10, cursor: sending ? "wait" : "pointer", opacity: sending ? 0.7 : 1 }}>
                          {sending ? "Submitting…" : a.submittedAt ? "Re-submit answer" : "Submit answer"}
                        </button>
                        <span style={{ fontSize: "0.75rem", color: "#94a3b8" }}>{answer.trim().length} characters</span>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </PortalShell>
  );
}