import Link from "next/link";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";

const PORTAL_LINKS = [
  { href: "/portal/scores", title: "Scores", desc: "Subject scores, grades and GPA" },
  { href: "/portal/payments", title: "Payments", desc: "Fees, payments and balance" },
  { href: "/portal/attendance", title: "Attendance", desc: "Records and percentage" },
  { href: "/portal/transcript", title: "Transcript", desc: "Official transcript (PDF)" },
  { href: "/portal/materials", title: "Materials", desc: "Course materials for your class" },
  { href: "/portal/assignments", title: "Assignments", desc: "Your assignments, answers and grades" },
];

export function PortalNav({ current }: { current: string }) {
  return (
    <nav aria-label="Student portal sections" className="mt-6 flex flex-wrap gap-2">
      {PORTAL_LINKS.map((l) => {
        const active = current === l.href;
        return (
          <Link
            key={l.href}
            href={l.href}
            aria-current={active ? "page" : undefined}
            title={l.desc}
            className={`px-3 py-2 rounded-lg text-xs font-bold transition-colors ${
              active
                ? "bg-primary text-white"
                : "bg-gray-100 text-gray-700 hover:bg-gray-200"
            }`}
          >
            {l.title}
          </Link>
        );
      })}
    </nav>
  );
}

export function PortalBackLink({ fallback = "/portal/dashboard" }: { fallback?: string }) {
  return (
    <Link
      href={fallback}
      className="text-primary font-semibold hover:underline inline-flex items-center gap-1 mb-6"
    >
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
      </svg>
      Back to Dashboard
    </Link>
  );
}

export function PortalShell({
  children,
  current,
  title,
  subtitle,
}: {
  children: React.ReactNode;
  current: string;
  title: string;
  subtitle?: string;
}) {
  return (
    <>
      <Header />
      <main className="min-h-screen bg-[#f8fafc] py-12">
        <div className="max-w-4xl mx-auto px-4">
          <PortalBackLink />
          <div className="bg-white rounded-2xl border border-gray-200 shadow-lg overflow-hidden">
            <div className="h-1.5 bg-primary" style={{ background: "linear-gradient(90deg,#0B192C,#C9A227)" }} />
            <div className="p-6">
              <h1 className="text-2xl font-extrabold" style={{ color: "#0B192C" }}>{title}</h1>
              {subtitle && <p className="text-sm text-gray-500 mt-1">{subtitle}</p>}
              <PortalNav current={current} />
              <div className="mt-6">{children}</div>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
