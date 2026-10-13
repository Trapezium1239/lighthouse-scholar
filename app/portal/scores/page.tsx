"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { PortalNav } from "@/components/PortalNav";
import { PHONE_KEY, withToken } from "@/lib/portalSession";

export default function PortalScoresPage() {
  const router = useRouter();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let phone: string | null = null;
    try {
      phone = localStorage.getItem(PHONE_KEY);
    } catch (err) { console.warn("PortalScoresPage failed to read phone", err); }
    if (!phone) {
      router.replace("/portal");
      return;
    }
    fetch(withToken(`/api/portal/scores?phone=${encodeURIComponent(phone)}`), { cache: "no-store" })
      .then(async (res) => {
        const d = await res.json();
        if (res.status === 401) {
          router.replace("/portal");
          throw new Error("Session expired. Please sign in again.");
        }
        if (!res.ok) throw new Error(d.error || "Could not load scores.");
        return d;
      })
      .then(setData)
      .catch((e: any) => setError(e.message))
      .finally(() => setLoading(false));
  }, [router]);

  return (
    <>
      <Header />
      <main className="min-h-screen bg-[#f8fafc] py-12">
        <div className="max-w-4xl mx-auto px-4">
          <Link href="/portal/dashboard" className="text-primary font-semibold hover:underline inline-flex items-center gap-1 mb-4">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
            Back to Dashboard
          </Link>
          <PortalNav current="/portal/scores" />

          {loading && <div className="text-center py-20 text-gray-500">Loading your scores…</div>}

          {error && (
            <div className="bg-white rounded-2xl border border-gray-200 shadow-xl p-8 text-center">
              <p className="text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 mb-4">{error}</p>
              <Link href="/portal/dashboard" className="text-primary underline font-semibold">Back to dashboard</Link>
            </div>
          )}

          {!loading && !error && data && (
            <div className="bg-white rounded-2xl border border-gray-200 shadow-lg overflow-hidden">
              <div className="h-1.5 bg-primary" />
              <div className="p-6">
                <h1 className="text-2xl font-extrabold" style={{ color: "#0B192C" }}>My Scores</h1>
                <p className="text-sm text-gray-500 mt-1">{data.course}</p>

                <div className="mt-5 grid grid-cols-2 sm:grid-cols-3 gap-3">
                  <div className="rounded-xl border border-gray-200 p-4 text-center">
                    <div className="text-xs uppercase tracking-widest text-gray-500">Average</div>
                    <div className="text-2xl font-extrabold text-primary mt-1">{data.average}%</div>
                  </div>
                  <div className="rounded-xl border border-gray-200 p-4 text-center">
                    <div className="text-xs uppercase tracking-widest text-gray-500">Grade</div>
                    <div className="mt-1 inline-flex items-center justify-center">
                      <span className="w-9 h-9 rounded-full flex items-center justify-center font-extrabold" style={{ background: data.color?.bg, color: data.color?.text }}>
                        {data.grade}
                      </span>
                    </div>
                  </div>
                  <div className="rounded-xl border border-gray-200 p-4 text-center">
                    <div className="text-xs uppercase tracking-widest text-gray-500">GPA</div>
                    <div className="text-2xl font-extrabold text-primary mt-1">{data.gpa}</div>
                  </div>
                </div>

                {data.isBasic ? (
                  <div className="mt-6 overflow-x-auto">
                    <table className="w-full text-sm border-collapse">
                      <thead>
                        <tr className="text-left text-xs uppercase tracking-widest text-gray-500 border-b border-gray-200">
                          <th className="py-2 pr-4">Subject</th>
                          {data.subjects[0]?.components.map((comp: any, i: number) => (
                            <th key={i} className="py-2 pr-4">{comp.label || comp.name}</th>
                          ))}
                          <th className="py-2 pr-4">Total</th>
                          <th className="py-2 pr-4">%</th>
                          <th className="py-2">Grade</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.subjects.map((subject: any, i: number) => (
                          <tr key={i} className="border-b border-gray-100 last:border-0">
                            <td className="py-3 pr-4 font-semibold text-gray-900">{subject.name}</td>
                            {subject.components.map((comp: any, j: number) => (
                              <td key={j} className="py-3 pr-4 text-gray-700">
                                {comp.earned}<span className="text-gray-500">/{comp.max}</span>
                              </td>
                            ))}
                            <td className="py-3 pr-4 font-semibold text-gray-900">{subject.earned}<span className="text-gray-500">/{subject.max}</span></td>
                            <td className="py-3 pr-4 text-gray-700">{subject.percentage}%</td>
                            <td className="py-3">
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold" style={{ background: subject.color?.bg, color: subject.color?.text }}>
                                {subject.grade}{subject.label !== "Fail" && subject.label !== "Excellent" ? ` · ${subject.label}` : subject.label === "Excellent" ? "" : ""}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="mt-6 overflow-x-auto">
                    <table className="w-full text-sm border-collapse">
                      <thead>
                        <tr className="text-left text-xs uppercase tracking-widest text-gray-500 border-b border-gray-200">
                          <th className="py-2 pr-4">Subject</th>
                          <th className="py-2 pr-4">Score</th>
                          <th className="py-2 pr-4">%</th>
                          <th className="py-2">Grade</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.subjects.map((subject: any, i: number) => (
                          <tr key={i} className="border-b border-gray-100 last:border-0">
                            <td className="py-3 pr-4 font-semibold text-gray-900">{subject.name}</td>
                            <td className="py-3 pr-4 text-gray-700">{subject.earned}<span className="text-gray-500">/{subject.max}</span></td>
                            <td className="py-3 pr-4 text-gray-700">{subject.percentage}%</td>
                            <td className="py-3">
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold" style={{ background: subject.color?.bg, color: subject.color?.text }}>
                                {subject.grade}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                <div className="mt-6 flex flex-wrap gap-2 text-xs text-gray-500">
                  <span>A: 70–100</span>·<span>B: 60–69</span>·<span>C: 50–59</span>·<span>D: 40–49</span>·<span>F: 0–39</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}
