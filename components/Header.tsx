"use client";
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faWhatsapp } from '@fortawesome/free-brands-svg-icons';

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useSecretAuth } from "@/lib/useSecretAuth.tsx";
import { Icon, type IconName } from "@/components/ui/icon";

const NAV_LINKS = [
  { href: "/about", label: "About" },
  { href: "/courses", label: "Courses" },
  { href: "/resources", label: "Resources" },
  { href: "/materials", label: "Class Slides" },
  { href: "/team", label: "Team" },
  { href: "/typing-game", label: "Typing Game" },
  { href: "/register", label: "Register" },
  { href: "/portal", label: "Student Portal" },
  { href: "/tutor", label: "Tutor" },
  { href: "/community", label: "Community" },
  { href: "/showcase", label: "Showcase" },
  { href: "/verify", label: "Verify" },
  { href: "/contact", label: "Contact" },
];

export function Header() {
  const { isAdmin, isSuper, isTutor, tutorName, logoutAll } = useSecretAuth();
  const [open, setOpen] = useState(false);

  const mode = isSuper ? { label: "Super Admin", href: "/admin/", color: "#d97706", icon: "star" as IconName }
    : isAdmin ? { label: "Admin", href: "/admin/", color: "#0B192C", icon: "shield" as IconName }
    : isTutor ? { label: `Tutor${tutorName ? ` — ${tutorName}` : ""}`, href: "/tutor/", color: "#059669", icon: "bookOpen" as IconName }
    : null;

  const handleSignOut = () => {
    logoutAll();
    window.location.href = "/";
  };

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
              <FontAwesomeIcon icon={faWhatsapp} className="w-4 h-4" />
              WhatsApp
            </a>
            <Link
              href="/register"
              className="bg-accent text-primary px-5 py-2 rounded-lg font-semibold hover:bg-accent-dark transition-colors whitespace-nowrap"
            >
              Register Now
            </Link>
            {mode && (
              <>
                <Link
                  href={mode.href}
                  className="text-white px-4 py-2 rounded-lg font-extrabold hover:opacity-90 transition-opacity whitespace-nowrap shadow-lg border-2 border-white/60 text-xs sm:text-sm tracking-wide"
                  style={{ background: mode.color }}
                  title={`You are in ${mode.label} mode`}
                >
                  <Icon name={mode.icon} className="mr-1" />
                  {mode.label}
                </Link>
                <button
                  onClick={handleSignOut}
                  className="bg-red-600 text-white font-extrabold px-5 py-2 rounded-lg hover:bg-red-700 transition-colors whitespace-nowrap text-xs sm:text-sm shadow-lg ring-2 ring-red-300 animate-pulse"
                  title="Sign out of this mode (no secret needed)"
                >
                  Sign Out
                </button>
              </>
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
            {mode && (
              <div className="mt-2 pt-3 border-t border-white/10 flex flex-col gap-2">
                <Link
                  href={mode.href}
                  onClick={() => setOpen(false)}
                  className="px-3 py-3 rounded-lg text-white font-extrabold text-center hover:opacity-90 transition-opacity border-2 border-white/60 tracking-wide"
                  style={{ background: mode.color }}
                >
                  <Icon name={mode.icon} className="mr-1" />
                  {mode.label}
                </Link>
                <button
                  onClick={() => { setOpen(false); handleSignOut(); }}
                  className="px-3 py-3 rounded-lg bg-red-600 text-white font-extrabold hover:bg-red-700 transition-colors animate-pulse"
                >
                  Sign Out
                </button>
              </div>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}