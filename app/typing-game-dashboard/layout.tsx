"use client";

import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { useSecretAuth } from "@/lib/useSecretAuth.tsx";

export default function TypingGameDashboardLayout({ children }: { children: React.ReactNode }) {
  const { isAdmin, isSuper, hydrated } = useSecretAuth();
  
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
        <Header />
        <h1 style={{ fontSize: "1.6rem", fontWeight: 800, color: "#0B192C" }}>Typing Game Analytics</h1>
        <p style={{ color: "#6b7280", marginTop: 8 }}>This area is for admin / super admin only.</p>
        <Footer />
      </main>
    );
  }
  
  return (
    <>
      <Header />
      <main style={{ minHeight: "100vh", background: "#f1f5f9" }}>
        <div style={{ maxWidth: "1400px", margin: "0 auto", padding: "20px 16px" }}>
          {children}
        </div>
      </main>
      <Footer />
    </>
  );
}