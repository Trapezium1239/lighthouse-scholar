"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSecretAuth } from "@/lib/useSecretAuth.tsx";

interface AdminLayoutProps {
  children: React.ReactNode;
  isAdmin: boolean;
  onLogout?: () => void;
}

const NAV_ITEMS = [
  { href: "/admin/courses/", label: "Courses", icon: "📚" },
  { href: "/admin/instructors/", label: "Instructors", icon: "👨‍🏫" },
  { href: "/admin/pages/", label: "Pages", icon: "📄" },
  { href: "/admin/media/", label: "Media", icon: "🖼️" },
];

export default function AdminLayout({ children, isAdmin, onLogout }: AdminLayoutProps) {
  const pathname = usePathname();
  const { logoutAll } = useSecretAuth();
  const [secret, setSecret] = useState("");
  const [authenticated, setAuthenticated] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  useEffect(() => {
    const stored = localStorage.getItem("adminSecret");
    if (stored) setAuthenticated(true);
  }, []);

  const handleLogin = () => {
    if (secret.trim()) {
      localStorage.setItem("adminSecret", secret.trim());
      setAuthenticated(true);
    }
  };

  const handleLogout = () => {
    // Global sign-out — clears admin/super/tutor. No secret required.
    logoutAll();
    setAuthenticated(false);
    onLogout?.();
    window.location.href = "/";
  };

  if (!authenticated) {
    return (
      <div style={styles.loginWrapper}>
        <div style={styles.loginCard}>
          <h2 style={styles.loginTitle}>Admin Access</h2>
          <p style={styles.loginSubtitle}>Enter your admin secret to continue</p>
          <input
            type="password"
            value={secret}
            onChange={e => setSecret(e.target.value)}
            onKeyDown={e => e.key === "Enter" && handleLogin()}
            placeholder="Admin secret"
            style={styles.loginInput}
          />
          <button onClick={handleLogin} style={styles.loginBtn}>Sign In</button>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.layout}>
      <aside style={{ ...styles.sidebar, width: sidebarOpen ? "260px" : "60px" }}>
        <div style={styles.sidebarHeader}>
          {sidebarOpen && (
            <img
              src="/Logo.png"
              alt="Lighthouse Intel Academy"
              style={{ height: "32px", width: "auto", maxWidth: "150px", objectFit: "contain" }}
            />
          )}
          <button onClick={() => setSidebarOpen(!sidebarOpen)} style={styles.toggleBtn}>
            {sidebarOpen ? "◀" : "▶"}
          </button>
        </div>
        <nav style={styles.nav}>
          {NAV_ITEMS.map(item => (
            <Link
              key={item.href}
              href={item.href}
              style={{
                ...styles.navItem,
                ...(pathname === item.href ? styles.navItemActive : {}),
              }}
            >
              <span>{item.icon}</span>
              {sidebarOpen && <span>{item.label}</span>}
            </Link>
          ))}
        </nav>
        <div style={styles.sidebarFooter}>
          <Link href="/" style={styles.footerLink}>← Back to Site</Link>
          <button onClick={handleLogout} style={styles.logoutBtn}>Sign Out</button>
        </div>
      </aside>
      <main style={styles.main}>{children}</main>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  loginWrapper: {
    minHeight: "100vh",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    background: "#f3f4f6",
  },
  loginCard: {
    background: "#fff",
    borderRadius: "16px",
    padding: "2.5rem",
    width: "100%",
    maxWidth: "400px",
    boxShadow: "0 10px 40px rgba(0,0,0,0.1)",
    textAlign: "center",
  },
  loginTitle: { margin: "0 0 0.5rem", fontSize: "1.5rem", fontWeight: 700, color: "#0B192C" },
  loginSubtitle: { margin: "0 0 1.5rem", color: "#6b7280", fontSize: "0.95rem" },
  loginInput: {
    width: "100%",
    padding: "0.75rem 1rem",
    border: "1.5px solid #e5e7eb",
    borderRadius: "10px",
    fontSize: "1rem",
    marginBottom: "1rem",
    outline: "none",
  },
  loginBtn: {
    width: "100%",
    padding: "0.75rem",
    background: "#0B192C",
    color: "#fff",
    border: "none",
    borderRadius: "10px",
    fontWeight: 600,
    fontSize: "1rem",
    cursor: "pointer",
  },
  layout: { display: "flex", minHeight: "100vh", background: "#f3f4f6" },
  sidebar: {
    background: "#0B192C",
    color: "#fff",
    display: "flex",
    flexDirection: "column",
    transition: "width 0.2s",
    overflow: "hidden",
    flexShrink: 0,
  },
  sidebarHeader: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    padding: "1.25rem 1rem",
    borderBottom: "1px solid rgba(255,255,255,0.1)",
  },
  toggleBtn: {
    background: "none",
    border: "none",
    color: "#fff",
    cursor: "pointer",
    fontSize: "0.8rem",
    padding: "0.25rem",
  },
  nav: { flex: 1, padding: "1rem 0.5rem", display: "flex", flexDirection: "column", gap: "0.25rem" },
  navItem: {
    display: "flex",
    alignItems: "center",
    gap: "0.75rem",
    padding: "0.75rem 1rem",
    borderRadius: "8px",
    color: "rgba(255,255,255,0.7)",
    textDecoration: "none",
    fontSize: "0.95rem",
    transition: "all 0.2s",
  },
  navItemActive: {
    background: "rgba(255,255,255,0.15)",
    color: "#fff",
    fontWeight: 600,
  },
  sidebarFooter: {
    padding: "1rem",
    borderTop: "1px solid rgba(255,255,255,0.1)",
    display: "flex",
    flexDirection: "column",
    gap: "0.5rem",
  },
  footerLink: { color: "rgba(255,255,255,0.6)", textDecoration: "none", fontSize: "0.85rem", padding: "0.5rem" },
  logoutBtn: {
    background: "linear-gradient(135deg, #ef4444, #b91c1c)",
    color: "#fff",
    border: "2px solid rgba(255,255,255,0.35)",
    borderRadius: "8px",
    padding: "0.6rem",
    cursor: "pointer",
    fontSize: "0.9rem",
    fontWeight: 700,
  },
  main: { flex: 1, padding: "2rem", overflowY: "auto" },
};
