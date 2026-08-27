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
            <a
              href="https://whatsapp.com/channel/0029Vb98ToiDJ6H7DbFYFJ3j"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center gap-2 bg-green-600 text-white px-3 py-2 rounded-lg font-semibold hover:bg-green-500 transition-colors whitespace-nowrap"
              title="Follow the Lighthouse Intel Academy WhatsApp Channel"
            >
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.182.288-.448.396-.739.099-.297.099-.574-.058-.834-.149-.247-.394-.59-.728-.895-.333-.305-.688-.628-.94-.965-.25-.336-.47-.537-.67-.74-.199-.2-.401-.42-.607-.642-.206-.22-.418-.44-.63-.652-.21-.213-.422-.42-.636-.626-.214-.205-.425-.407-.637-.61-.212-.203-.423-.404-.636-.607-.213-.204-.424-.404-.636-.607-.213-.204-.424-.404-.636-.607-.213-.204-.424-.404-.636-.607l-.003-.003c-.148-.148-.296-.296-.444-.444-.148-.148-.296-.296-.444-.444-.148-.148-.296-.296-.444-.444-.148-.148-.296-.296-.444-.444-.148-.148-.296-.296-.444-.444z"/></svg>
              WhatsApp
            </a>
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