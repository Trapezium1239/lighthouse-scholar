"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useSecretAuth } from "@/lib/useSecretAuth";
import { Center } from "@/components/tutor/dashboard/shared";
import { ScoreEntry } from "@/components/tutor/dashboard/ScoreEntry";
import { Charts } from "@/components/tutor/dashboard/Charts";
import { Attendance } from "@/components/tutor/dashboard/Attendance";
import { CollapsibleSidebar, type SidebarItem } from "@/components/ui/CollapsibleSidebar";

const TABS = [
  { id: "scores", label: "Enter & auto-calc scores", icon: "pen" },
  { id: "charts", label: "Improvement charts", icon: "chartLine" },
  { id: "attendance", label: "Attendance", icon: "calendar" },
  { id: "typing-game", label: "Typing Game", icon: "keyboard" },
] as const satisfies readonly SidebarItem[];

type TabId = (typeof TABS)[number]["id"];

export default function TutorDashboard() {
  const { isTutor, isAdmin, isSuper, tutorName, secret, superSecret, hydrated, logoutAll } = useSecretAuth();
  const router = useRouter();
  const [tab, setTab] = useState<TabId>("scores");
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

  const activeLabel = TABS.find((t) => t.id === tab)?.label;

  return (
    <CollapsibleSidebar
      title="Tutor Dashboard"
      subtitle={role === "tutor" ? `Tutor: ${tutorName}` : "Admin / Super Admin"}
      groups={[{ items: [...TABS] }]}
      active={tab}
      onSelect={(id) => setTab(id as TabId)}
      storageKey="tutor-dashboard-sidebar"
      footer={
        <button
          type="button"
          onClick={() => { logoutAll(); router.push("/tutor"); }}
          className="w-full rounded-lg bg-white/10 px-3 py-2 text-sm font-bold text-white transition-colors hover:bg-white/20"
        >
          Sign out
        </button>
      }
    >
      <div className="min-h-screen bg-[#f4f6f9]">
        <div className="mx-auto max-w-[1200px] px-4 py-6 sm:px-6">
          <h1 className="mb-4 text-lg font-extrabold text-[#0B192C]">{activeLabel}</h1>
          {tab === "scores" && <ScoreEntry auth={auth} />}
          {tab === "charts" && <Charts auth={auth} />}
          {tab === "attendance" && <Attendance auth={auth} />}
          {tab === "typing-game" && (
            <iframe
              src="/typing-game"
              title="Typing Game"
              style={{ width: "100%", height: "85vh", border: "none", borderRadius: "12px", boxShadow: "0 4px 24px rgba(0,0,0,0.1)" }}
            />
          )}
        </div>
      </div>
    </CollapsibleSidebar>
  );
}
