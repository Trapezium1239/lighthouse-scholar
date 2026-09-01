"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useSecretAuth } from "@/lib/useSecretAuth.tsx";

const NAV_LINKS = [
  { href: "/about/", label: "About" },
  { href: "/team/", label: "Team" },
  { href: "/courses/", label: "Courses" },
  { href: "/register/", label: "Register" },
  { href: "/tutor/", label: "Tutor" },
  { href: "/community/", label: "Community" },
  { href: "/showcase/", label: "Showcase" },
  { href: "/verify/", label: "Verify" },
  { href: "/contact/", label: "Contact" },
];

export function Header() {
  const { isAdmin } = useSecretAuth();
  const [open, setOpen] = useState(false);

  return (
    <header className="bg-primary text-white sticky top-0 z-30 shadow-sm" data-admin-trigger>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-3">
          <Link href="/" className="flex items-center gap-2 min-w-0" aria-label="Lighthouse Intel Academy Home">
            <Image
              src="/Logo.png"
              alt="Lighthouse Intel Academy"
              width={180}
              height={98}
              priority
              className="h-10 w-auto object-contain"
            />
          </Link>

          <nav className="hidden lg:flex items-center gap-6 shrink-0 text-white/90">
            {NAV_LINKS.map((link) => (
              <Link key={link.href} href={link.href} className="hover:text-accent transition-colors">
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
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
            <button
              onClick={() => setOpen(!open)}
              className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg text-white hover:bg-white/10 transition-colors"
              aria-label={open ? "Close menu" : "Open menu"}
              aria-expanded={open}
            >
              {open ? (
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
              ) : (
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" /></svg>
              )}
            </button>
          </div>
        </div>
      </div>

      {open && (
        <div className="lg:hidden bg-primary border-t border-white/10">
          <nav className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col gap-1">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className="px-3 py-2.5 rounded-lg text-white/90 hover:text-accent hover:bg-white/5 transition-colors"
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>
      )}
    </header>
  );
}