"use client";
import { useState, useEffect, useCallback } from "react";
import { useSecretAuth } from "@/lib/useSecretAuth.tsx";
import { AdminTabs } from "@/components/admin/AdminTabs";
import { OverviewTab } from "@/components/admin/OverviewTab";
import { StudentsTab } from "@/components/admin/StudentsTab";
import { CodesTab } from "@/components/admin/CodesTab";
import { TutorsTab } from "@/components/admin/TutorsTab";
import { ContentTab } from "@/components/admin/ContentTab";
import { AlertsTab } from "@/components/admin/AlertsTab";
import { AnalyticsTab } from "@/components/admin/AnalyticsTab";
import { SettingsTab } from "@/components/admin/SettingsTab";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";

export default function AdminPage() {
  const { isAdmin, isSuper } = useSecretAuth();
  const [activeTab, setActiveTab] = useState<string>("overview");
  const [error, setError] = useState<string | null>(null);

  if (!isAdmin && !isSuper) {
    return (
      <main style={{ maxWidth: 600, margin: "0 auto", padding: "3rem 14px", textAlign: "center" }}>
        <h1 style={{ fontSize: "1.6rem", fontWeight: 800, color: "#0B192C" }}>Admin Dashboard</h1>
        <p style={{ color: "#6b7280", marginTop: 8 }}>This page is for admin/super only. Go to <strong>Team</strong> → bottom chat → type <code>Admin</code> or <code>Superluminous</code> to unlock.</p>
        <a href="/team" style={{ display: "inline-block", marginTop: 16, padding: "10px 16px", background: "#0B192C", color: "#fff", borderRadius: 10, fontWeight: 700 }}>Go to Team → Chat Box</a>
      </main>
    );
  }

  const tabs = [
    { id: "overview", label: "Overview", icon: "📊" },
    { id: "students", label: "Students", icon: "👥" },
    { id: "codes", label: "Codes", icon: "🔑" },
    { id: "tutors", label: "Tutors", icon: "👨‍🏫" },
    { id: "content", label: "Content", icon: "📚" },
    { id: "alerts", label: "Alerts", icon: "🚨" },
    { id: "analytics", label: "Analytics", icon: "📈" },
    { id: "settings", label: "Settings", icon: "⚙️" },
  ];

  const tabsToShow = tabs.filter(t => {
    if (t.id === "codes" && !isSuper) return false;
    return true;
  });

  const renderTab = () => {
    switch (activeTab) {
      case "overview": return <OverviewTab isSuper={isSuper} />;
      case "students": return <StudentsTab isSuper={isSuper} />;
      case "codes": return <CodesTab />;
      case "tutors": return <TutorsTab />;
      case "content": return <ContentTab />;
      case "alerts": return <AlertsTab isSuper={isSuper} />;
      case "analytics": return <AnalyticsTab />;
      case "settings": return <SettingsTab isSuper={isSuper} />;
      default: return <OverviewTab isSuper={isSuper} />;
    }
  };

  return (
    <AdminLayout isAdmin={isAdmin} isSuper={isSuper} onLogout={() => {}}>
      <div style={{ padding: "24px 14px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
          <h1 style={{ fontSize: "1.6rem", fontWeight: 800, color: "#0B192C" }}>Admin Dashboard {isSuper && <span style={{ background: "#fef3c7", color: "#92400e", padding: "2px 8px", borderRadius: "999px", fontSize: "0.7rem", fontWeight: 800, marginLeft: "8px" }}>SUPER</span>}</h1>
          <div style={{ display: "flex", gap: "8px" }}>
            <AdminTabs tabs={tabsToShow} activeTab={activeTab} onChange={setActiveTab} />
          </div>
        </div>

        <div style={{ background: "#fff", border: "1px solid #e5e7eb", borderRadius: "12px", overflow: "hidden" }}>
          {renderTab()}
        </div>
      </div>
    </AdminLayout>
  );
}

// Layout wrapper
function AdminLayout({ isAdmin, isSuper, onLogout, children }: { isAdmin: boolean; isSuper: boolean; onLogout: () => void; children: React.ReactNode }) {
  return (
    <>
      <Header />
      <main style={{ minHeight: "100vh", background: "#f8fafc" }}>
        <div style={{ maxWidth: "1400px", margin: "0 auto" }}>
          {children}
        </div>
      </main>
      <Footer />
    </>
  );
}