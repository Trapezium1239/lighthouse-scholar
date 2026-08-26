"use client";

import Link from "next/link";
import { useSecretAuth } from "@/lib/useSecretAuth.tsx";

export function Header() {
  const { isAdmin } = useSecretAuth();

  return (
    <header className="bg-primary text-white sticky top-0 z-30 shadow-sm" data-admin-trigger>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <Link href="/" className="flex items-center gap-2" aria-label="Lighthouse Intel Academy Home">
            <svg className="w-8 h-8 text-accent" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm-1-13h2v6h-2zm0 8h2v2h-2z"/>
            </svg>
            <span className="text-xl font-bold">Lighthouse Intel Academy</span>
          </Link>

          <nav className="hidden md:flex items-center gap-8">
            <Link href="/about/" className="text-gray-200 hover:text-white transition-colors">About</Link>
            <Link href="/team/" className="text-gray-200 hover:text-white transition-colors">Team</Link>
            <Link href="/courses/" className="text-gray-200 hover:text-white transition-colors font-medium">Courses</Link>
            <Link href="/register/" className="text-gray-200 hover:text-white transition-colors">Register</Link>
            <Link href="/community/" className="text-gray-200 hover:text-white transition-colors">Community</Link>
            <Link href="/showcase/" className="text-gray-200 hover:text-white transition-colors">Showcase</Link>
            <Link href="/verify/" className="text-gray-200 hover:text-white transition-colors">Verify</Link>
            <Link href="/contact/" className="text-gray-200 hover:text-white transition-colors">Contact</Link>
          </nav>

          <div className="flex items-center gap-4">
            <Link
              href="/register/"
              className="bg-accent text-primary px-5 py-2 rounded-lg font-semibold hover:bg-accent-dark transition-colors whitespace-nowrap"
            >
              Register Now
            </Link>
            {isAdmin && (
              <Link
                href="/admin/courses/"
                className="bg-white/10 text-white px-4 py-2 rounded-lg font-medium hover:bg-white/20 transition-colors whitespace-nowrap"
              >
                Admin
              </Link>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}