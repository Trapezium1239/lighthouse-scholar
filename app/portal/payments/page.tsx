"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { PortalNav } from "@/components/PortalNav";
import { PHONE_KEY, withToken } from "@/lib/portalSession";

const fmt = (n: number) => new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0 }).format(n || 0);

export default function PortalPaymentsPage() {
  const router = useRouter();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let phone: string | null = null;
    try {
      phone = localStorage.getItem(PHONE_KEY);
    } catch {}
    if (!phone) {
      router.replace("/portal");
      return;
    }
    fetch(withToken(`/api/portal/payments?phone=${encodeURIComponent(phone)}`), { cache: "no-store" })
      .then(async (res) => {
        const d = await res.json();
        if (res.status === 401) {
          router.replace("/portal");
          throw new Error("Session expired. Please sign in again.");
        }
        if (!res.ok) throw new Error(d.error || "Could not load payments.");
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
          <PortalNav current="/portal/payments" />

          {loading && <div className="text-center py-20 text-gray-500">Loading your payments…</div>}

          {error && (
            <div className="bg-white rounded-2xl border border-gray-200 shadow-xl p-8 text-center">
              <p className="text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 mb-4">{error}</p>
              <Link href="/portal/dashboard" className="text-primary underline font-semibold">Back to dashboard</Link>
            </div>
          )}

          {!loading && !error && data && (
            <div className="bg-white rounded-2xl border border-gray-200 shadow-lg overflow-hidden">
              <div className="h-1.5 bg-primary" style={{ background: "linear-gradient(90deg,#0B192C,#C9A227)" }} />
              <div className="p-6">
                <h1 className="text-2xl font-extrabold" style={{ color: "#0B192C" }}>My Payments</h1>
                <p className="text-sm text-gray-500 mt-1">Fee balance and payment history.</p>

                <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="rounded-xl border border-gray-200 p-4 text-center">
                    <div className="text-xs uppercase tracking-widest text-gray-400">Total Fee</div>
                    <div className="text-xl font-extrabold text-primary mt-1">{fmt(data.totalFee)}</div>
                  </div>
                  <div className="rounded-xl border border-green-200 bg-green-50 p-4 text-center">
                    <div className="text-xs uppercase tracking-widest text-green-600">Total Paid</div>
                    <div className="text-xl font-extrabold text-green-700 mt-1">{fmt(data.paidAmount)}</div>
                  </div>
                  <div className={`rounded-xl border p-4 text-center ${data.outstanding > 0 ? "border-amber-200 bg-amber-50" : "border-gray-200 bg-white"}`}>
                    <div className={`text-xs uppercase tracking-widest ${data.outstanding > 0 ? "text-amber-600" : "text-gray-400"}`}>Outstanding</div>
                    <div className={`text-xl font-extrabold mt-1 ${data.outstanding > 0 ? "text-amber-700" : "text-green-700"}`}>
                      {data.outstanding > 0 ? fmt(data.outstanding) : "Fully Paid ✓"}
                    </div>
                  </div>
                </div>

                <div className="mt-6">
                  <div className="flex justify-between text-sm font-semibold text-gray-600 mb-1">
                    <span>Payment completion</span>
                    <span>{data.percent}%</span>
                  </div>
                  <div className="h-3 bg-gray-200 rounded-full overflow-hidden">
                    <div className="h-full rounded-full" style={{ width: `${data.percent}%`, background: "linear-gradient(90deg,#0B192C,#C9A227)" }} />
                  </div>
                </div>

                <h2 className="mt-8 text-lg font-bold text-gray-800 mb-3">Payment History</h2>
                {data.payments && data.payments.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm border-collapse">
                      <thead>
                        <tr className="text-left text-xs uppercase tracking-widest text-gray-400 border-b border-gray-200">
                          <th className="py-2 pr-4">Date</th>
                          <th className="py-2 pr-4">Amount</th>
                          <th className="py-2">Reference</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.payments.map((p: any, i: number) => (
                          <tr key={i} className="border-b border-gray-100 last:border-0">
                            <td className="py-3 pr-4 text-gray-700">{p.date || p.paidAt || p.createdAt ? new Date(p.date || p.paidAt || p.createdAt).toLocaleDateString("en-GB") : "—"}</td>
                            <td className="py-3 pr-4 font-semibold text-gray-900">{fmt(Number(p.amount) || 0)}</td>
                            <td className="py-3 text-gray-500 font-mono text-xs">{p.reference || p.ref || "—"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="text-center py-10 text-gray-500">No payments recorded yet.</div>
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
