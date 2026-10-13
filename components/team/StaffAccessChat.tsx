"use client";

import { useState } from "react";
import { Icon } from "@/components/ui/icon";

export function StaffAccessChat() {
  const [chatInput, setChatInput] = useState("");
  const [chatMsg, setChatMsg] = useState<{ text: string; ok: boolean } | null>(null);
  const [chatLoading, setChatLoading] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);

  const handleChatActivate = async () => {
    const v = chatInput.trim();
    if (!v) return;
    setChatLoading(true);
    setChatMsg(null);

    // 18-digit unlock code → registration
    if (/^\d{18}$/.test(v.replace(/\s/g, ""))) {
      localStorage.setItem("lia_reg_code", v);
      setChatMsg({ text: "Unlock code accepted. Taking you to registration…", ok: true });
      setChatLoading(false);
      setTimeout(() => { window.location.href = "/register"; }, 400);
      return;
    }

    // 11-digit phone → student portal
    if (/^\d{11}$/.test(v)) {
      localStorage.setItem("lia_portal_phone", v);
      setChatMsg({ text: "Phone number set. Opening your student portal…", ok: true });
      setChatLoading(false);
      setTimeout(() => { window.location.href = "/portal/dashboard"; }, 400);
      return;
    }

    // Name-based roles (case-sensitive). Server verifies tutor names.
    try {
      const res = await fetch("/api/auth/check", { headers: { Authorization: `Bearer ${v}` }, cache: "no-store" });
      const j = await res.json();
      if (j.role === "super") {
        localStorage.setItem("superSecret", v);
        localStorage.setItem("adminSecret", v);
        localStorage.removeItem("lia_tutor_name");
        setChatMsg({ text: "✅ Super Admin activated.", ok: true });
        setChatLoading(false);
        setTimeout(() => location.reload(), 400);
        return;
      }
      if (j.role === "admin") {
        localStorage.setItem("adminSecret", v);
        localStorage.removeItem("lia_tutor_name");
        setChatMsg({ text: "✅ Admin mode activated.", ok: true });
        setChatLoading(false);
        setTimeout(() => location.reload(), 400);
        return;
      }
      if (j.role === "tutor") {
        localStorage.setItem("lia_tutor_name", v);
        localStorage.setItem("isTutor", "true");
        setChatMsg({ text: `✅ Tutor mode activated for ${v}.`, ok: true });
        setChatLoading(false);
        setTimeout(() => location.reload(), 400);
        return;
      }
    } catch {
      setChatMsg({ text: "Network error checking your name. Try again.", ok: false });
      setChatLoading(false);
      return;
    }

    setChatMsg({ text: "Not recognized. Type your staff name exactly (e.g., Elected, Mary, Israel).", ok: false });
    setChatLoading(false);
  };

  return (
    <>
      {/* Floating chat trigger + modal */}
      <div className="fixed bottom-6 right-6 z-50">
        <button
          onClick={() => setChatOpen(true)}
          className="w-14 h-14 rounded-full bg-gray-900 text-white shadow-xl flex items-center justify-center hover:bg-gray-800 transition-all duration-200 hover:scale-105 hover:shadow-2xl z-50"
          aria-label="Open staff access"
          title="Staff Access"
        >
          <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 4.03 9 8z" />
          </svg>
        </button>
      </div>

      {/* Chat Modal */}
      {chatOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setChatOpen(false)}>
          <div className="bg-white rounded-2xl p-6 w-full max-w-md" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-gray-900"><Icon name="lock" className="mr-2" />Staff Access</h3>
              <button onClick={() => setChatOpen(false)} className="text-gray-500 hover:text-gray-600 text-xl leading-none">&times;</button>
            </div>
            <p className="text-sm text-gray-500 mb-4">Enter your access code.</p>
            <div className="flex gap-2">
              <input
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") handleChatActivate(); }}
                placeholder="Name, phone, or unlock code..."
                className="flex-1 px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary bg-white text-sm"
              />
              <button onClick={handleChatActivate} disabled={chatLoading || !chatInput.trim()} className="px-5 py-3 bg-gray-900 text-white rounded-xl text-sm font-medium disabled:opacity-50">Send</button>
            </div>
            {chatMsg && <div className={`mt-3 px-3 py-2 rounded-xl text-sm ${chatMsg.ok ? "bg-green-50 text-green-700 border border-green-200" : "bg-red-50 text-red-700 border border-red-200"}`}>{chatMsg.text}</div>}
          </div>
        </div>
      )}
    </>
  );
}
