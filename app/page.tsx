import Link from "next/link";

export default function HomePage() {
  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      <header style={{ background: "#0B192C", color: "#fff", padding: "1.5rem 2rem", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <h1 style={{ margin: 0, fontSize: "1.5rem", fontWeight: 700 }}>Lighthouse Intel Academy</h1>
        <nav style={{ display: "flex", gap: "1.5rem" }}>
          <Link href="/courses/" style={{ color: "#fff", textDecoration: "none" }}>Courses</Link>
          <Link href="/admin/courses/" style={{ color: "#C9A227", textDecoration: "none" }}>Admin</Link>
        </nav>
      </header>
      <main style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "4rem 2rem", textAlign: "center" }}>
        <h2 style={{ fontSize: "3rem", fontWeight: 800, marginBottom: "1rem", color: "#0B192C" }}>Empowering Future Tech Leaders</h2>
        <p style={{ fontSize: "1.25rem", color: "#6b7280", maxWidth: "600px", marginBottom: "2rem" }}>
          World-class education and mentorship to help you build the skills that matter.
        </p>
        <Link href="/courses/" style={{ background: "#0B192C", color: "#fff", padding: "1rem 2.5rem", borderRadius: "10px", textDecoration: "none", fontWeight: 600, fontSize: "1.1rem" }}>
          Explore Courses
        </Link>
      </main>
      <footer style={{ background: "#f9fafb", padding: "1.5rem 2rem", textAlign: "center", color: "#9ca3af", fontSize: "0.9rem" }}>
        &copy; {new Date().getFullYear()} Lighthouse Intel Academy. All rights reserved.
      </footer>
    </div>
  );
}
