/**
 * Shared student types, helpers and React hooks for the admin dashboard.
 *
 * Every admin tab (roster, attendance, scores) imports from here so the
 * Student shape is a single source of truth and tabs can share utilities
 * such as record-key resolution, year filtering and sorting.
 */

import { useState, useEffect, useCallback } from "react";

// ─── Student ──────────────────────────────────────────────────────────────────

export interface Student {
  id: string;
  /** Combined display name: `${firstName} ${surname}`. */
  name: string;
  firstName: string;
  surname: string;
  /** Course / track label (e.g. "Basic Class", "Professional Tier 1"). */
  course: string;
  /** The 11-digit phone number — also doubles as the portal login identifier. */
  phone: string;
  /** Academic year / intake label (e.g. "2023", "2024"). */
  intake?: string;
  /** Unique serial printed on certificates. */
  serial?: string;
  /** Total fee in Naira (or other currency unit). */
  totalFee?: number;
  /** Sum of all recorded payments. */
  paidAmount?: number;
  /** Individual payment records. */
  payments?: Payment[];
  /** Free-form scores object — shape depends on the course config. */
  scores?: Record<string, any>;
  /** Computed attendance percentage 0–100. */
  attendanceRate?: number;
  /** When true the record cannot be edited by tutors. */
  locked?: boolean;
  /** ISO timestamp of the last update. */
  updatedAt?: string;
  /** Extra fields that may be present on records imported from CSV / Google Forms. */
  [key: string]: any;
}

export interface Payment {
  id: string;
  amount: number;
  reference: string;
  date: string;
}

// ─── Record-key resolution ────────────────────────────────────────────────────
//
// Two students may share one phone number (siblings on one line, or one
// person enrolled in two courses). In that case the *id* must be used as the
// key for attendance, payments, scores etc. When the phone is unique across
// the current roster the phone can be used as a short-hand key.

/**
 * Structural minimum every tab's local Student shape satisfies. Keeping the
 * helpers generic means components can define their own (smaller) interfaces
 * without having to import the full `Student` type.
 */
export interface StudentLike {
  id: string;
  phone?: string;
  firstName?: string;
  surname?: string;
  course?: string;
  intake?: string;
  [key: string]: any;
}

export function recKeyOf<T extends StudentLike>(roster: T[], student: T): string {
  if (!student.phone) return student.id;
  const duplicates = roster.filter((s) => s.phone === student.phone);
  return duplicates.length > 1 ? student.id : student.phone;
}


// ─── Sorting & filtering ───────────────────────────────────────────────────────

/**
 * Sort students consistently across every tab:
 *   1. intake year (newest first)
 *   2. surname (A→Z)
 *   3. firstName (A→Z)
 */
export function sortStudents<T extends StudentLike>(list: T[]): T[] {
  return [...list].sort((a, b) => {
    const aIntake = (a.intake || "").toString();
    const bIntake = (b.intake || "").toString();
    if (aIntake !== bIntake) return bIntake.localeCompare(aIntake);
    const bySurname = (a.surname || "").localeCompare(b.surname || "");
    if (bySurname !== 0) return bySurname;
    return (a.firstName || "").localeCompare(b.firstName || "");
  });
}

/** Derive the set of distinct intake years present in the roster (newest first). */
export function intakeYears<T extends StudentLike>(list: T[]): string[] {
  const years = new Set<string>();
  for (const s of list) {
    const y = s.intake ? String(s.intake).trim() : "";
    if (/^\d{4}$/.test(y)) years.add(y);
  }
  return Array.from(years).sort().reverse();
}

/** Keep only students whose intake matches `year` (or all when `"all"`). */
export function filterByIntake<T extends StudentLike>(list: T[], year: string): T[] {
  if (year === "all") return list;
  return list.filter((s) => String(s.intake || "") === year);
}

/** Reverse lookup: given a key (phone or id) return the matching student or null. */
export function studentByKey<T extends StudentLike>(roster: T[], key: string): T | null {
  return roster.find((s) => s.id === key || s.phone === key) ?? null;
}

// ─── Unified year selector (shared by every records tab) ───────────────────────
//
// There is ONE record set. It simply *appears* in different places: pick 2023
// once and the roster/payment sheet, the attendance register and the score sheet
// all show the same 2023 students, in the same order. This module is the single
// source of truth for that choice.
//
// The selection persists to localStorage and is broadcast on a window event, so
// switching tabs — or another browser tab entirely — keeps them in lock-step.

export const YEAR_FILTER_KEY = "lia_admin_year_filter";
export const YEAR_FILTER_EVENT = "lia-admin-year-change";

/** Current selection, never throws (private-mode safe). */
function readStoredYear(): string {
  try {
    return localStorage.getItem(YEAR_FILTER_KEY) || "all";
  } catch {
    return "all";
  }
}

/** Set the active intake year for every records tab. Pass "all" to clear it. */
export function setUnifiedYear(year: string): void {
  try {
    if (!year || year === "all") localStorage.removeItem(YEAR_FILTER_KEY);
    else localStorage.setItem(YEAR_FILTER_KEY, year);
  } catch (err) {
    console.warn("Could not persist intake-year filter:", err);
  }

  // Same-tab listeners don't receive `storage` events, so fire our own.
  try {
    window.dispatchEvent(new CustomEvent(YEAR_FILTER_EVENT, { detail: year || "all" }));
  } catch (err) {
    console.warn("Could not dispatch year-filter event:", err);
  }
}

/**
 * Read the shared intake-year filter, and get the setter to change it.
 *
 * Starts as "all" so the first client render matches the server output, then
 * adopts the stored value in an effect (avoids hydration mismatches).
 */
export function useUnifiedYear(): [string, (year: string) => void] {
  const [year, setYear] = useState<string>("all");

  useEffect(() => {
    setYear(readStoredYear());

    const onCustom = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      setYear(typeof detail === "string" && detail ? detail : readStoredYear());
    };
    const onStorage = (e: StorageEvent) => {
      if (!e.key || e.key === YEAR_FILTER_KEY) setYear(readStoredYear());
    };

    window.addEventListener(YEAR_FILTER_EVENT, onCustom);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(YEAR_FILTER_EVENT, onCustom);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const update = useCallback((y: string) => setUnifiedYear(y), []);
  return [year, update];
}

/**
 * The single canonical view of a roster that every tab renders:
 * one list, filtered to the chosen year, sorted identically.
 */
export function unifiedRoster<T extends StudentLike>(list: T[], year: string): T[] {
  return sortStudents(filterByIntake(list, year));
}
