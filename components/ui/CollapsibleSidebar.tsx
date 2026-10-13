"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Icon, type IconName } from "@/components/ui/icon";

export interface SidebarItem {
  id: string;
  label: string;
  icon: IconName;
}

export interface SidebarGroup {
  label?: string;
  items: SidebarItem[];
}

interface CollapsibleSidebarProps {
  groups: SidebarGroup[];
  active: string;
  onSelect: (id: string) => void;
  title: string;
  subtitle?: string;
  storageKey?: string;
  offsetHeader?: boolean;
  footer?: ReactNode;
  children: ReactNode;
}

export function CollapsibleSidebar({
  groups,
  active,
  onSelect,
  title,
  subtitle,
  storageKey = "ls-sidebar-collapsed",
  offsetHeader = false,
  footer,
  children,
}: CollapsibleSidebarProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    try {
      if (window.localStorage.getItem(storageKey) === "1") setCollapsed(true);
    } catch {
      /* storage unavailable — default expanded */
    }
  }, [storageKey]);

  const toggleCollapsed = () =>
    setCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(storageKey, next ? "1" : "0");
      } catch {
        /* ignore */
      }
      return next;
    });

  const select = (id: string) => {
    onSelect(id);
    setMobileOpen(false);
  };

  const sticky = offsetHeader
    ? "md:top-16 md:h-[calc(100vh-4rem)]"
    : "md:top-0 md:h-screen";

  return (
    <div className="flex min-h-screen items-start">
      <aside
        className={`fixed left-0 top-0 bottom-0 z-50 flex w-64 flex-col bg-[#0B192C] text-white shadow-xl transition-transform duration-200 md:sticky md:bottom-auto md:translate-x-0 md:z-30 md:shadow-none ${sticky} ${
          collapsed ? "md:w-20" : "md:w-64"
        } ${mobileOpen ? "translate-x-0" : "-translate-x-full"}`}
      >
        <div className="flex h-16 shrink-0 items-center gap-2 border-b border-white/10 px-3">
          {!collapsed && (
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-extrabold text-white">{title}</div>
              {subtitle && <div className="truncate text-[11px] text-white/60">{subtitle}</div>}
            </div>
          )}
          <button
            type="button"
            onClick={toggleCollapsed}
            title={collapsed ? "Expand menu" : "Collapse menu"}
            aria-label={collapsed ? "Expand menu" : "Collapse menu"}
            className={`mx-auto hidden h-9 w-9 items-center justify-center rounded-lg text-white/80 hover:bg-white/10 hover:text-white md:inline-flex ${
              collapsed ? "" : "ml-auto"
            }`}
          >
            <Icon name={collapsed ? "chevronRight" : "chevronLeft"} />
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Close menu"
            className="ml-auto inline-flex h-9 w-9 items-center justify-center rounded-lg text-white/80 hover:bg-white/10 hover:text-white md:hidden"
          >
            <Icon name="xmark" />
          </button>
        </div>

        <nav className="flex-1 space-y-4 overflow-y-auto px-2 py-3">
          {groups.map((group, gi) => (
            <div key={group.label ?? gi}>
              {group.label && !collapsed && (
                <div className="mb-1 px-2 text-[10px] font-extrabold uppercase tracking-wider text-white/40">
                  {group.label}
                </div>
              )}
              {group.label && collapsed && gi > 0 && <div className="mx-2 my-2 border-t border-white/10" />}
              <div className="space-y-1">
                {group.items.map((item) => {
                  const isActive = active === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => select(item.id)}
                      title={item.label}
                      className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors ${
                        collapsed ? "justify-center" : ""
                      } ${
                        isActive
                          ? "bg-white font-bold text-[#0B192C]"
                          : "font-medium text-white/80 hover:bg-white/10 hover:text-white"
                      }`}
                    >
                      <Icon name={item.icon} className={`shrink-0 ${isActive ? "text-[#0B192C]" : "text-white/70"}`} />
                      {!collapsed && <span className="truncate">{item.label}</span>}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {footer && <div className="shrink-0 border-t border-white/10 p-3">{footer}</div>}
      </aside>

      {mobileOpen && (
        <button
          type="button"
          aria-label="Close menu"
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-40 bg-black/40 md:hidden"
        />
      )}

      <main className="min-w-0 flex-1">{children}</main>

      <button
        type="button"
        onClick={() => setMobileOpen(true)}
        aria-label="Open menu"
        className="fixed bottom-4 left-4 z-40 inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#0B192C] text-white shadow-lg ring-1 ring-white/20 md:hidden"
      >
        <Icon name="bars" size="lg" />
      </button>
    </div>
  );
}
