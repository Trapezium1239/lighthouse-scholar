"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useSecretAuth } from "@/lib/useSecretAuth";
import { Icon } from "@/components/ui/icon";
import { Center } from "@/components/tutor/dashboard/shared";
import { ScoreEntry } from "@/components/tutor/dashboard/ScoreEntry";
import { Charts } from "@/components/tutor/dashboard/Charts";
import { Attendance } from "@/components/tutor/dashboard/Attendance";

const TABS = [
  { id: "scores", label: "Enter & auto-calc scores", icon: "pen" },
  { id: "charts", label: "Improvement charts", icon: "chartLine" },
  { id: "attendance", label: "Attendance", icon: "calendar" },
  { id: "typing-game", label: "Typing Game", icon: "keyboard" },
] as const;

export default function TutorDashboard() {
  const { isTutor, isAdmin, isSuper, tutorName, secret, superSecret, hydrated, logoutAll } = useSecretAuth();
  const router = useRouter();
  const [tab, setTab] = useState<"scores" | "charts" | "attendance" | "typing-game">("scores");
  const [auth, setAuth] = useState<string | null>(null);
  const [role, setRole] = useState<"tutor" | "staff">("tutor");

  useEffect(() => {
    if (isTutor && tutorName) { setAuth(tutorName); setRole("tutor"); }
    else if (isSuper && superSecret) { setAuth(superSecret); setRole("staff"); }
    else if (isAdmin && secret) { setAuth(secret); setRole("staff"); }
    else { setAuth(null); }
  }, [isTutor, isAdmin, isSuper, tutorName, secret, superSecret]);

  if (!hydrated) return <Center>Checking your access…</Center>;
  if (!auth) {
    return (
      <Center>
        <h1 style={{ fontSize: "1.2rem", fontWeight: 800, color: "#0B192C" }}>Tutor / Staff Portal</h1>
        <p style={{ color: "#6b7280", marginTop: 8 }}>Please open the chat bubble (bottom-right) and enter your staff name or access code to continue.</p>
      </Center>
    );
  }

  return (
    <div style={{ background: "#f4f6f9", minHeight: "100vh", paddingBottom: 40 }}>
      <header style={{ background: "#0B192C", color: "#fff", padding: "18px 24px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12, maxWidth: 1200, margin: "0 auto" }}>
          <div>
            <h1 style={{ fontSize: "1.15rem", fontWeight: 800 }}>Tutor Dashboard</h1>
            <p style={{ fontSize: "0.78rem", color: "#9fb3c8", marginTop: 2 }}>
              {role === "tutor" ? `Signed in as tutor: ${tutorName}` : "Signed in as admin / super admin (full access to all classes)"}
            </p>
          </div>
          <button onClick={() => { logoutAll(); router.push("/tutor"); }} style={{ padding: "8px 14px", background: "rgba(255,255,255,0.12)", color: "#fff", borderRadius: 8, border: "none", fontSize: "0.8rem", fontWeight: 700, cursor: "pointer" }}>Sign out</button>
        </div>
        <div style={{ maxWidth: 1200, margin: "14px auto 0", display: "flex", gap: 8, flexWrap: "wrap" }}>
          {TABS.map((t) => (
            <button key={t.id} onClick={() => setTab(t.id)}
              style={{ padding: "8px 16px", borderRadius: 8, border: "none", cursor: "pointer", fontSize: "0.82rem", fontWeight: 700, background: tab === t.id ? "#fff" : "rgba(255,255,255,0.12)", color: tab === t.id ? "#0B192C" : "#fff" }}>
              <Icon name={t.icon} className="mr-1" />{t.label}
            </button>
          ))}
        </div>
      </header>

      <main style={{ maxWidth: 1200, margin: "0 auto", padding: "24px 20px" }}>
        {tab === "scores" && <ScoreEntry auth={auth} />}
        {tab === "charts" && <Charts auth={auth} />}
        {tab === "attendance" && <Attendance auth={auth} />}
        {tab === "typing-game" && <iframe src="/typing-game" style={{ width: "100%", height: "90vh", border: "none", borderRadius: "12px", boxShadow: "0 4px 24px rgba(0,0,0,0.1)" }} />}
      </main>
    </div>
  );
}
