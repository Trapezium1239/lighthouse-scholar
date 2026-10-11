"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { getPortalToken, getPortalPhone, clearPortalSession } from "@/lib/portalSession";

const CARDS = [
  {
    href: "/typing-game",
    title: "Typing Game",
    description: "Play The Cyber-Courier: Planet Key-Pad — learn typing, mouse skills & keyboard navigation through 5 cyberpunk zones.",
    icon: (
      <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
      </svg>
    ),
  },
  {
    href: "/portal/scores",
    title: "Scores",
    description: "View your subject scores, grades, and GPA.",
    icon: (
      <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
      </svg>
    ),
  },
  {
    href: "/portal/payments",
    title: "Payments",
    description: "Check your fees, payments, and outstanding balance.",
    icon: (
      <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h.01M11 15h.01M8 21l-2-4H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v9a2 2 0 01-2 2h-1l-2 4" />
      </svg>
    ),
  },
  {
    href: "/portal/attendance",
    title: "Attendance",
    description: "Review your attendance records and percentage.",
    icon: (
      <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
      </svg>
    ),
  },
  {
    href: "/portal/transcript",
    title: "Transcript",
    description: "View and download your official transcript (PDF).",
    icon: (
      <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
      </svg>
    ),
  },
  {
    href: "/portal/materials",
    title: "Materials",
    description: "Access course materials and study resources.",
    icon: (
      <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
      </svg>
    ),
  },
  {
    href: "/portal/assignments",
    title: "Assignments",
    description: "View and submit your class assignments.",
    icon: (
      <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
      </svg>
    ),
  },
];

export default function PortalDashboardPage() {
  const router = useRouter();
  const [student, setStudent] = useState<any>(null);
  const [assignments, setAssignments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let phone: string | null = null;
    try {
      phone = getPortalPhone();
    } catch (err) { console.warn("PortalDashboard failed to read phone", err); }
    if (!phone) {
      router.replace("/portal/login");
      return;
    }
    fetch(`/api/portal/data?phone=${encodeURIComponent(phone)}&token=${encodeURIComponent(getPortalToken() || "")}`, { cache: "no-store" })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok || !data.ok) {
          if (res.status === 401) {
            clearPortalSession();
            router.replace("/portal/login");
          }
          setError(data.error || "Could not load your record.");
          return;
        }
        setStudent(data);
        return fetch(`/api/portal/assignments?phone=${encodeURIComponent(phone)}`, { cache: "no-store" });
      })
      .then((assignRes) => {
        if (assignRes && assignRes.ok) return assignRes.json();
        return null;
      })
      .then((assignData) => {
        if (assignData) setAssignments(assignData.assignments || []);
      })
      .catch((e: any) => setError(e.message || "Could not load your record."))
      .finally(() => setLoading(false));
  }, [router]);

  function signOut() {
    try {
      clearPortalSession();
    } catch (err) { console.warn("PortalDashboard failed to clear session", err); }
    router.replace("/portal/login");
  }

  const initials = student?.name
    ? student.name.split(/\s+/).map((w: string) => w[0]).filter(Boolean).slice(0, 2).join("").toUpperCase()
    : "?";

  return (
    <>
      <Header />
      <main className="min-h-screen bg-[#f8fafc] py-12">
        <div className="max-w-4xl mx-auto px-4">
          {loading && (
            <div className="text-center py-20 text-gray-500">Loading your dashboard…</div>
          )}

          {error && (
            <div className="bg-white rounded-2xl border border-gray-200 shadow-xl p-8 text-center">
              <p className="text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 mb-4">{error}</p>
              <Link href="/portal/login" className="text-primary underline font-semibold">Back to login</Link>
            </div>
          )}

          {!loading && !error && student && (
            <>
              <div className="bg-white rounded-2xl border border-gray-200 shadow-lg overflow-hidden mb-8">
                <div className="h-1.5 bg-primary" />
                <div className="p-6 flex flex-col sm:flex-row gap-5 items-start sm:items-center">
                  <div
                    className="w-16 h-16 rounded-2xl flex items-center justify-center text-2xl font-extrabold text-accent shrink-0"
                    style={{ background: "#0B192C" }}
                  >
                    {initials}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h1 className="text-2xl font-extrabold" style={{ color: "#0B192C" }}>Welcome, {student.name}</h1>
                    <div className="mt-1 flex flex-wrap gap-2">
                      <span className="text-xs font-semibold px-3 py-1 rounded-full bg-primary text-white">{student.course || "Course"}</span>
                      {student.intake && <span className="text-xs font-semibold px-3 py-1 rounded-full bg-accent/15 text-accent-dark">{student.intake}</span>}
                      {student.serial && (
                        <span className="text-xs font-semibold px-3 py-1 rounded-full bg-amber-100 text-amber-800" style={{ fontFamily: "monospace", letterSpacing: "0.04em" }}>
                          {student.serial}
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-gray-500 mt-2">
                      {student.average !== undefined && student.average > 0
                        ? `Current average: ${student.average}%${student.grade?.grade ? ` (Grade ${student.grade.grade})` : ""}`
                        : "Your academic record is ready to view."}
                    </p>

                  {/* Quick stats */}
                  {student.attendance && (
                    <div className="mt-4 flex flex-wrap gap-3">
                      {student.outstanding !== undefined && student.outstanding > 0 && (
                        <div className="flex-1 min-w-[140px] bg-red-50 border border-red-200 rounded-xl px-4 py-3">
                          <p className="text-xs font-semibold text-red-700 uppercase tracking-wide">Balance</p>
                          <p className="text-lg font-extrabold text-red-800 mt-1">
                            ₥{String(student.outstanding || 0).replace(/\D/g, "")}
                          </p>
                          <p className="text-xs text-red-600 mt-0.5">
                            of ₥{String(student.totalFee || 0).replace(/\D/g, "")}
                          </p>
                        </div>
                      )}
                      <div className="flex-1 min-w-[140px] bg-amber-50 border border-amber-200 rounded-xl px-4 py-3">
                        <p className="text-xs font-semibold text-amber-700 uppercase tracking-wide">Attendance</p>
                        <p className="text-lg font-extrabold text-amber-800 mt-1">
                          {student.attendance.percent}%
                        </p>
                        <p className="text-xs text-amber-600 mt-0.5">
                          {student.attendance.present} of {student.attendance.expected} sessions
                        </p>
                      </div>
                      {assignments.length > 0 && (
                        <div className="flex-1 min-w-[140px] bg-blue-50 border border-blue-200 rounded-xl px-4 py-3">
                          <p className="text-xs font-semibold text-blue-700 uppercase tracking-wide">Active Assignments</p>
                          <p className="text-lg font-extrabold text-blue-800 mt-1">
                            {assignments.filter((a) => a.status === "pending").length}
                          </p>
                          <p className="text-xs text-blue-600 mt-0.5">
                            awaiting your submission
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                  <button
                    onClick={signOut}
                    className="shrink-0 px-4 py-2 rounded-lg bg-red-600 text-white font-semibold hover:bg-red-700 transition-colors text-sm"
                  >
                    Sign Out
                  </button>
                </div>
                </div>
              </div>

              <h2 className="text-lg font-bold text-gray-800 mb-4">Your Portal</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {CARDS.map((card) => (
                  <Link
                    key={card.href}
                    href={card.href}
                    className="bg-white rounded-2xl border border-gray-200 shadow-sm hover:shadow-lg hover:-translate-y-0.5 transition-all p-6 flex items-start gap-4"
                  >
                    <div className="w-14 h-14 rounded-xl flex items-center justify-center text-primary shrink-0 bg-primary/5">
                      {card.icon}
                    </div>
                    <div>
                      <h3 className="font-bold text-gray-900">{card.title}</h3>
                      <p className="text-sm text-gray-500 mt-1">{card.description}</p>
                    </div>
                  </Link>
                ))}
              </div>
            </>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}
