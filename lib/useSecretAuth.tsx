"use client";

import React, { createContext, useContext, useEffect, useState, useCallback, useSyncExternalStore } from "react";

const ADMIN_SECRET_KEY = "adminSecret";
const SECRET_KEY_SEQUENCE = "luminous";
const TAP_COUNT = 5;
const TAP_WINDOW_MS = 3000;

interface AdminState {
  isAdmin: boolean;
  secret: string | null;
}

type AdminStore = AdminState & {
  login: (secret: string) => Promise<boolean>;
  logout: () => void;
  checkAuth: () => Promise<void>;
};

const subscribers = new Set<() => void>();
let store: AdminStore = {
  isAdmin: false,
  secret: null,
  login: async () => false,
  logout: () => {},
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
  const [inputSecret, setInputSecret] = useState("");
  const [validating, setValidating] = useState(false);
  const [keyBuffer, setKeyBuffer] = useState("");
  const [tapTimestamps, setTapTimestamps] = useState<number[]>([]);
  const { isAdmin, secret, login, logout, checkAuth } = useAdminStore();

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

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if ((e.ctrlKey && e.shiftKey && e.key === "L") || key === "l") {
        const current = keyBuffer + "l";
        if (SECRET_KEY_SEQUENCE.startsWith(current)) {
          setKeyBuffer(current);
        } else {
          setKeyBuffer("");
        }
        if (current === SECRET_KEY_SEQUENCE) {
          setShowModal(true);
          setKeyBuffer("");
        }
      } else if (e.key === "Escape") {
        setKeyBuffer("");
      }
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
      if (recent.length >= TAP_COUNT) {
        setShowModal(true);
        setTapTimestamps([]);
      }
    };

    const logo = document.querySelector("[data-admin-trigger]");
    if (logo) {
      logo.addEventListener("click", handleClick);
      return () => logo.removeEventListener("click", handleClick);
    }
  }, [tapTimestamps]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const path = window.location.pathname;
      if (path === "/portal" || path === "/manage") {
        setShowModal(true);
        window.history.replaceState({}, "", "/");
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
            <p className="text-gray-500 mb-4">Enter the admin secret to enable Admin Mode.</p>
            <input
              type="password"
              value={inputSecret}
              onChange={(e) => setInputSecret(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleLogin(inputSecret)}
              placeholder="Admin secret"
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
              autoFocus
            />
            <div className="flex gap-3 mt-4">
              <button
                onClick={() => handleLogin(inputSecret)}
                disabled={validating || !inputSecret.trim()}
                className="flex-1 bg-primary text-white py-2.5 rounded-lg font-medium disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {validating ? "Verifying..." : "Unlock"}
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
      {store.isAdmin && (
        <div className="fixed bottom-4 right-4 z-40">
          <button
            onClick={() => { localStorage.removeItem("adminSecret"); store = { ...store, isAdmin: false, secret: null }; notify(); }}
            className="bg-red-600 text-white px-4 py-2 rounded-full text-sm font-medium shadow-lg hover:bg-red-700 flex items-center gap-2"
            title="Exit Admin Mode"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
            Exit Admin
          </button>
        </div>
      )}
    </React.Fragment>
  );
}

export function useSecretAuth() {
  const { isAdmin, secret, login, logout, checkAuth } = useAdminStore();
  return { isAdmin, secret, login, logout, checkAuth };
}