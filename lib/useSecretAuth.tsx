"use client";

import React, { createContext, useContext, useEffect, useState, useCallback, useSyncExternalStore } from "react";

const ADMIN_SECRET_KEY = "adminSecret";
const SUPER_SECRET_KEY = "superSecret";
const SECRET_KEY_SEQUENCE = "luminous";
const SUPER_SEQUENCE = "superluminous";
const TAP_COUNT = 5;
const SUPER_TAP_COUNT = 8;
const TAP_WINDOW_MS = 3000;

interface AdminState {
  isAdmin: boolean;
  isSuper: boolean;
  secret: string | null;
  superSecret: string | null;
}

type AdminStore = AdminState & {
  login: (secret: string) => Promise<boolean>;
  loginSuper: (secret: string) => Promise<boolean>;
  logout: () => void;
  logoutSuper: () => void;
  checkAuth: () => Promise<void>;
};

const subscribers = new Set<() => void>();
let store: AdminStore = {
  isAdmin: false,
  isSuper: false,
  secret: null,
  superSecret: null,
  login: async () => false,
  loginSuper: async () => false,
  logout: () => {},
  logoutSuper: () => {},
  checkAuth: async () => {},
};

function notify() {
  subscribers.forEach((cb) => cb());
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

export function AdminAuthProvider({ children }: { children: React.ReactNode }) {
  const [showModal, setShowModal] = useState(false);
  const [showSuperModal, setShowSuperModal] = useState(false);
  const [inputSecret, setInputSecret] = useState("");
  const [inputSuper, setInputSuper] = useState("");
  const [validating, setValidating] = useState(false);
  const [keyBuffer, setKeyBuffer] = useState("");
  const [tapTimestamps, setTapTimestamps] = useState<number[]>([]);
  const { isAdmin, isSuper, secret, superSecret, login, loginSuper, logout, checkAuth } = useAdminStore();

  const validateSecret = useCallback(async (testSecret: string): Promise<boolean> => {
    try {
      const res = await fetch("/api/admin/courses", {
        headers: { Authorization: `Bearer ${testSecret}` },
      });
      return res.ok;
    } catch {
      return false;
    }
  }, []);

  const handleLogin = useCallback(async (testSecret: string): Promise<boolean> => {
    setValidating(true);
    try {
      const valid = await validateSecret(testSecret);
      if (valid) {
        localStorage.setItem("adminSecret", testSecret);
        store = { ...store, isAdmin: true, secret: testSecret };
        notify();
      }
      return valid;
    } finally {
      setValidating(false);
    }
  }, []);

  const handleLogout = useCallback(() => {
    localStorage.removeItem("adminSecret");
    store = { ...store, isAdmin: false, secret: null };
    notify();
  }, []);
  const handleSuperLogin = useCallback(async (testSecret: string): Promise<boolean> => {
    setValidating(true);
    try {
      const valid = await validateSecret(testSecret);
      if (valid) {
        localStorage.setItem("superSecret", testSecret);
        localStorage.setItem("adminSecret", testSecret);
        store = { ...store, isAdmin: true, isSuper: true, secret: testSecret, superSecret: testSecret };
        notify();
      }
      return valid;
    } finally {
      setValidating(false);
    }
  }, []);
  const handleSuperLogout = useCallback(() => {
    localStorage.removeItem("superSecret");
    store = { ...store, isSuper: false, superSecret: null };
    // keep isAdmin if adminSecret still valid
    const adminStill = !!localStorage.getItem("adminSecret");
    if (!adminStill) {
      store = { ...store, isAdmin: false, secret: null };
    }
    notify();
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      // Admin sequence: "luminous"
      let next = keyBuffer + key;
      if (SECRET_KEY_SEQUENCE.startsWith(next)) {
        setKeyBuffer(next);
        if (next === SECRET_KEY_SEQUENCE) {
          setShowModal(true);
          setKeyBuffer("");
          return;
        }
      } else if (SUPER_SEQUENCE.startsWith(next)) {
        setKeyBuffer(next);
        if (next === SUPER_SEQUENCE) {
          setShowSuperModal(true);
          setKeyBuffer("");
          return;
        }
      } else {
        // reset unless it's start of either sequence
        if (SECRET_KEY_SEQUENCE.startsWith(key) || SUPER_SEQUENCE.startsWith(key)) {
          setKeyBuffer(key);
        } else {
          setKeyBuffer("");
        }
      }
      if (e.key === "Escape") setKeyBuffer("");
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [keyBuffer]);

  useEffect(() => {
    const handleClick = () => {
      const now = Date.now();
      const recent = tapTimestamps.filter((t) => now - t < TAP_WINDOW_MS);
      recent.push(now);
      setTapTimestamps(recent);
      if (recent.length >= SUPER_TAP_COUNT) {
        setShowSuperModal(true);
        setTapTimestamps([]);
      } else if (recent.length >= TAP_COUNT) {
        // show admin modal on 5 taps, but don't clear — allow reaching 8 for super
        setShowModal(true);
      }
    };
    const logo = document.querySelector("[data-admin-trigger]");
    if (logo) {
      logo.addEventListener("click", handleClick);
      return () => logo.removeEventListener("click", handleClick);
    }
  }, [tapTimestamps]);

  useEffect(() => {
    // direct literal codes for Team chat box — case-sensitive, no validation needed
    try {
      const a = localStorage.getItem("adminSecret");
      const s = localStorage.getItem("superSecret");
      const t = localStorage.getItem("isTutor");
      if (a === "Admin") {
        store = { ...store, isAdmin: true, secret: a };
        notify();
      }
      if (s === "Superluminous") {
        store = { ...store, isAdmin: true, isSuper: true, secret: a || "Admin", superSecret: s };
        notify();
      }
      if (t === "true") {
        // tutor flag alone doesn't affect admin store, handled in /tutor
      }
    } catch {}
    if (typeof window !== "undefined") {
      const path = window.location.pathname;
      if (path === "/portal" || path === "/manage") {
        setShowModal(true);
        window.history.replaceState({}, "", "/");
      }
      if (path === "/super" || path === "/super-portal") {
        setShowSuperModal(true);
        window.history.replaceState({}, "", "/");
      }
      const params = new URLSearchParams(window.location.search);
      if (params.has("admin")) {
        const s = params.get("admin") || "";
        if (s) handleLogin(s);
        window.history.replaceState({}, "", window.location.pathname);
      }
      if (params.has("super")) {
        const s = params.get("super") || "";
        if (s) handleSuperLogin(s);
        window.history.replaceState({}, "", window.location.pathname);
      }
    }
  }, []);

  return (
    <React.Fragment>
      {children}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setShowModal(false)}>
          <div className="bg-white rounded-xl p-6 w-full max-w-md" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-xl font-bold text-gray-900 mb-2">Admin Access</h2>
            <p className="text-gray-500 mb-4">Enter the admin secret to enable Admin Mode. <span className="text-xs text-gray-400">Discreet: 5 taps on logo or type “luminous”.</span></p>
            <input
              type="password"
              value={inputSecret}
              onChange={(e) => setInputSecret(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleLogin(inputSecret).then((ok)=>{ if(ok) setShowModal(false); })}
              placeholder="Admin secret"
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
              autoFocus
            />
            <div className="flex gap-3 mt-4">
              <button
                onClick={() => handleLogin(inputSecret).then((ok)=>{ if(ok) setShowModal(false); })}
                disabled={validating || !inputSecret.trim()}
                className="flex-1 bg-primary text-white py-2.5 rounded-lg font-medium disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {validating ? "Verifying..." : "Unlock Admin"}
              </button>
              <button
                onClick={() => { setShowModal(false); setInputSecret(""); }}
                className="flex-1 bg-gray-100 text-gray-700 py-2.5 rounded-lg font-medium hover:bg-gray-200"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
      {showSuperModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setShowSuperModal(false)}>
          <div className="bg-white rounded-xl p-6 w-full max-w-md border-2 border-amber-300" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-xl font-bold text-gray-900 mb-2">Super Admin Access</h2>
            <p className="text-gray-500 mb-4">Enter the super secret. <span className="text-xs text-amber-600">Discreet: 8 taps on logo or type “superluminous” or visit /super → isolated from 999… paygate code.</span></p>
            <input
              type="password"
              value={inputSuper}
              onChange={(e) => setInputSuper(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSuperLogin(inputSuper).then((ok)=>{ if(ok) setShowSuperModal(false); })}
              placeholder="Super admin secret"
              className="w-full px-4 py-3 border border-amber-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-400"
              autoFocus
            />
            <div className="flex gap-3 mt-4">
              <button
                onClick={() => handleSuperLogin(inputSuper).then((ok)=>{ if(ok) setShowSuperModal(false); })}
                disabled={validating || !inputSuper.trim()}
                className="flex-1 bg-amber-500 text-white py-2.5 rounded-lg font-medium disabled:opacity-50"
              >
                {validating ? "Verifying..." : "Unlock Super"}
              </button>
              <button
                onClick={() => { setShowSuperModal(false); setInputSuper(""); }}
                className="flex-1 bg-gray-100 text-gray-700 py-2.5 rounded-lg font-medium hover:bg-gray-200"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
      {store.isAdmin && (
        <div className="fixed bottom-4 right-4 z-40 flex gap-2">
          <button
            onClick={() => { localStorage.removeItem("adminSecret"); store = { ...store, isAdmin: false, secret: null }; if(!store.isSuper) { localStorage.removeItem("superSecret"); store = { ...store, isSuper:false, superSecret:null }; } notify(); }}
            className="bg-red-600 text-white px-4 py-2 rounded-full text-sm font-medium shadow-lg hover:bg-red-700 flex items-center gap-2"
            title="Exit Admin Mode"
          >
            Exit Admin{store.isSuper ? " + Super" : ""}
          </button>
          {store.isSuper && (
            <span className="bg-amber-400 text-white px-3 py-2 rounded-full text-xs font-bold shadow flex items-center">★ Super</span>
          )}
        </div>
      )}
    </React.Fragment>
  );
}

export function useSecretAuth() {
  const { isAdmin, isSuper, secret, superSecret, login, loginSuper, logout, logoutSuper, checkAuth } = useAdminStore();
  return { isAdmin, isSuper, secret, superSecret, login, loginSuper, logout, logoutSuper, checkAuth };
}