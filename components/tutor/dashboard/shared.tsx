"use client";

export type Student = {
  phone: string; firstName: string; surname: string; course: string;
  scores: Record<string, Record<string, number>>;
  totalEarned: number; totalMax: number; cumulative: number; grade: string;
  typingSpeed?: string | number | null; typingAccuracy?: string | number | null;
};

export function Center({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: "#f4f6f9", padding: 24, textAlign: "center" }}>
      {children}
    </div>
  );
}

export function Card({ title, children, sub }: { title: string; children: React.ReactNode; sub?: string }) {
  return (
    <div style={{ background: "#fff", border: "1px solid #e5e7eb", borderRadius: 12, padding: 18, marginBottom: 16 }}>
      <h3 style={{ fontSize: "0.95rem", fontWeight: 800, color: "#0B192C", marginBottom: sub ? 2 : 10 }}>{title}</h3>
      {sub && <p style={{ fontSize: "0.76rem", color: "#6b7280", marginBottom: 10 }}>{sub}</p>}
      {children}
    </div>
  );
}

export function NoAssignment() {
  return (
    <Card title="No class assigned yet" sub="Your tutor account has been created but an admin hasn't assigned a course track to you yet.">
      <p style={{ fontSize: "0.85rem", color: "#6b7280" }}>
        Please contact an administrator to assign your course (Basic / Master / Professional Class) from the admin Settings → Tutors tab. You&apos;ll then be able to see and edit only your class&apos;s students, scores and attendance.
      </p>
    </Card>
  );
}

export function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div style={{ background: "#fff", border: "1px solid #e5e7eb", borderRadius: 10, padding: "10px 14px" }}>
      <div style={{ fontSize: "0.68rem", textTransform: "uppercase", letterSpacing: "0.04em", color: "#6b7280", fontWeight: 700 }}>{label}</div>
      <div style={{ fontSize: "1rem", fontWeight: 800, color: "#0B192C" }}>{value}</div>
      {sub && <div style={{ fontSize: "0.7rem", color: "#6b7280" }}>{sub}</div>}
    </div>
  );
}

export function gradeCSS(g: string) {
  switch (g) {
    case "A": return { bar: "#10b981" };
    case "B": return { bar: "#3b82f6" };
    case "C": return { bar: "#f59e0b" };
    case "D": return { bar: "#f97316" };
    default: return { bar: "#ef4444" };
  }
}
