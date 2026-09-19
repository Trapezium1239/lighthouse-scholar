"use client";

/**
 * The single year selector rendered by every records tab (roster & payment,
 * attendance, scores).
 *
 * It is deliberately dumb: the selected year and its setter come from
 * `useUnifiedYear()` in `lib/students.ts`, so all tabs read and write the same
 * persisted value and can never drift apart.
 */

import type { CSSProperties } from "react";
import { intakeYears, type StudentLike } from "@/lib/students";

export function YearFilterSelect<T extends StudentLike>({
  students,
  year,
  onChange,
  style,
}: {
  /** The full roster, used only to derive the list of available years. */
  students: T[];
  year: string;
  onChange: (year: string) => void;
  style?: CSSProperties;
}) {
  const years = intakeYears(students);

  return (
    <select
      aria-label="Filter records by year"
      value={year}
      onChange={(e) => onChange(e.target.value)}
      style={{
        padding: "7px 12px",
        borderRadius: 8,
        border: "1px solid #e2e8f0",
        background: "#fff",
        color: "#0B192C",
        fontSize: ".8rem",
        fontWeight: 700,
        cursor: "pointer",
        ...style,
      }}
    >
      <option value="all">All years</option>
      {years.map((y) => (
        <option key={y} value={y}>
          {y}
        </option>
      ))}
    </select>
  );
}