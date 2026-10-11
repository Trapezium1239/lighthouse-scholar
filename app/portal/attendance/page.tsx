"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { PortalNav } from "@/components/PortalNav";
import { PHONE_KEY, withToken } from "@/lib/portalSession";

export default function PortalAttendancePage() {
  const router = useRouter();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let phone: string | null = null;
    try {
      phone = localStorage.getItem(PHONE_KEY);
    } catch (err) { console.warn("PortalAttendancePage failed to read phone", err); }
    if (!phone) {
      router.replace("/portal");
      return;
    }
    fetch(withToken(`/api/portal/attendance?phone=${encodeURIComponent(phone)}`), { cache: "no-store" })
      .then(async (res) => {
        const d = await res.json();
        if (res.status === 401) {
          router.replace("/portal");
          throw new Error("Session expired. Please sign in again.");
        }
        if (!res.ok) throw new Error(d.error || "Could not load attendance.");
        return d;
      })
      .then(setData)
      .catch((e: any) => setError(e.message))
      .finally(() => setLoading(false));
  }, [router]);

  const colorFor = (pct: number) => {
    if (pct >= 75) return { bg: "#dcfce7", text: "#166534" };
    if (pct >= 50) return { bg: "#fef9c3", text: "#854d0e" };
    return { bg: "#fee2e2", text: "#991b1b" };
  };

  return (
    <>
      <Header />
      <main className="min-h-screen bg-[#f8fafc] py-12">
        <div className="max-w-4xl mx-auto px-4">
          <Link href="/portal/dashboard" className="text-primary font-semibold hover:underline inline-flex items-center gap-1 mb-4">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
            Back to Dashboard
          </Link>
          <PortalNav current="/portal/attendance" />

          {loading && <div className="text-center py-20 text-gray-500">Loading your attendance…</div>}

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
                <h1 className="text-2xl font-extrabold" style={{ color: "#0B192C" }}>My Attendance</h1>
                <p className="text-sm text-gray-500 mt-1">Your class attendance records.</p>

                {(!data.attendance || data.attendance.length === 0) ? (
                  <div className="text-center py-16">
                    <div className="text-5xl mb-4">
                      <svg className="w-12 h-12 text-gray-300 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                      </svg>
                    </div>
                    <p className="text-lg font-medium text-gray-700">No attendance records yet</p>
                    <p className="text-sm text-gray-500 mt-1">Attendance will appear here as classes are recorded.</p>
                  </div>
                ) : (
                  <>
                    <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="rounded-xl border border-gray-200 p-4 text-center">
                        <div className="text-xs uppercase tracking-widest text-gray-400">Attendance Rate</div>
                        <div className="text-2xl font-extrabold mt-1" style={{ color: colorFor(data.percent).text }}>{data.percent}%</div>
                      </div>
                      <div className="rounded-xl border border-green-200 bg-green-50 p-4 text-center">
                        <div className="text-xs uppercase tracking-widest text-green-600">Present</div>
                        <div className="text-2xl font-extrabold text-green-700 mt-1">{data.present}</div>
                      </div>
                      <div className="rounded-xl border border-gray-200 p-4 text-center">
                        <div className="text-xs uppercase tracking-widest text-gray-400">Expected Days</div>
                        <div className="text-2xl font-extrabold text-primary mt-1">{data.expected}</div>
                      </div>
                    </div>

                    <div className="mt-6">
                      <div className="h-3 bg-gray-200 rounded-full overflow-hidden">
                        <div className="h-full rounded-full" style={{ width: `${data.percent}%`, background: colorFor(data.percent).bg }} />
                      </div>
                    </div>

                    <h2 className="mt-8 text-lg font-bold text-gray-800 mb-3">Records</h2>
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm border-collapse">
                        <thead>
                          <tr className="text-left text-xs uppercase tracking-widest text-gray-400 border-b border-gray-200">
                            <th className="py-2 pr-4">Date</th>
                            <th className="py-2 pr-4">Class / Session</th>
                            <th className="py-2">Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {data.attendance.map((a: any, i: number) => {
                            const present = a?.present !== false && a?.status !== "Absent";
                            return (
                              <tr key={i} className="border-b border-gray-100 last:border-0">
                                <td className="py-3 pr-4 text-gray-700">{a.date || a.day ? new Date(a.date || a.day).toLocaleDateString("en-GB") : "—"}</td>
                                <td className="py-3 pr-4 text-gray-700">{a.class || a.session || a.title || "—"}</td>
                                <td className="py-3">
                                  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold ${present ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"}`}>
                                    {present ? "Present" : "Absent"}
                                  </span>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}
