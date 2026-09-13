"use client";
import { useState, useEffect } from "react";
import { useSecretAuth } from "@/lib/useSecretAuth.tsx";
import { OverviewTab } from "@/components/admin/OverviewTab";
import { StudentsTab } from "@/components/admin/StudentsTab";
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
import { CertificatesTab } from "@/components/admin/CertificatesTab";
import { ShowcaseTab } from "@/components/admin/ShowcaseTab";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";

export default function AdminPage() {
  const { isAdmin, isSuper, hydrated, openLogin, logoutAll } = useSecretAuth();
  const [activeTab, setActiveTab] = useState<string>("overview");
  const [viewMode, setViewMode] = useState<"super" | "admin" | "tutor">("super");

  // Deep-link support: /admin?tab=codes opens that tab directly
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tab = params.get("tab");
    if (tab) setActiveTab(tab);
  }, []);

  useEffect(() => {
    if (isSuper) setViewMode("super");
    else if (isAdmin) setViewMode("admin");
  }, [isSuper, isAdmin]);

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
          🔓 Unlock Access
        </button>
      </main>
    );
  }

  const isSuperView = viewMode === "super";

  const tabs = [
    { id: "overview", label: "Overview", icon: "📊" },
    { id: "students", label: "Students", icon: "👥" },
    { id: "codes", label: "Codes", icon: "🔑", superOnly: true },
    { id: "tutors", label: "Tutors", icon: "👨‍🏫" },
    { id: "roster", label: "Roster & Payment", icon: "📋" },
    { id: "tracker", label: "Attendance", icon: "📅" },
    { id: "scoresheet", label: "Scores", icon: "📊" },
    { id: "transcripts", label: "Transcripts", icon: "📜" },
    { id: "certificates", label: "Certificates", icon: "🏅" },
    { id: "showcase", label: "Showcase", icon: "🎨" },
    { id: "materials", label: "Materials", icon: "📚" },
    { id: "contacts", label: "Messages", icon: "📬" },
    { id: "courses", label: "Courses", icon: "📚" },
    { id: "instructors", label: "Instructors", icon: "🧑‍💼" },
    { id: "pages", label: "Pages", icon: "📄" },
    { id: "reviews", label: "Reviews", icon: "⭐" },
    { id: "media", label: "Media", icon: "🖼️" },
    { id: "alerts", label: "Alerts", icon: "🚨" },
    { id: "analytics", label: "Analytics", icon: "📈" },
    { id: "log", label: "System Log", icon: "🛡️", superOnly: true },
    { id: "settings", label: "Settings", icon: "⚙️", superOnly: true },
  ];

  const tabsToShow = tabs.filter((t) => !t.superOnly || isSuperView);

  const quickActions = [
    { label: "Generate Codes", icon: "🔑", onClick: () => setActiveTab("codes"), superOnly: true },
    { label: "View Students", icon: "👥", onClick: () => setActiveTab("students") },
    { label: "Enter Scores", icon: "📊", onClick: () => setActiveTab("scoresheet") },
    { label: "Record Payments", icon: "💰", onClick: () => setActiveTab("roster") },
    { label: "Mark Attendance", icon: "📅", onClick: () => setActiveTab("tracker") },
    { label: "Send Alert", icon: "🚨", onClick: () => setActiveTab("alerts") },
    { label: "View Analytics", icon: "📈", onClick: () => setActiveTab("analytics") },
    { label: "Settings", icon: "⚙️", onClick: () => setActiveTab("settings"), superOnly: true },
  ];

  const renderTab = () => {
    switch (activeTab) {
      case "overview": return <OverviewTab isSuper={isSuperView} onNavigate={setActiveTab} />;
      case "students": return <StudentsTab isSuper={isSuperView} />;
      case "codes": return isSuperView ? <CodesTab /> : <OverviewTab isSuper={false} onNavigate={setActiveTab} />;
      case "tutors": return <TutorsTab isSuper={isSuperView} />;
      case "roster": return <RosterPaymentTab />;
      case "tracker": return <AttendanceTrackerTab />;
      case "scoresheet": return <ScoreSheetTab />;
      case "transcripts": return <TranscriptsTab />;
      case "certificates": return <CertificatesTab isSuper={isSuperView} />;
      case "showcase": return <ShowcaseTab />;
      case "materials": return <MaterialsTab />;
      case "contacts": return <ContactsTab />;
      case "courses": return <CoursesTab isSuper={isSuperView} />;
      case "instructors": return <InstructorsTab isSuper={isSuperView} />;
      case "pages": return <ContentTab isSuper={isSuperView} />;
      case "reviews": return <ReviewsTab isSuper={isSuperView} />;
      case "media": return <MediaTab isSuper={isSuperView} />;
      case "alerts": return <AlertsTab isSuper={isSuperView} />;
      case "analytics": return <AnalyticsTab />;
      case "log": return isSuperView ? <SystemLogTab /> : <OverviewTab isSuper={false} onNavigate={setActiveTab} />;
      case "settings": return isSuperView ? <SettingsTab isSuper={isSuperView} /> : <OverviewTab isSuper={false} onNavigate={setActiveTab} />;
      default: return <OverviewTab isSuper={isSuperView} onNavigate={setActiveTab} />;
    }
  };


  const handleLogout = () => {
    logoutAll();
    window.location.href = "/";
  };

  return (
    <>
      <Header />
      <main style={{ minHeight: "100vh", background: "#f1f5f9" }}>
        <div style={{ maxWidth: "1400px", margin: "0 auto", padding: "20px 16px" }}>
          {/* Top Bar */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px", flexWrap: "wrap", gap: "12px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
              <h1 style={{ fontSize: "1.5rem", fontWeight: 800, color: "#0B192C", margin: 0 }}>Dashboard</h1>
              <span style={{
                background: isSuperView ? "linear-gradient(135deg, #f59e0b, #d97706)" : "linear-gradient(135deg, #0B192C, #1e3a5f)",
                color: "#fff",
                padding: "4px 14px",
                borderRadius: "999px",
                fontSize: "0.65rem",
                fontWeight: 800,
                letterSpacing: "0.08em",
                textTransform: "uppercase",
              }}>
                {isSuperView ? "⭐ Super Admin" : "Admin"}
              </span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
              <span style={{ fontSize: "0.8rem", color: "#64748b" }}>Logged in as <strong style={{ color: "#0B192C" }}>{isSuperView ? "Super Admin" : "Admin"}</strong></span>
              <button onClick={handleLogout} style={{
                padding: "10px 22px",
                borderRadius: "10px",
                border: "2px solid #dc2626",
                background: "linear-gradient(135deg, #ef4444, #b91c1c)",
                color: "#fff",
                fontWeight: 800,
                fontSize: "0.9rem",
                cursor: "pointer",
                boxShadow: "0 4px 14px rgba(220,38,38,0.4)",
              }}>Sign Out</button>
            </div>
          </div>

          {/* Super Admin Mode Switcher */}
          {isSuper && (
            <div style={{
              display: "flex",
              gap: "0",
              background: "#fff",
              borderRadius: "12px",
              padding: "4px",
              marginBottom: "20px",
              border: "2px solid #e2e8f0",
              maxWidth: "fit-content",
            }}>
              {[
                { id: "super", label: "⭐ Super Admin", desc: "Full access" },
                { id: "admin", label: "🛡️ Admin View", desc: "Standard access" },
                { id: "tutor", label: "📚 Tutor View", desc: "Upload materials" },
              ].map((mode) => (
                <button
                  key={mode.id}
                  onClick={() => {
                    if (mode.id === "tutor") {
                      window.location.href = "/tutor";
                    } else {
                      setViewMode(mode.id as "super" | "admin");
                      // Codes tab is super-only: reset to overview when an admin
                      // switches to the limited view so nothing looks broken.
                      if (mode.id === "admin" && activeTab === "codes") setActiveTab("overview");
                    }
                  }}
                  style={{
                    padding: "10px 20px",
                    borderRadius: "8px",
                    border: "none",
                    background: viewMode === mode.id ? "#0B192C" : "transparent",
                    color: viewMode === mode.id ? "#fff" : "#64748b",
                    fontWeight: viewMode === mode.id ? 700 : 500,
                    fontSize: "0.8rem",
                    cursor: "pointer",
                    transition: "all 0.15s",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: "2px",
                  }}
                >
                  <span>{mode.label}</span>
                  <span style={{ fontSize: "0.65rem", opacity: 0.7 }}>{mode.desc}</span>
                </button>
              ))}
            </div>
          )}

          {/* Quick Actions */}
          <div style={{ display: "flex", gap: "8px", marginBottom: "20px", flexWrap: "wrap" }}>
            {quickActions.filter((a) => !a.superOnly || isSuperView).map((a, i) => (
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
                <span>{a.icon}</span> {a.label}
              </button>
            ))}
          </div>

          {/* Tab Bar */}
          <div style={{
            display: "flex",
            gap: "0",
            background: "#fff",
            borderRadius: "12px",
            padding: "4px",
            marginBottom: "20px",
            border: "1px solid #e2e8f0",
            overflowX: "auto",
          }}>
            {tabsToShow.map((t) => (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id)}
                style={{
                  flex: 1,
                  minWidth: "80px",
                  padding: "10px 10px",
                  borderRadius: "8px",
                  border: "none",
                  background: activeTab === t.id ? "#0B192C" : "transparent",
                  color: activeTab === t.id ? "#fff" : "#64748b",
                  fontWeight: activeTab === t.id ? 700 : 500,
                  fontSize: "0.75rem",
                  cursor: "pointer",
                  transition: "all 0.15s",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "4px",
                  whiteSpace: "nowrap",
                }}
              >
                <span style={{ fontSize: "0.9rem" }}>{t.icon}</span> {t.label}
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
      </main>
      <Footer />
    </>
  );
}
