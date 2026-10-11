"use client";

import React, { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { Icon } from "@/components/ui/icon";
import type { StaffRole } from "./roles";

const ADMIN_SECRET_KEY = "adminSecret";
const SUPER_SECRET_KEY = "superSecret";
const TUTOR_KEY = "isTutor";
const TUTOR_NAME_KEY = "lia_tutor_name";

export type AuthRole = StaffRole;

interface AdminState {
  isAdmin: boolean;
  isSuper: boolean;
  isTutor: boolean;
  secret: string | null;
  superSecret: string | null;
  tutorName: string | null;
  hydrated: boolean;
}

type AdminStore = AdminState & {
  login: (secret: string) => Promise<AuthRole>;
  loginAsTutor: (name: string) => boolean;
  loginSuper: (secret: string) => Promise<boolean>;
  logout: () => void;
  logoutSuper: () => void;
  logoutAll: () => void;
  checkAuth: () => Promise<void>;
  openLogin: () => void;
};

const subscribers = new Set<() => void>();
let store: AdminStore = {
  isAdmin: false,
  isSuper: false,
  isTutor: false,
  secret: null,
  superSecret: null,
  tutorName: null,
  hydrated: false,
  login: async () => "none",
  loginAsTutor: () => false,
  loginSuper: async () => false,
  logout: () => {},
  logoutSuper: () => {},
  logoutAll: () => {},
  checkAuth: async () => {},
  openLogin: () => {},
};

function notify() {
  subscribers.forEach((cb) => cb());
}

function update(next: Partial<AdminState>) {
  store = { ...store, ...next };
  notify();
}

function useAdminStore() {
  return useSyncExternalStore(
    (cb) => {
      subscribers.add(cb);
      return () => subscribers.delete(cb);
    },
    () => store,
    () => store
  );
}

async function fetchRole(secret: string): Promise<AuthRole> {
  try {
    const res = await fetch("/api/auth/check", {
      headers: { Authorization: `Bearer ${secret}` },
    });
    if (!res.ok) return "none";
    const j = await res.json();
    return (j.role as AuthRole) || "none";
  } catch {
    return "none";
  }
}

// --- Role-aware login helpers (usable anywhere, not just inside the provider) ---

store.login = async (secret: string): Promise<AuthRole> => {
  const role = await fetchRole(secret);
  if (role === "super") {
    localStorage.setItem(SUPER_SECRET_KEY, secret);
    localStorage.setItem(ADMIN_SECRET_KEY, secret);
    update({ isSuper: true, isAdmin: true, superSecret: secret, secret });
  } else if (role === "admin") {
    localStorage.setItem(ADMIN_SECRET_KEY, secret);
    update({ isAdmin: true, secret });
  }
  return role;
};

// Tutor mode is name-based and stored on the client only (same trust model
// as the admin secrets). No server secret is involved.
store.loginAsTutor = (name: string): boolean => {
  if (!name.trim() || name.includes("@")) return false;
  localStorage.setItem(TUTOR_KEY, "true");
  localStorage.setItem(TUTOR_NAME_KEY, name.trim());
  update({ isTutor: true, tutorName: name.trim() });
  return true;
};

store.loginSuper = async (secret: string): Promise<boolean> => {
  const role = await fetchRole(secret);
  if (role === "super") {
    localStorage.setItem(SUPER_SECRET_KEY, secret);
    localStorage.setItem(ADMIN_SECRET_KEY, secret);
    update({ isSuper: true, isAdmin: true, superSecret: secret, secret });
    return true;
  }
  return false;
};

store.logout = () => {
  localStorage.removeItem(ADMIN_SECRET_KEY);
  update({ isAdmin: false, secret: null });
};

store.logoutSuper = () => {
  localStorage.removeItem(SUPER_SECRET_KEY);
  const adminStill = !!localStorage.getItem(ADMIN_SECRET_KEY);
  update({
    isSuper: false,
    superSecret: null,
    isAdmin: adminStill,
    secret: adminStill ? localStorage.getItem(ADMIN_SECRET_KEY) : null,
  });
};

// Full sign-out for any mode (admin, super, tutor) — no secret required.
store.logoutAll = () => {
  localStorage.removeItem(ADMIN_SECRET_KEY);
  localStorage.removeItem(SUPER_SECRET_KEY);
  localStorage.removeItem(TUTOR_KEY);
  localStorage.removeItem(TUTOR_NAME_KEY);
  update({ isAdmin: false, isSuper: false, isTutor: false, secret: null, superSecret: null, tutorName: null });
};

store.checkAuth = async () => {
  const s = localStorage.getItem(SUPER_SECRET_KEY);
  const a = localStorage.getItem(ADMIN_SECRET_KEY);
  const token = s || a || "";
  const tutor = localStorage.getItem(TUTOR_KEY) === "true";
  const tutorName = localStorage.getItem(TUTOR_NAME_KEY);
  if (!token) {
    update({ isTutor: tutor, tutorName: tutor ? tutorName : null, hydrated: true });
    return;
  }
  const role = await fetchRole(token);
  if (role === "super") {
    update({ isSuper: true, isAdmin: true, isTutor: tutor, tutorName: tutor ? tutorName : null, superSecret: token, secret: token });
    localStorage.setItem(ADMIN_SECRET_KEY, token);
  } else if (role === "admin") {
    update({ isAdmin: true, isTutor: tutor, tutorName: tutor ? tutorName : null, secret: token });
  } else {
    // Stored secret no longer valid - clear it.
    localStorage.removeItem(SUPER_SECRET_KEY);
    localStorage.removeItem(ADMIN_SECRET_KEY);
    update({ isAdmin: false, isSuper: false, isTutor: tutor, tutorName: tutor ? tutorName : null, secret: null, superSecret: null });
  }
  update({ hydrated: true });
};

/**
 * Global auth provider. Renders a single unbranded floating chat bubble on
 * public pages. Typing a staff name (case-sensitive) unlocks that person's
 * dedicated mode: Elected → Super Admin, Mary/Esther → Admin, tutor names →
 * Tutor uploads. Once authed, the bubble doubles as the 24-hour broadcaster.
 */
export function AdminAuthProvider({ children }: { children: React.ReactNode }) {
  const [chatOpen, setChatOpen] = useState(false);
  const [chatText, setChatText] = useState("");
  const [chatMsg, setChatMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const { isAdmin, isSuper, isTutor, tutorName } = useAdminStore();
  const pathname = usePathname();

  // Hydrate from localStorage (fixes the "lost login" on refresh)
  useEffect(() => {
    store.checkAuth();
  }, []);

  // Staff-only URL tricks open the same chat bubble. NOTE: /portal is NOT
  // here on purpose — it is a real student route (see app/portal/page.tsx)
  // and must never be hijacked or rewritten.
  useEffect(() => {
    const p = pathname || "";
    if (["/manage", "/super", "/super-portal"].includes(p)) {
      setChatOpen(true);
      window.history.replaceState({}, "", "/");
    }
  }, [pathname]);

  // Expose openLogin to the store (used e.g. by the /admin access screen)
  useEffect(() => {
    store.openLogin = () => setChatOpen(true);
  }, []);

  const handleChat = useCallback(async () => {
    const v = chatText.trim().slice(0, 256);
    if (!v || busy) return;
    // Hardening: strip whitespace once so " 0801 234 5678 " style pastes
    // still match, and cap length so a pasted blob can't blow up the
    // broadcast path or localStorage writes.
    const digits = v.replace(/\s/g, "");
    setBusy(true);
    setChatMsg(null);
    try {
      // 18-digit unlock code → registration (start register with the code)
      if (/^\d{18}$/.test(digits)) {
        localStorage.setItem("lia_reg_code", digits);
        setChatMsg("Unlock code accepted. Taking you to registration…");
        setChatText("");
        setTimeout(() => { window.location.href = "/register"; }, 400);
        return;
      }
      // 11-digit phone → student portal (phone number is the login — no PIN)
      if (/^\d{11}$/.test(digits)) {
        try {
          localStorage.setItem("lia_portal_phone", digits);
        } catch (err) { console.warn("useSecretAuth failed to save portal phone", err); }
        setChatMsg("Phone number set. Opening your student portal…");
        setChatText("");
        setTimeout(() => { window.location.href = "/portal"; }, 400);
        return;
      }
      // Try a role/tutor name first (works even when already logged in — switches role)
      const role = await fetchRole(v);
      if (role === "super" || role === "admin") {
        await store.login(v);
        setChatMsg(role === "super" ? "Access granted — Super Admin. Opening your dashboard…" : "Access granted — Admin. Opening your dashboard…");
        setChatText("");
        setTimeout(() => { window.location.href = "/admin"; }, 400);
        return;
      }
      if (role === "tutor") {
        store.loginAsTutor(v);
        setChatMsg(`Tutor mode ready — ${v}. Taking you to uploads…`);
        setChatText("");
        setTimeout(() => { window.location.href = "/tutor"; }, 400);
        return;
      }
      // Not a name/secret: if authed, treat the message as a 24-hour broadcast alert.
      // Hardening: broadcast text is capped + trimmed so one paste can't
      // flood the overlay for every visitor.
      if (isAdmin || isSuper) {
        const broadcast = v.slice(0, 280).trim();
        if (!broadcast) {
          setChatMsg("Type a message to broadcast, or a staff name to switch mode.");
          setChatText("");
          return;
        }
        const token = store.superSecret || store.secret || "";
        const res = await fetch("/api/alert", {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
          body: JSON.stringify({ message: broadcast }),
        });
        if (res.ok) {
          setChatMsg("📢 Alert is live — visible to every visitor for 24 hours.");
          setChatText("");
        } else {
          setChatMsg("Could not post the alert. Try again.");
        }
        return;
      }
      setChatMsg("Not recognized. Type your staff name to open your mode (names are case-sensitive), your 11-digit phone for the portal, or your 18-digit code to register.");
      setChatText("");
    } finally {
      setBusy(false);
    }
  }, [chatText, busy, isAdmin, isSuper]);

  // Bubble available on every page except /team (has its own chat) and /tutor
  // (own flow). Once authed it doubles as the 24-hour alert composer.
  const hidden = pathname === "/team" || pathname === "/tutor";

  const authed = isAdmin || isSuper || isTutor;

  return (
    <React.Fragment>
      {children}
      <FloatingChat
        hidden={hidden}
        chatOpen={chatOpen}
        setChatOpen={setChatOpen}
        chatText={chatText}
        setChatText={setChatText}
        chatMsg={chatMsg}
        busy={busy}
        onSend={handleChat}
        authed={authed}
        isTutor={isTutor}
        tutorName={tutorName}
      />
    </React.Fragment>
  );
}

function FloatingChat({
  hidden,
  chatOpen,
  setChatOpen,
  chatText,
  setChatText,
  chatMsg,
  busy,
  onSend,
  authed,
  isTutor,
  tutorName,
}: {
  hidden: boolean;
  chatOpen: boolean;
  setChatOpen: (v: boolean) => void;
  chatText: string;
  setChatText: (v: string) => void;
  chatMsg: string | null;
  busy: boolean;
  onSend: () => void;
  authed?: boolean;
  isTutor?: boolean;
  tutorName?: string | null;
}) {
  if (hidden) return null;
  return (
    <React.Fragment>
      {!chatOpen && (
        <button
          onClick={() => setChatOpen(true)}
          aria-label="Open chat"
          style={{
            position: "fixed",
            bottom: 20,
            right: 20,
            width: 54,
            height: 54,
            borderRadius: "50%",
            background: "#0B192C",
            color: "#fff",
            fontSize: "1.3rem",
            border: "none",
            boxShadow: "0 6px 20px rgba(0,0,0,0.25)",
            cursor: "pointer",
            zIndex: 60,
          }}
        >
          <Icon name="comment" />
        </button>
      )}
      {chatOpen && (
        <div
          style={{
            position: "fixed",
            bottom: 84,
            right: 16,
            width: 320,
            maxWidth: "86vw",
            background: "#fff",
            border: "1px solid #e5e7eb",
            borderRadius: 16,
            boxShadow: "0 12px 40px rgba(0,0,0,0.18)",
            overflow: "hidden",
            zIndex: 60,
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              padding: "12px 16px",
              background: "#0B192C",
              color: "#fff",
            }}
          >
            <span style={{ fontWeight: 700, fontSize: "0.85rem" }}>
              {isTutor && tutorName ? (<><Icon name="bookOpen" className="mr-1" />{`Tutor — ${tutorName}`}</>) : authed ? (<><Icon name="bullhorn" className="mr-1" />Broadcast</>) : "Staff Access"}
            </span>
            <button
              onClick={() => setChatOpen(false)}
              aria-label="Close chat"
              style={{ background: "none", border: "none", color: "#fff", cursor: "pointer", fontSize: "1.1rem", lineHeight: 1 }}
            >
              <Icon name="xmark" />
            </button>
          </div>
          <div style={{ minHeight: 90, padding: "14px 16px", fontSize: "0.8rem", color: "#6b7280" }}>
            {chatMsg ? (
              <div
                style={{
                  padding: "8px 12px",
                  borderRadius: 10,
                  background: chatMsg.startsWith("Access granted") || chatMsg.startsWith("Tutor mode") ? "#dcfce7" : "#fef3c7",
                  color: chatMsg.startsWith("Access granted") || chatMsg.startsWith("Tutor mode") ? "#166534" : "#92400e",
                  whiteSpace: "pre-wrap",
                  wordBreak: "break-word",
                }}
              >
                {chatMsg}
              </div>
            ) : (
              <span>Type a staff name to open your mode (case-sensitive), your 11-digit phone for the portal, or your 18-digit code to register.</span>
            )}
            <div style={{ marginTop: 10, fontSize: "0.7rem", color: "#9ca3af", lineHeight: 1.6 }}>
              {!authed ? "Staff names are case-sensitive. Students: just use the Student Portal link in the menu." : "Case-sensitive names or codes unlock their own mode."}
            </div>
          </div>
          <div style={{ borderTop: "1px solid #e5e7eb", padding: "10px 12px", display: "flex", gap: 8 }}>
            <input
              value={chatText}
              onChange={(e) => setChatText(e.target.value.slice(0, 256))}
              onKeyDown={(e) => e.key === "Enter" && onSend()}
              placeholder={authed ? "Type a name to switch mode, or a message to broadcast…" : "Name, phone, or unlock code…"}
              maxLength={256}
              style={{
                flex: 1,
                padding: "10px 12px",
                border: "1px solid #e5e7eb",
                borderRadius: 10,
                fontSize: "0.85rem",
                outline: "none",
              }}
            />
            <button
              onClick={onSend}
              disabled={busy || !chatText.trim()}
              style={{
                padding: "10px 16px",
                background: "#0B192C",
                color: "#fff",
                borderRadius: 10,
                fontWeight: 700,
                fontSize: "0.85rem",
                border: "none",
                cursor: busy || !chatText.trim() ? "default" : "pointer",
                opacity: busy || !chatText.trim() ? 0.5 : 1,
              }}
            >
              {busy ? "…" : "Send"}
            </button>
          </div>
        </div>
      )}
    </React.Fragment>
  );
}

export function useSecretAuth() {
  const s = useAdminStore();
  return {
    isAdmin: s.isAdmin,
    isSuper: s.isSuper,
    isTutor: s.isTutor,
    secret: s.secret,
    superSecret: s.superSecret,
    tutorName: s.tutorName,
    hydrated: s.hydrated,
    login: s.login,
    loginAsTutor: s.loginAsTutor,
    loginSuper: s.loginSuper,
    logout: s.logout,
    logoutSuper: s.logoutSuper,
    logoutAll: s.logoutAll,
    checkAuth: s.checkAuth,
    openLogin: s.openLogin,
  };
}