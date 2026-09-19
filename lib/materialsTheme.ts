/** Portal materials — per-class visual theme. Each course gets its own colour
 * palette, icon, layout mode, and arrangement so students can tell at a glance
 * which class's materials they're viewing. The data model (course_materials KV)
 * is untouched — only the presentation layer changes. */

export type LayoutMode = "sidebar" | "rail" | "grid";

export interface ClassTheme {
  name: string;
  label: string;
  headerGradient: string;
  brand: string;
  accent: string;
  surface: string;
  muted: string;
  typeChips: Record<string, { bg: string; text: string }>;
  layout: LayoutMode;
  icon: string;
  subtitle: string;
  card: { radius: number; padding: number; gap: number };
}

export const CLASS_THEMES: Record<string, ClassTheme> = {
  "Basic Class": {
    name: "Basic Class",
    label: "Basic Class",
    headerGradient: "linear-gradient(135deg, #0B192C 0%, #1e3a8a 100%)",
    brand: "#0B192C",
    accent: "#2563EB",
    surface: "#FFFFFF",
    muted: "#64748B",
    typeChips: {
      All: { bg: "#EFF6FF", text: "#1E40AF" },
      Slides: { bg: "#EFF6FF", text: "#1E40AF" },
      Notes: { bg: "#EFF6FF", text: "#1E40AF" },
      "Class Notes": { bg: "#EFF6FF", text: "#1E40AF" },
      Assignments: { bg: "#FEF3C7", text: "#92400E" },
      "Study Guide": { bg: "#F3E8FF", text: "#6B21A8" },
      Video: { bg: "#FEE2E2", text: "#991B1B" },
      Audio: { bg: "#E0E7FF", text: "#3730A3" },
      Document: { bg: "#F0F4FF", text: "#1E3A8A" },
      Link: { bg: "#F0FDF4", text: "#166534" },
      Resource: { bg: "#F0F4FF", text: "#1E3A8A" },
    },
    layout: "sidebar",
    icon: "\uD83D\uDCD6",
    subtitle: "Foundations, slides and study notes",
    card: { radius: 12, padding: 16, gap: 14 },
  },
  "Master Class": {
    name: "Master Class",
    label: "Master Class",
    headerGradient: "linear-gradient(135deg, #713F12 0%, #C9A227 100%)",
    brand: "#713F12",
    accent: "#C9A227",
    surface: "#FFFBEB",
    muted: "#92400E",
    typeChips: {
      All: { bg: "#FEF3C7", text: "#78350F" },
      Slides: { bg: "#FEF3C7", text: "#78350F" },
      Notes: { bg: "#FEF3C7", text: "#78350F" },
      "Class Notes": { bg: "#FEF3C7", text: "#78350F" },
      Assignments: { bg: "#FCE7F3", text: "#9D174D" },
      "Study Guide": { bg: "#E0E7FF", text: "#3730A3" },
      Video: { bg: "#FEE2E2", text: "#991B1B" },
      Audio: { bg: "#CFFAFE", text: "#047857" },
      Document: { bg: "#FEF3C7", text: "#78350F" },
      Link: { bg: "#F0FDF4", text: "#166534" },
      Resource: { bg: "#FEF3C7", text: "#78350F" },
    },
    layout: "rail",
    icon: "\uD83D\uDC69\u200D\uD83C\uDCCB",
    subtitle: "Premium sessions, tutor slides and deep-dive notes",
    card: { radius: 16, padding: 20, gap: 18 },
  },
  "Professional Class": {
    name: "Professional Class",
    label: "Professional Class",
    headerGradient: "linear-gradient(135deg, #022C22 0%, #059669 100%)",
    brand: "#022C22",
    accent: "#059669",
    surface: "#ECFDF5",
    muted: "#065F46",
    typeChips: {
      All: { bg: "#D1FAE5", text: "#065F46" },
      Slides: { bg: "#D1FAE5", text: "#065F46" },
      Notes: { bg: "#D1FAE5", text: "#065F46" },
      "Class Notes": { bg: "#D1FAE5", text: "#065F46" },
      Assignments: { bg: "#FEF3C7", text: "#78350F" },
      "Study Guide": { bg: "#E0E7FF", text: "#3730A3" },
      Video: { bg: "#FEE2E2", text: "#991B1B" },
      Audio: { bg: "#CFFAFE", text: "#047857" },
      Document: { bg: "#D1FAE5", text: "#065F46" },
      Link: { bg: "#F0FDF4", text: "#166534" },
      Resource: { bg: "#D1FAE5", text: "#065F46" },
    },
    layout: "grid",
    icon: "\uD83D\uDCBC",
    subtitle: "Career-focused resources, case studies and reference packs",
    card: { radius: 10, padding: 14, gap: 12 },
  },
};

export const FALLBACK_THEME: ClassTheme = {
  name: "Course",
  label: "My Course",
  headerGradient: "linear-gradient(135deg, #0B192C 0%, #1e3a5f 100%)",
  brand: "#0B192C",
  accent: "#C9A227",
  surface: "#FFFFFF",
  muted: "#64748B",
  typeChips: {
    All: { bg: "#F1F5F9", text: "#334155" },
    Slides: { bg: "#F1F5F9", text: "#334155" },
    Notes: { bg: "#F1F5F9", text: "#334155" },
    "Class Notes": { bg: "#F1F5F9", text: "#334155" },
    Assignments: { bg: "#F1F5F9", text: "#334155" },
    "Study Guide": { bg: "#F1F5F9", text: "#334155" },
    Video: { bg: "#FEE2E2", text: "#991B1B" },
    Audio: { bg: "#E0E7FF", text: "#3730A3" },
    Document: { bg: "#F1F5F9", text: "#334155" },
    Link: { bg: "#F0FDF4", text: "#166534" },
    Resource: { bg: "#F1F5F9", text: "#334155" },
  },
  layout: "sidebar",
  icon: "\uD83D\uDCD6",
  subtitle: "Course materials and study resources",
  card: { radius: 12, padding: 16, gap: 14 },
};

export function themeFor(course: string | null | undefined): ClassTheme {
  if (!course) return FALLBACK_THEME;
  return (CLASS_THEMES as any)[course] ?? FALLBACK_THEME;
}

export function deriveTypeFilters(materials: any[]): string[] {
  const types = new Set<string>();
  for (const m of materials) {
    const t = String(m.type || "Document").trim();
    if (t) types.add(t);
  }
  const order = [
    "All", "Slides", "Notes", "Class Notes", "Assignments",
    "Study Guide", "Video", "Audio", "Document", "Link", "Resource",
  ];
  return order.filter((t) => types.has(t) || t === "All");
}