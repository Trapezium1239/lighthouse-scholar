"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { setPortalSession } from "@/lib/portalSession";

export default function PortalLoginPage() {
  const router = useRouter();
  const [phone, setPhone] = useState("");
  const [pin, setPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleLogin() {
    const digits = phone.replace(/\D/g, "").slice(0, 11);
    if (!/^\d{11}$/.test(digits)) {
      setError("Please enter a valid 11-digit Nigerian phone number (e.g., 08012345678).");
      return;
    }
    if (!/^\d{4}$/.test(pin)) {
      setError("Please enter the 4-digit PIN provided by the school.");
      return;
    }
    if (pin !== confirmPin) {
      setError("The two PIN entries do not match. Please re-enter your PIN.");
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/portal/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: digits, pin }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "No record found. Please check your phone number and try again.");
        return;
      }
      if (data.token) {
        setPortalSession(data.token, digits);
      }
      router.push("/portal/dashboard");
    } catch (e: any) {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <Header />
      <main className="min-h-screen bg-[#f8fafc] py-16">
        <div className="max-w-md mx-auto px-4">
          <div className="bg-white rounded-2xl border border-gray-200 shadow-xl overflow-hidden">
            <div className="h-1.5 bg-primary" style={{ background: "linear-gradient(90deg,#0B192C,#C9A227)" }} />
            <div className="p-8">
              <div className="flex flex-col items-center text-center mb-6">
                <div
                  className="w-16 h-16 rounded-2xl flex items-center justify-center mb-4"
                  style={{ background: "linear-gradient(135deg,#0B192C,#1a2d4a)" }}
                >
                  <svg className="w-8 h-8 text-accent" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                  </svg>
                </div>
                <h1 className="text-2xl font-extrabold" style={{ color: "#0B192C" }}>Student Portal</h1>
                <p className="text-sm text-gray-500 mt-1">Lighthouse Intel Academy</p>
              </div>

              <label className="block text-sm font-medium text-gray-700">Phone Number</label>
              <input
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value.replace(/\D/g, "").slice(0, 11));
                  if (error) setError(null);
                }}
                inputMode="numeric"
                maxLength={11}
                pattern="\d{11}"
                placeholder="e.g. 08012345678"
                className={`mt-1 w-full px-4 py-3 border rounded-xl bg-white focus:outline-none focus:ring-2 ${
                  error ? "border-red-400 focus:ring-red-300" : "border-gray-300 focus:ring-primary/30"
                }`}
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleLogin();
                }}
              />
              <p className="text-xs text-gray-400 mt-1">{phone.length}/11 digits — enter the phone number you registered with.</p>

              <label className="block text-sm font-medium text-gray-700 mt-4">4-Digit PIN</label>
              <input
                value={pin}
                onChange={(e) => {
                  setPin(e.target.value.replace(/\D/g, "").slice(0, 4));
                  if (error) setError(null);
                }}
                inputMode="numeric"
                maxLength={4}
                type="password"
                placeholder="••••"
                className={`mt-1 w-full px-4 py-3 border rounded-xl bg-white focus:outline-none focus:ring-2 ${
                  error ? "border-red-400 focus:ring-red-300" : "border-gray-300 focus:ring-primary/30"
                }`}
              />
              <p className="text-xs text-gray-400 mt-1">Enter the 4-digit PIN provided by the school.</p>

              <label className="block text-sm font-medium text-gray-700 mt-4">Confirm PIN</label>
              <input
                value={confirmPin}
                onChange={(e) => {
                  setConfirmPin(e.target.value.replace(/\D/g, "").slice(0, 4));
                  if (error) setError(null);
                }}
                inputMode="numeric"
                maxLength={4}
                type="password"
                placeholder="••••"
                className={`mt-1 w-full px-4 py-3 border rounded-xl bg-white focus:outline-none focus:ring-2 ${
                  error ? "border-red-400 focus:ring-red-300" : "border-gray-300 focus:ring-primary/30"
                }`}
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleLogin();
                }}
              />
              <p className="text-xs text-gray-400 mt-1">Re-enter your PIN to confirm.</p>

              {error && (
                <p className="mt-3 text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
                  {error}
                </p>
              )}

              <button
                onClick={handleLogin}
                disabled={loading}
                className="mt-5 w-full py-3.5 rounded-xl text-white font-bold hover:opacity-90 transition-opacity disabled:opacity-50"
                style={{ background: "linear-gradient(90deg,#0B192C,#1a2d4a)" }}
              >
                {loading ? "Signing in…" : "Sign In"}
              </button>

              <div className="mt-5 flex items-center justify-center gap-2 text-xs text-gray-400">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
                Protected by a 4-digit PIN — your record is private. If you don&apos;t have a PIN, ask the school to set one for you.
              </div>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
