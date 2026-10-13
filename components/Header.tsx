"use client";
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faWhatsapp } from '@fortawesome/free-brands-svg-icons';

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useSecretAuth } from "@/lib/useSecretAuth.tsx";
import { Icon, type IconName } from "@/components/ui/icon";

const NAV_LINKS: { href: string; label: string; icon: IconName }[] = [
  { href: "/about", label: "About", icon: "lightbulb" },
  { href: "/courses", label: "Courses", icon: "bookOpen" },
  { href: "/resources", label: "Resources", icon: "file" },
  { href: "/materials", label: "Class Slides", icon: "filePowerpoint" },
  { href: "/team", label: "Team", icon: "users" },
  { href: "/typing-game", label: "Typing Game", icon: "keyboard" },
  { href: "/register", label: "Register", icon: "userPlus" },
  { href: "/portal", label: "Student Portal", icon: "graduationCap" },
  { href: "/tutor", label: "Tutor", icon: "userTie" },
  { href: "/community", label: "Community", icon: "comments" },
  { href: "/showcase", label: "Showcase", icon: "star" },
  { href: "/verify", label: "Verify", icon: "shield" },
  { href: "/contact", label: "Contact", icon: "envelope" },
];

export function Header() {
  const { isAdmin, isSuper, isTutor, tutorName, logoutAll } = useSecretAuth();
  const pathname = usePathname();
  const [navOpen, setNavOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    try {
      if (window.localStorage.getItem("site-sidebar-collapsed") === "1") setCollapsed(true);
    } catch {
      /* storage unavailable — default expanded */
    }
  }, []);

  useEffect(() => {
    document.documentElement.style.setProperty("--app-sidebar-w", collapsed ? "5rem" : "16rem");
  }, [collapsed]);

  const toggleCollapsed = () =>
    setCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem("site-sidebar-collapsed", next ? "1" : "0");
      } catch {
        /* ignore */
      }
      return next;
    });

  const mode = isSuper ? { label: "Super Admin", href: "/admin/", color: "#d97706", icon: "star" as IconName }
    : isAdmin ? { label: "Admin", href: "/admin/", color: "#0B192C", icon: "shield" as IconName }
    : isTutor ? { label: `Tutor${tutorName ? ` — ${tutorName}` : ""}`, href: "/tutor/", color: "#059669", icon: "bookOpen" as IconName }
    : null;

  const handleSignOut = () => {
    logoutAll();
    window.location.href = "/";
  };

  const isActive = (href: string) =>
    pathname === href || pathname === `${href}/` || (href !== "/" && pathname.startsWith(`${href}/`));

  return (
    <>
      <button
        type="button"
        onClick={() => setNavOpen(true)}
        aria-label="Open menu"
        className="fixed left-3 top-3 z-50 inline-flex h-11 w-11 items-center justify-center rounded-lg bg-primary text-white shadow-lg ring-1 ring-white/20 lg:hidden"
      >
        <Icon name="bars" size="lg" />
      </button>

      {navOpen && (
        <button
          type="button"
          aria-label="Close menu"
          onClick={() => setNavOpen(false)}
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
        />
      )}

      <aside
        data-site-sidebar
        className={`fixed left-0 top-0 bottom-0 z-50 flex w-64 flex-col bg-primary text-white shadow-xl transition-[width,transform] duration-200 lg:translate-x-0 ${
          collapsed ? "lg:w-20" : "lg:w-64"
        } ${navOpen ? "translate-x-0" : "-translate-x-full"}`}
      >
        <div className="flex h-16 shrink-0 items-center gap-2 border-b border-white/10 px-3">
          <Link href="/" className="flex min-w-0 flex-1 items-center justify-center" aria-label="Lighthouse Intel Academy Home">
            <Image
              src="/Logo.png"
              alt="Lighthouse Intel Academy"
              width={180}
              height={98}
              priority
              className={`h-9 w-auto object-contain ${collapsed ? "lg:hidden" : ""}`}
            />
            <span className={`hidden font-extrabold tracking-wide text-accent ${collapsed ? "lg:inline" : ""}`}>LI</span>
          </Link>
          <button
            type="button"
            onClick={toggleCollapsed}
            title={collapsed ? "Expand menu" : "Collapse menu"}
            aria-label={collapsed ? "Expand menu" : "Collapse menu"}
            className={`hidden h-9 w-9 shrink-0 items-center justify-center rounded-lg text-white/80 hover:bg-white/10 hover:text-white lg:inline-flex ${
              collapsed ? "mx-auto" : "ml-auto"
            }`}
          >
            <Icon name={collapsed ? "chevronRight" : "chevronLeft"} />
          </button>
          <button
            type="button"
            onClick={() => setNavOpen(false)}
            aria-label="Close menu"
            className="ml-auto inline-flex h-9 w-9 items-center justify-center rounded-lg text-white/80 hover:bg-white/10 hover:text-white lg:hidden"
          >
            <Icon name="xmark" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-2 py-3">
          <div className="space-y-1">
            {NAV_LINKS.map((link) => {
              const active = isActive(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  title={link.label}
                  onClick={() => setNavOpen(false)}
                  aria-current={active ? "page" : undefined}
                  className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors ${
                    collapsed ? "lg:justify-center" : ""
                  } ${
                    active
                      ? "bg-white font-bold text-primary"
                      : "font-medium text-white/85 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <Icon name={link.icon} className={`shrink-0 ${active ? "text-primary" : "text-white/70"}`} />
                  <span className={`truncate ${collapsed ? "lg:hidden" : ""}`}>{link.label}</span>
                </Link>
              );
            })}
          </div>
        </nav>

        <div className="shrink-0 space-y-2 border-t border-white/10 p-3">
          <a
            href="https://whatsapp.com/channel/0029Vb98ToiDJ6H7DbFYFJ3j"
            target="_blank"
            rel="noopener noreferrer"
            title="Follow the Lighthouse Intel Academy WhatsApp Channel"
            className={`flex items-center gap-3 rounded-lg bg-green-600 px-3 py-2 text-sm font-bold text-white transition-colors hover:bg-green-500 ${
              collapsed ? "lg:justify-center" : ""
            }`}
          >
            <FontAwesomeIcon icon={faWhatsapp} className="h-4 w-4 shrink-0" />
            <span className={`truncate ${collapsed ? "lg:hidden" : ""}`}>WhatsApp</span>
          </a>
          <Link
            href="/register"
            onClick={() => setNavOpen(false)}
            title="Register Now"
            className={`flex items-center gap-3 rounded-lg bg-accent px-3 py-2 text-sm font-bold text-primary transition-colors hover:bg-accent-dark ${
              collapsed ? "lg:justify-center" : ""
            }`}
          >
            <Icon name="userPlus" className="shrink-0" />
            <span className={`truncate ${collapsed ? "lg:hidden" : ""}`}>Register Now</span>
          </Link>
          {mode && (
            <>
              <Link
                href={mode.href}
                title={`You are in ${mode.label} mode`}
                className={`flex items-center gap-3 rounded-lg border-2 border-white/60 px-3 py-2 text-xs font-extrabold tracking-wide text-white transition-opacity hover:opacity-90 ${
                  collapsed ? "lg:justify-center" : ""
                }`}
                style={{ background: mode.color }}
              >
                <Icon name={mode.icon} className="shrink-0" />
                <span className={`truncate ${collapsed ? "lg:hidden" : ""}`}>{mode.label}</span>
              </Link>
              <button
                type="button"
                onClick={handleSignOut}
                title="Sign out of this mode"
                className={`flex w-full items-center gap-3 rounded-lg bg-red-600 px-3 py-2 text-sm font-extrabold text-white transition-colors hover:bg-red-500 ${
                  collapsed ? "lg:justify-center" : ""
                }`}
              >
                <Icon name="powerOff" className="shrink-0" />
                <span className={`truncate ${collapsed ? "lg:hidden" : ""}`}>Sign Out</span>
              </button>
            </>
          )}
        </div>
      </aside>
    </>
  );
}
