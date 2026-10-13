"use client";
import { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { useSecretAuth } from "@/lib/useSecretAuth.tsx";
import { OverviewTab } from "@/components/admin/OverviewTab";
import { CodesTab } from "@/components/admin/CodesTab";
import { TutorsTab } from "@/components/admin/TutorsTab";
import { CoursesTab } from "@/components/admin/CoursesTab";
import { InstructorsTab } from "@/components/admin/InstructorsTab";
import { ReviewsTab } from "@/components/admin/ReviewsTab";
import { MediaTab } from "@/components/admin/MediaTab";
import { ContentTab } from "@/components/admin/ContentTab";
import { AlertsTab } from "@/components/admin/AlertsTab";
import { AnalyticsTab } from "@/components/admin/AnalyticsTab";
import { SystemLogTab } from "@/components/admin/SystemLogTab";
import { SettingsTab } from "@/components/admin/SettingsTab";
import { RosterPaymentTab } from "@/components/admin/RosterPaymentTab";
import { AttendanceTrackerTab } from "@/components/admin/AttendanceTrackerTab";
import { ScoreSheetTab } from "@/components/admin/ScoreSheetTab";
import { TranscriptsTab } from "@/components/admin/TranscriptsTab";
import { MaterialsTab } from "@/components/admin/MaterialsTab";
import { ContactsTab } from "@/components/admin/ContactsTab";
import { AssignmentsTab } from "@/components/admin/AssignmentsTab";
import { CertificatesTab } from "@/components/admin/CertificatesTab";
import { FormsTab } from "@/components/admin/FormsTab";
import { ShowcaseTab } from "@/components/admin/ShowcaseTab";
import { Footer } from "@/components/Footer";
import { Icon, type IconName } from "@/components/ui/icon";
import { CollapsibleSidebar, type SidebarGroup } from "@/components/ui/CollapsibleSidebar";

// useSearchParams() must be inside a component wrapped in <Suspense>.
// We split the page so the outer wrapper renders a Suspense boundary around
// the inner AdminContent component that calls useSearchParams().
export default function AdminPage() {
  return (
    <Suspense fallback={
      <main style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#f1f5f9" }}>
        <p style={{ color: "#6b7280" }}>Loading…</p>
      </main>
    }>
      <AdminContent />
    </Suspense>
  );
}

function AdminContent() {
  const { isAdmin, isSuper, hydrated, openLogin, logoutAll } = useSecretAuth();
  const searchParams = useSearchParams();
  const [activeTab, setActiveTab] = useState<string>(() => {
    const tabParam = searchParams.get("tab");
    if (tabParam && [...tabs].some((t) => t.id === tabParam)) return tabParam;
    return "overview";
  });

  // Keep the URL in sync whenever the active tab changes (bookmark / back button / share).
  useEffect(() => {
    const next = new URLSearchParams(window.location.search);
    next.set("tab", activeTab);
    const url = window.location.pathname + "?" + next.toString();
    window.history.replaceState({}, "", url);
  }, [activeTab]);

  if (!hydrated) {
    return (
      <main style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#f1f5f9" }}>
        <p style={{ color: "#6b7280" }}>Loading…</p>
      </main>
    );
  }

  if (!isAdmin && !isSuper) {
    return (
      <main style={{ maxWidth: 600, margin: "0 auto", padding: "3rem 14px", textAlign: "center" }}>
        <h1 style={{ fontSize: "1.6rem", fontWeight: 800, color: "#0B192C" }}>Admin Dashboard</h1>
        <p style={{ color: "#6b7280", marginTop: 8 }}>This area is for admin / super admin only.</p>
        <button
          onClick={openLogin}
          style={{ display: "inline-block", marginTop: 16, padding: "10px 16px", background: "#0B192C", color: "#fff", borderRadius: 10, fontWeight: 700, border: "none", cursor: "pointer" }}
        >
          <Icon name="unlock" className="mr-1" /> Unlock Access
        </button>
      </main>
    );
  }

  // Super admins see every tab; admins see all except super-only tabs.

  const tabs: { id: string; label: string; icon: IconName; group: string; superOnly?: boolean }[] = [
    // Daily records — the heart of the dashboard
    { id: "overview", label: "Overview", icon: "house", group: "Records" },
    { id: "roster", label: "Roster & Payment", icon: "clipboard", group: "Records" },
    { id: "tracker", label: "Attendance", icon: "calendar", group: "Records" },
    { id: "scoresheet", label: "Scores", icon: "chart", group: "Records" },
    { id: "forms", label: "Forms", icon: "file", group: "Records" },
    { id: "assignments", label: "Assignments", icon: "listCheck", group: "Records" },
    { id: "transcripts", label: "Transcripts", icon: "scroll", group: "Records" },
    { id: "certificates", label: "Certificates", icon: "graduationCap", superOnly: true, group: "Records" },
    // People & access
    { id: "tutors", label: "Tutors", icon: "userTie", group: "People" },
    { id: "codes", label: "Codes", icon: "key", superOnly: true, group: "People" },
    { id: "contacts", label: "Messages", icon: "envelope", group: "People" },
    // Website content
    { id: "materials", label: "Materials", icon: "bookOpen", group: "Website" },
    { id: "courses", label: "Courses", icon: "bullseye", superOnly: true, group: "Website" },
    { id: "showcase", label: "Showcase", icon: "star", group: "Website" },
    { id: "pages", label: "Pages", icon: "file", superOnly: true, group: "Website" },
    { id: "reviews", label: "Reviews", icon: "star", group: "Website" },
    { id: "media", label: "Media", icon: "image", superOnly: true, group: "Website" },
    { id: "instructors", label: "Team", icon: "userTie", superOnly: true, group: "Website" },
    // System
    { id: "alerts", label: "Alerts", icon: "bell", group: "System" },
    { id: "analytics", label: "Analytics", icon: "chartLine", group: "System" },
    { id: "log", label: "Log", icon: "file", superOnly: true, group: "System" },
    { id: "settings", label: "Settings", icon: "gear", superOnly: true, group: "System" },
  ];

  const groups: { id: string; label: string }[] = [
    { id: "Records", label: "Records" },
    { id: "People", label: "People" },
    { id: "Website", label: "Website" },
    { id: "System", label: "System" },
  ];

  const tabsToShow = tabs.filter((t) => !t.superOnly || isSuper);

  const quickActions: { label: string; icon: IconName; onClick: () => void }[] = [
    { label: "Enter Scores", icon: "chart", onClick: () => setActiveTab("scoresheet") },
    { label: "Record Payments", icon: "sackDollar", onClick: () => setActiveTab("roster") },
    { label: "Mark Attendance", icon: "calendar", onClick: () => setActiveTab("tracker") },
  ];

  const renderTab = () => {
    switch (activeTab) {
      case "overview": return <OverviewTab isSuper={isSuper} onNavigate={setActiveTab} />;
      case "tutors": return <TutorsTab isSuper={isSuper} />;
      case "roster": return <RosterPaymentTab />;
      case "tracker": return <AttendanceTrackerTab />;
      case "scoresheet": return <ScoreSheetTab />;
      case "forms": return <FormsTab />;
      case "assignments": return <AssignmentsTab />;
      case "transcripts": return <TranscriptsTab />;
      case "certificates": return <CertificatesTab isSuper={isSuper} />;
      case "showcase": return <ShowcaseTab />;
      case "materials": return <MaterialsTab />;
      case "contacts": return <ContactsTab />;
      case "courses": return <CoursesTab isSuper={isSuper} />;
      case "instructors": return <InstructorsTab isSuper={isSuper} />;
      case "pages": return <ContentTab isSuper={isSuper} />;
      case "reviews": return <ReviewsTab isSuper={isSuper} />;
      case "media": return <MediaTab isSuper={isSuper} />;
      case "alerts": return <AlertsTab isSuper={isSuper} />;
      case "analytics": return <AnalyticsTab />;
      case "log": return isSuper ? <SystemLogTab /> : <OverviewTab isSuper={false} onNavigate={setActiveTab} />;
      case "settings": return isSuper ? <SettingsTab isSuper={isSuper} /> : <OverviewTab isSuper={false} onNavigate={setActiveTab} />;
      default: return <OverviewTab isSuper={isSuper} onNavigate={setActiveTab} />;
    }
  };


  const handleLogout = () => {
    logoutAll();
    window.location.href = "/";
  };

  const sidebarGroups: SidebarGroup[] = groups
    .map((g) => ({
      label: g.label,
      items: tabsToShow
        .filter((t) => t.group === g.id)
        .map((t) => ({ id: t.id, label: t.label, icon: t.icon })),
    }))
    .filter((g) => g.items.length > 0);

  return (
    <>
      <CollapsibleSidebar
        title="Admin"
        subtitle={isSuper ? "Super Admin" : "Admin"}
        groups={sidebarGroups}
        active={activeTab}
        onSelect={setActiveTab}
        storageKey="admin-sidebar"
        footer={
          <div className="space-y-2">
            <div className="px-1 text-[11px] text-white/60">
              Signed in as <strong className="text-white">{isSuper ? "Super Admin" : "Admin"}</strong>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="w-full rounded-lg bg-red-600 px-3 py-2 text-sm font-bold text-white transition-colors hover:bg-red-500"
            >
              Sign Out
            </button>
          </div>
        }
      >
        <div className="min-h-screen bg-[#f1f5f9]">
          <div className="mx-auto max-w-[1400px] px-4 py-5">
            {/* Top Bar */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px", flexWrap: "wrap", gap: "12px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                <h1 style={{ fontSize: "1.5rem", fontWeight: 800, color: "#0B192C", margin: 0 }}>Dashboard</h1>
                <span style={{
                  background: isSuper ? "#d97706" : "#0B192C",
                  color: "#fff",
                  padding: "4px 14px",
                  borderRadius: "999px",
                  fontSize: "0.65rem",
                  fontWeight: 800,
                  letterSpacing: "0.08em",
                  textTransform: "uppercase",
                }}>
                  {isSuper ? <><Icon name="star" className="mr-1" />Super Admin</> : "Admin"}
                </span>
              </div>
            </div>

            {/* Quick Actions — the 3 daily record actions, always one tap away */}
            <div style={{ display: "flex", gap: "8px", marginBottom: "20px", flexWrap: "wrap" }}>
              {quickActions.map((a, i) => (
                <button
                  key={i}
                  onClick={a.onClick}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                    padding: "8px 16px",
                    borderRadius: "8px",
                    border: "1px solid #e2e8f0",
                    background: "#fff",
                    color: "#0B192C",
                    fontWeight: 600,
                    fontSize: "0.8rem",
                    cursor: "pointer",
                    transition: "all 0.15s",
                  }}
                  onMouseEnter={(e) => { e.currentTarget.style.background = "#0B192C"; e.currentTarget.style.color = "#fff"; e.currentTarget.style.borderColor = "#0B192C"; }}
                  onMouseLeave={(e) => { e.currentTarget.style.background = "#fff"; e.currentTarget.style.color = "#0B192C"; e.currentTarget.style.borderColor = "#e2e8f0"; }}
                >
                  <Icon name={a.icon} /> {a.label}
                </button>
              ))}
            </div>

            {/* Tab Content */}
            <div style={{
              background: "#fff",
              border: "1px solid #e2e8f0",
              borderRadius: "12px",
              overflow: "hidden",
            }}>
              {renderTab()}
            </div>
          </div>
        </div>
      </CollapsibleSidebar>
      <Footer />
    </>
  );
}
