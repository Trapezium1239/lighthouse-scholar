"use client";

import React, { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";

const ADMIN_SECRET_KEY = "adminSecret";
const SUPER_SECRET_KEY = "superSecret";
const TUTOR_KEY = "isTutor";
const TUTOR_EMAIL_KEY = "lia_tutor_email";

export type AuthRole = "super" | "admin" | "tutor" | "none";

interface AdminState {
  isAdmin: boolean;
  isSuper: boolean;
  secret: string | null;
  superSecret: string | null;
  hydrated: boolean;
}

type AdminStore = AdminState & {
  login: (secret: string) => Promise<AuthRole>;
  loginSuper: (secret: string) => Promise<boolean>;
  logout: () => void;
  logoutSuper: () => void;
  checkAuth: () => Promise<void>;
  openLogin: () => void;
};

const subscribers = new Set<() => void>();
let store: AdminStore = {
  isAdmin: false,
  isSuper: false,
  secret: null,
  superSecret: null,
  hydrated: false,
  login: async () => "none",
  loginSuper: async () => false,
  logout: () => {},
  logoutSuper: () => {},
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
  if (role === "super" || role === "admin") {
    localStorage.setItem(ADMIN_SECRET_KEY, secret);
    update({ isAdmin: true, secret });
    if (role === "super") {
      localStorage.setItem(SUPER_SECRET_KEY, secret);
      update({ isSuper: true, superSecret: secret });
    }
  }
  return role;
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

store.checkAuth = async () => {
  const s = localStorage.getItem(SUPER_SECRET_KEY);
  const a = localStorage.getItem(ADMIN_SECRET_KEY);
  const token = s || a || "";
  if (!token) {
    update({ hydrated: true });
    return;
  }
  const role = await fetchRole(token);
  if (role === "super") {
    update({ isSuper: true, isAdmin: true, superSecret: token, secret: token });
    localStorage.setItem(ADMIN_SECRET_KEY, token);
  } else if (role === "admin") {
    update({ isAdmin: true, secret: token });
  } else {
    // Stored secret no longer valid - clear it.
    localStorage.removeItem(SUPER_SECRET_KEY);
    localStorage.removeItem(ADMIN_SECRET_KEY);
    update({ isAdmin: false, isSuper: false, secret: null, superSecret: null });
  }
  update({ hydrated: true });
};

/**
 * Global auth provider. Renders a single unbranded floating chat bubble on
 * public pages. Typing a valid admin/super secret unlocks the dashboard;
 * typing an email address acts as tutor login. No hints about secret codes
 * are shown anywhere.
 */
export function AdminAuthProvider({ children }: { children: React.ReactNode }) {
  const [chatOpen, setChatOpen] = useState(false);
  const [chatText, setChatText] = useState("");
  const [chatMsg, setChatMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const { isAdmin, isSuper } = useAdminStore();
  const pathname = usePathname();

  // Hydrate from localStorage (fixes the "lost login" on refresh)
  useEffect(() => {
    store.checkAuth();
  }, []);

  // Portal-style URL tricks open the same chat bubble
  useEffect(() => {
    const p = pathname || "";
    if (["/portal", "/manage", "/super", "/super-portal"].includes(p)) {
      setChatOpen(true);
      window.history.replaceState({}, "", "/");
    }
  }, [pathname]);

  // Expose openLogin to the store (used e.g. by the /admin access screen)
  useEffect(() => {
    store.openLogin = () => setChatOpen(true);
  }, []);

  const handleChat = useCallback(async () => {
    const v = chatText.trim();
    if (!v || busy) return;
    setBusy(true);
    setChatMsg(null);
    try {
      // Tutor mode: any email address
      if (v.includes("@")) {
        localStorage.setItem(TUTOR_KEY, "true");
        localStorage.setItem(TUTOR_EMAIL_KEY, v.trim());
        setChatMsg("Tutor mode ready. Taking you to upload...");
        setTimeout(() => {
          window.location.href = "/tutor";
        }, 400);
        return;
      }
      // Try a role code first (works even when already logged in — switches role)
      const role = await store.login(v);
      if (role === "super") {
        setChatMsg("Access granted — Super Admin. You can now type a message here to broadcast it as a live alert for 24 hours, or go to the dashboard.");
        setChatText("");
        return;
      }
      if (role === "admin") {
        setChatMsg("Access granted — Admin. You can type a message here to broadcast it as a live alert for 24 hours, or go to the dashboard.");
        setChatText("");
        return;
      }
      // Not a code: if authed, treat the message as a 24-hour broadcast alert.
      if (isAdmin || isSuper) {
        const token = store.superSecret || store.secret || "";
        const res = await fetch("/api/alert", {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
          body: JSON.stringify({ message: v }),
        });
        if (res.ok) {
          setChatMsg("📢 Alert is live — visible to every visitor for 24 hours.");
          setChatText("");
        } else {
          setChatMsg("Could not post the alert. Try again.");
        }
        return;
      }
      setChatMsg("Not a valid secret.");
      setChatText("");
    } finally {
      setBusy(false);
    }
  }, [chatText, busy, isAdmin, isSuper]);

  // Bubble available on every page except /team (has its own chat) and /tutor
  // (own flow). Once authed it doubles as the 24-hour alert composer.
  const hidden = pathname === "/team" || pathname === "/tutor";

  return (
    <React.Fragment>
      {children}
      {/* floating bubble rendered below */}
      <FloatingChat
        hidden={hidden}
        chatOpen={chatOpen}
        setChatOpen={setChatOpen}
        chatText={chatText}
        setChatText={setChatText}
        chatMsg={chatMsg}
        busy={busy}
        onSend={handleChat}
        authed={isAdmin || isSuper}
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
          💬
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
            <span style={{ fontWeight: 700, fontSize: "0.85rem" }}>{authed ? "📢 Broadcast" : "Chat"}</span>
            <button
              onClick={() => setChatOpen(false)}
              aria-label="Close chat"
              style={{ background: "none", border: "none", color: "#fff", cursor: "pointer", fontSize: "1.1rem", lineHeight: 1 }}
            >
              ✕
            </button>
          </div>
          <div style={{ minHeight: 90, padding: "14px 16px", fontSize: "0.8rem", color: "#6b7280" }}>
            {chatMsg ? (
              <div
                style={{
                  padding: "8px 12px",
                  borderRadius: 10,
                  background: chatMsg.startsWith("Access granted") ? "#dcfce7" : "#fef3c7",
                  color: chatMsg.startsWith("Access granted") ? "#166534" : "#92400e",
                }}
              >
                {chatMsg}
              </div>
            ) : (
              <span>…</span>
            )}
          </div>
          <div style={{ borderTop: "1px solid #e5e7eb", padding: "10px 12px", display: "flex", gap: 8 }}>
            <input
              value={chatText}
              onChange={(e) => setChatText(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && onSend()}
              placeholder={authed ? "Type a message to broadcast for 24 hours…" : "Type a message…"}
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
    secret: s.secret,
    superSecret: s.superSecret,
    hydrated: s.hydrated,
    login: s.login,
    loginSuper: s.loginSuper,
    logout: s.logout,
    logoutSuper: s.logoutSuper,
    checkAuth: s.checkAuth,
    openLogin: s.openLogin,
  };
}

