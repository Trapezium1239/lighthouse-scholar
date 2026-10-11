"use client";
import { useState, useEffect } from "react";
import { useSecretAuth } from "@/lib/useSecretAuth.tsx";
import { RosterPaymentTab } from "@/components/admin/RosterPaymentTab";
import { AttendanceTrackerTab } from "@/components/admin/AttendanceTrackerTab";
import { ScoreSheetTab } from "@/components/admin/ScoreSheetTab";
import { Icon } from "@/components/ui/icon";

const DRIVE_FOLDER = "https://drive.google.com/drive/folders/1LnfiyKLC-vF0r18NYKVZdfyzeFvxSrTm";

export default function TutorPage() {
  const { isSuper, isTutor, tutorName, loginAsTutor, logoutAll } = useSecretAuth();
  const [nameInput, setNameInput] = useState("");
  const [checking, setChecking] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [msgOk, setMsgOk] = useState(true);
  const [course, setCourse] = useState("Basic Class");
  const [assignedCourses, setAssignedCourses] = useState<string[]>([]);
  const [courseLoading, setCourseLoading] = useState(false);
  const [week, setWeek] = useState("Week 1");
  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [videoLink, setVideoLink] = useState("");
  const [audioLink, setAudioLink] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadsPaused, setUploadsPaused] = useState(false);
  const [tab, setTab] = useState<"materials" | "roster" | "tracker" | "scoresheet">("materials");

  // Respect the tutorUpload feature flag (admin can pause uploads without the backend).
  useEffect(() => {
    fetch("/api/system-status", { cache: "no-store" })
      .then((r) => r.json())
      .then((j) => {
        setUploadsPaused(j.features?.tutorUpload === false);
      })
      .catch((err) => { console.error("TutorPage failed", err); });
  }, []);

  useEffect(() => {
    if (isTutor && tutorName) {
      setMsg(`✅ Signed in as tutor — ${tutorName}. You can upload materials.`);
      setMsgOk(true);
      // Scope uploads to this tutor's assigned class(es).
      setCourseLoading(true);
      fetch("/api/tutor/scores", { headers: { Authorization: `Bearer ${tutorName}` }, cache: "no-store" })
        .then((r) => r.json())
        .then((j) => {
          const courses = Array.isArray(j.courses) ? j.courses.filter((c: string) => c) : [];
          setAssignedCourses(courses);
          if (courses.length > 0) setCourse(courses[0]);
        })
        .finally(() => setCourseLoading(false));
    }
  }, [isTutor, tutorName]);

  async function signInAsTutor() {
    const name = nameInput.trim();
    if (!name) { setMsg("Type your tutor name first."); setMsgOk(false); return; }
    setChecking(true);
    setMsg("Checking name…");
    setMsgOk(false);
    try {
      const res = await fetch("/api/auth/check", { headers: { Authorization: `Bearer ${name}` }, cache: "no-store" });
      const j = await res.json();
      if (j.role !== "none" && res.ok) {
        loginAsTutor(name);
        setMsg(`✅ Signed in — ${name}, you can upload materials.`);
        setMsgOk(true);
        setNameInput("");
      } else if (res.ok) {
        setMsg(`"${name}" is not a recognised staff/tutor name (case-sensitive). Contact the school to be added.`);
        setMsgOk(false);
      } else {
        setMsg("Something went wrong. Try again.");
        setMsgOk(false);
      }
    } catch (err) {
      console.error("TutorPage failed", err);
      setMsg("Network error checking your name. Try again.");
      setMsgOk(false);
    } finally {
      setChecking(false);
    }
  }

  async function handleUpload() {
    if (isTutor && !assignedCourses.includes(course)) {
      setMsg("You can only upload for the class you are assigned to. Ask the admin to assign you a course track if needed."); setMsgOk(false); return;
    }
    if (!file) { setMsg("Choose a file first (pdf/doc/docx/ppt/pptx/txt…)."); setMsgOk(false); return; }
    const ext = (file.name.split(".").pop() || "").toLowerCase();
    const blocked = ["mp4", "mov", "avi", "mkv", "webm", "mp3", "wav", "m4a", "ogg", "flac", "aac", "wma"];
    if (blocked.includes(ext)) { setMsg("Video/audio files not allowed. Only pptx, word, pdf, or text formats. Use video/audio links fields for links."); setMsgOk(false); return; }
    const allowed = ["pdf", "doc", "docx", "ppt", "pptx", "txt", "rtf", "odt", "csv"];
    if (!allowed.includes(ext)) { setMsg("Only allowed: pdf, doc, docx, ppt, pptx, txt, rtf, odt, csv. No videos/audio files."); setMsgOk(false); return; }
    if (file.size > 15 * 1024 * 1024) { setMsg("File too large. Maximum size is 15MB."); setMsgOk(false); return; }
    if (!title.trim()) { setMsg("Enter a Title."); setMsgOk(false); return; }
    const tutor = tutorName || "Super Admin";
    setUploading(true); setMsg("Uploading, please wait…"); setMsgOk(false);
    try {
      const b64 = await new Promise<string>((res, rej) => { const fr = new FileReader(); fr.onload = () => res(String(fr.result)); fr.onerror = rej; fr.readAsDataURL(file); });
      const token = tutorName || "";
      const payload = { tutorName: tutor, course, week, title, description: desc, fileName: file.name, mimeType: file.type, fileBase64: b64, videoLink, audioLink };
      const res = await fetch("/api/materials/upload", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(payload),
      });
      const j = await res.json().catch(() => ({}));
      if (res.ok && j.ok) {
        setMsg(`✅ Uploaded "${j.material?.name}" — it is now live for everyone to view. Open: ${j.material?.link}`); setMsgOk(true);
        setTitle(""); setDesc(""); setVideoLink(""); setAudioLink(""); setFile(null);
      } else {
        setMsg(j.error || "Upload failed."); setMsgOk(false);
      }
    } catch (e: any) { setMsg("Network error: " + (e?.message || e)); setMsgOk(false); }
    setUploading(false);
  }

  const canUpload = (isTutor || isSuper) && !uploadsPaused;

  return (
    <main style={{ maxWidth: 720, margin: "0 auto", padding: "24px 14px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <h1 style={{ fontSize: "1.6rem", fontWeight: 800, color: "#0B192C" }}>Tutor Portal</h1>
        <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
          {(isTutor || isSuper) && (
            <>
              <a href="/tutor/dashboard" style={{ padding: "10px 18px", background: "#0B192C", color: "#fff", borderRadius: 10, fontWeight: 800, textDecoration: "none", fontSize: ".9rem" }}><Icon name="chart" className="mr-1" />Open Dashboard</a>
              <button onClick={() => { logoutAll(); window.location.href = "/"; }} style={{ padding: "10px 18px", background: "#dc2626", color: "#fff", borderRadius: 10, fontWeight: 800, border: "2px solid #dc2626", cursor: "pointer", fontSize: ".9rem", boxShadow: "0 4px 14px rgba(220,38,38,0.4)" }}>Sign Out</button>
            </>
          )}
        </div>
      </div>
      <p style={{ color: "#6b7280", fontSize: ".9rem", marginTop: 4 }}>Recognised tutors upload here and their materials go <strong>live immediately</strong> for everyone to view. Only <strong>pptx, word, pdf, or any text format</strong> — no video/audio files (use links fields for video/audio URLs).</p>

      {/* Staff workspace tabs */}
      {(isTutor || isSuper) && (
        <div style={{ display: "flex", gap: 4, background: "#fff", border: "1.5px solid #e5e7eb", borderRadius: 12, padding: 4, marginTop: 16, overflowX: "auto" }}>
          {([
            ["materials", "Materials", "bookOpen"],
            ["roster",    "Roster & Pay", "clipboard"],
            ["tracker",   "Attendance", "calendar"],
            ["scoresheet","Scores", "chart"],
          ] as const).map(([id, label, icon]) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              style={{ flex: 1, minWidth: 90, padding: "10px 8px", borderRadius: 8, border: "none", background: tab === id ? "#0B192C" : "transparent", color: tab === id ? "#fff" : "#64748b", fontWeight: tab === id ? 700 : 500, fontSize: ".8rem", cursor: "pointer", whiteSpace: "nowrap" }}
            >
              <Icon name={icon} className="mr-1" />{label}
            </button>
          ))}
        </div>
      )}
      {tab === "roster" && (isTutor || isSuper) && <div style={{ marginTop: 16 }}><RosterPaymentTab /></div>}
      {tab === "tracker" && (isTutor || isSuper) && <div style={{ marginTop: 16 }}><AttendanceTrackerTab /></div>}
      {tab === "scoresheet" && (isTutor || isSuper) && <div style={{ marginTop: 16 }}><ScoreSheetTab /></div>}

      {uploadsPaused && (
        <div style={{ marginTop: 16, padding: "16px", background: "#fef3c7", border: "1.5px solid #f59e0b", borderRadius: 12, color: "#92400e", fontWeight: 600 }}>
          ⏸️ Tutor uploads are currently paused by the school. Please check back later.
        </div>
      )}

      {/* Sign-in (name-based) */}
      {tab === "materials" && !canUpload && !uploadsPaused && (
        <div style={{ background: "#fff", border: "1.5px solid #e5e7eb", borderRadius: 16, padding: 16, marginTop: 16 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <label style={{ fontSize: ".82rem", fontWeight: 700, color: "#374151" }}>Your Tutor Name *</label>
            {isSuper && <span style={{ fontSize: ".75rem", color: "#f59e0b", fontWeight: 700 }}>★ Super Admin — bypass roster, can upload</span>}
          </div>
          <div style={{ display: "flex", gap: 8, marginTop: 6 }}>
            <input value={nameInput} onChange={e => setNameInput(e.target.value)} onKeyDown={e => { if (e.key === "Enter") signInAsTutor(); }} placeholder="e.g., Israel" style={{ flex: 1, padding: "10px 12px", border: "1.5px solid #e5e7eb", borderRadius: 10, fontSize: ".9rem" }} />
            <button onClick={signInAsTutor} disabled={checking} style={{ padding: "10px 16px", background: "#0B192C", color: "#fff", borderRadius: 10, fontWeight: 700, opacity: checking ? 0.6 : 1 }}>{checking ? "Checking…" : "Open Upload"}</button>
          </div>
          <div style={{ marginTop: 10, fontSize: ".75rem", color: "#9ca3af", lineHeight: 1.7 }}>
            Your name is the one the school gave you (case-sensitive). If it isn&apos;t recognised, ask the school to add you to the staff roster.
          </div>
          {msg && <div style={{ marginTop: 10, padding: "10px 12px", borderRadius: 10, background: msgOk ? "#dcfce7" : "#fef3c7", color: msgOk ? "#166534" : "#92400e", fontSize: ".85rem" }}>{msg}</div>}
          <div style={{ marginTop: 12, display: "flex", gap: 8 }}>
            <a href={DRIVE_FOLDER} target="_blank" rel="noopener" style={{ fontSize: ".8rem", color: "#0B192C", fontWeight: 700 }}>View Drive Folder →</a>
            <span style={{ fontSize: ".8rem", color: "#9ca3af" }}>Uploaded materials are live for everyone.</span>
          </div>
        </div>
      )}

      {tab === "materials" && canUpload && (
        <>
          {(msg || (isTutor && tutorName)) && <div style={{ marginTop: 12, padding: "10px 12px", borderRadius: 10, background: msgOk ? "#dcfce7" : "#fef3c7", color: msgOk ? "#166534" : "#92400e", fontSize: ".85rem" }}>{msg || `Signed in as ${tutorName}`}</div>}
          {isTutor && !courseLoading && assignedCourses.length === 0 && (
            <div style={{ marginTop: 16, padding: "18px", background: "#fef3c7", border: "1.5px solid #f59e0b", borderRadius: 16, color: "#92400e", fontWeight: 600, lineHeight: 1.6 }}>
              📌 You don&apos;t have a class assigned yet, so uploading is paused for you.
              Ask an administrator to assign your course track (Admin → Tutors) and this area will unlock for your class.
            </div>
          )}
          <div style={{ background: "#fff", border: "1.5px solid #e5e7eb", borderRadius: 16, padding: 16, marginTop: 16 }}>
            <h3 style={{ fontWeight: 800, color: "#0B192C" }}>Upload Material {isTutor && tutorName ? `— ${tutorName}` : ""}</h3>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginTop: 12 }}>
              <label style={{ fontSize: ".82rem", fontWeight: 600 }}>Course *
                {isTutor ? (
                  assignedCourses.length > 1 ? (
                    <select value={course} onChange={e => setCourse(e.target.value)} style={{ width: "100%", marginTop: 4, padding: "10px 12px", border: "1.5px solid #e5e7eb", borderRadius: 10 }}>
                      {assignedCourses.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                  ) : (
                    <span style={{ display: "block", marginTop: 4, padding: "10px 12px", background: "#f3f4f6", border: "1.5px solid #e5e7eb", borderRadius: 10, color: "#0B192C" }}>
                      {courseLoading ? "Loading your class…" : course}
                    </span>
                  )
                ) : (
                  <select value={course} onChange={e => setCourse(e.target.value)} style={{ width: "100%", marginTop: 4, padding: "10px 12px", border: "1.5px solid #e5e7eb", borderRadius: 10 }}><option>Basic Class</option><option>Master Class</option><option>Professional Class</option></select>
                )}
              </label>
              <label style={{ fontSize: ".82rem", fontWeight: 600 }}>Week *<select value={week} onChange={e => setWeek(e.target.value)} style={{ width: "100%", marginTop: 4, padding: "10px 12px", border: "1.5px solid #e5e7eb", borderRadius: 10 }}>{Array.from({ length: 12 }, (_, i) => <option key={i}>Week {i + 1}</option>)}</select></label>
            </div>
            <label style={{ fontSize: ".82rem", fontWeight: 600, display: "block", marginTop: 12 }}>Title *<input value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g., Intro to HTML — Week 3" style={{ width: "100%", marginTop: 4, padding: "10px 12px", border: "1.5px solid #e5e7eb", borderRadius: 10 }} /></label>
            <label style={{ fontSize: ".82rem", fontWeight: 600, display: "block", marginTop: 12 }}>Description<textarea value={desc} onChange={e => setDesc(e.target.value)} rows={3} placeholder="Learning objectives…" style={{ width: "100%", marginTop: 4, padding: "10px 12px", border: "1.5px solid #e5e7eb", borderRadius: 10 }} /></label>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginTop: 12 }}>
              <label style={{ fontSize: ".82rem", fontWeight: 600 }}>Video Link (optional)<input value={videoLink} onChange={e => setVideoLink(e.target.value)} placeholder="https://youtube.com/..." style={{ width: "100%", marginTop: 4, padding: "10px 12px", border: "1.5px solid #e5e7eb", borderRadius: 10 }} /></label>
              <label style={{ fontSize: ".82rem", fontWeight: 600 }}>Audio Link (optional)<input value={audioLink} onChange={e => setAudioLink(e.target.value)} placeholder="https://...mp3" style={{ width: "100%", marginTop: 4, padding: "10px 12px", border: "1.5px solid #e5e7eb", borderRadius: 10 }} /></label>
            </div>
            <label style={{ fontSize: ".82rem", fontWeight: 600, display: "block", marginTop: 12 }}>File * — pdf/doc/docx/ppt/pptx/txt… (no video/audio)<input type="file" accept=".pdf,.doc,.docx,.ppt,.pptx,.txt,.rtf,.odt,.csv" onChange={e => setFile(e.target.files?.[0] || null)} style={{ width: "100%", marginTop: 4, padding: "8px", border: "1.5px solid #e5e7eb", borderRadius: 10 }} />{file && <span style={{ fontSize: ".75rem", color: "#16a34a" }}>✓ {file.name} — {(file.size / 1024).toFixed(0)} KB ready to upload</span>}</label>
            <button onClick={handleUpload} disabled={uploading} style={{ marginTop: 14, width: "100%", padding: "12px", background: "#0B192C", color: "#fff", borderRadius: 10, fontWeight: 800, opacity: uploading ? 0.6 : 1 }}>{uploading ? "Uploading…" : "Upload Material → It Goes Live"}</button>
            <p style={{ fontSize: ".75rem", color: "#9ca3af", marginTop: 6 }}>Blocked: mp4, mov, avi, mkv, webm, mp3, wav, m4a… Use links fields for those.</p>
          </div>
        </>
      )}
    </main>
  );
}