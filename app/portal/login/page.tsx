"use client";
import Link from "next/link";

const PORTAL_LOGIN = "/portal";

// Every portal sub-page bounces here when the session is missing or expired.
// This alias keeps old /portal/login bookmarks + deep links working instead
// of 404ing through not-found.tsx.
export default function PortalLoginAlias() {
  return (
    <main className="min-h-screen bg-[#f8fafc] py-16">
      <div className="max-w-md mx-auto px-4">
        <div className="bg-white rounded-2xl border border-gray-200 shadow-xl p-8 text-center">
          <h1 className="text-xl font-extrabold" style={{ color: "#0B192C" }}>Student Portal</h1>
          <p className="text-sm text-gray-500 mt-2">
            Your session expired or this link moved. Sign in again to continue.
          </p>
          <Link
            href={PORTAL_LOGIN}
            className="mt-6 inline-block py-3 px-8 rounded-xl text-white font-bold hover:opacity-90 transition-opacity"
            style={{ background: "linear-gradient(90deg,#0B192C,#1a2d4a)" }}
          >
            Go to Student Login
          </Link>
        </div>
      </div>
    </main>
  );
}
