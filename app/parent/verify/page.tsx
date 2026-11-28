"use client";

import { useState, useEffect } from "react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { useRouter } from "next/navigation";

export default function ParentVerifyPage() {
  const [phone, setPhone] = useState("");
  const [guardianName, setGuardianName] = useState("");
  const [result, setResult] = useState<{ ok: boolean; student?: any } | null>(null);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!phone.trim() || !guardianName.trim()) return;

    setLoading(true);
    setResult(null);

    try {
      const res = await fetch(`/api/parent/verify?phone=${encodeURIComponent(phone.trim())}&guardianName=${encodeURIComponent(guardianName.trim())}`);
      const data = await res.json();
      setResult(data);

      if (data.ok) {
        // Store successful verification for session
        router.push(`/parent/${phone}`);
      }
    } catch (err) {
      console.error("Parent verification failed", err);
      setResult({ ok: false, error: "Verification failed" });
    } finally {
      setLoading(false);
    }
  };

  return (
    < >
      <Header />
      <main className="min-h-screen bg-gray-50">
        <section className="bg-primary text-white py-16 sm:py-24">
          <div className="max-w-xl mx-auto px-6 text-center">
            <h2 className="text-3xl font-bold mb-4">Parent Guardian Portal</h2>
            <p className="text-white/80 mb-8">Enter the student's phone number and your name to access their academic information.</p>

            {result && result.ok && (
              <div className="bg-white/20 rounded-2xl p-8 mt-8">
                <h3 className="text-xl font-medium mb-4">Student Information</h3>
                <div className="space-y-4">
                  <div>
                    <span className="text-primary font-bold">Student:</span>
                    <span className="text-white">{result.student?.name || "—"}</span>
                  </div>
                  <div>
                    <span className="text-primary font-bold">Course:</span>
                    <span className="text-white">{result.student?.course || "—"}</span>
                  </div>
                  <div>
                    <span className="text-primary font-bold">Intake:</span>
                    <span className="text-white">{result.student?.intake || "—"}</span>
                  </div>
                </div>
              </div>
            )}

            <form onSubmit={handleVerify} className="mt-8">
              <div className="space-y-4">
                <div>
                  <label className="block text-sm text-white/60 mb-2">Student Phone Number</label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+234XXXXXXXXXX or 0XXXXXXXXXX"
                    className="w-full rounded-lg border border-white/20 bg-slate-900/50 px-4 py-3 text-white placeholder-white/40 focus:border-primary"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm text-white/60 mb-2">Your Full Name (as registered)</label>
                  <input
                    type="text"
                    value={guardianName}
                    onChange={(e) => setGuardianName(e.target.value)}
                    className="w-full rounded-lg border border-white/20 bg-slate-900/50 px-4 py-3 text-white placeholder-white/40 focus:border-primary"
                    required
                  />
                </div>
              </div>
              <button
                type="submit"
                className="w-full rounded-lg bg-primary py-3 px-4 font-medium text-white hover:bg-primary/90 transition-colors"
              >
                Verify Access
              </button>
            </form>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}