"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

interface Course {
  id: string;
  slug: string;
  title: string;
  shortDescription: string;
  heroImage: string;
  price: number;
  currency: string;
  duration: string;
  level: string;
  instructorIds: string[];
}

export default function CoursesPage() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/public/courses")
      .then(r => r.json())
      .then(setCourses)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      <header style={{ background: "#0B192C", color: "#fff", padding: "1.5rem 2rem", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <Link href="/" style={{ color: "#fff", textDecoration: "none", fontSize: "1.5rem", fontWeight: 700 }}>Lighthouse Intel Academy</Link>
        <nav style={{ display: "flex", gap: "1.5rem" }}>
          <Link href="/courses/" style={{ color: "#C9A227", textDecoration: "none", fontWeight: 600 }}>Courses</Link>
          <Link href="/admin/courses/" style={{ color: "rgba(255,255,255,0.7)", textDecoration: "none" }}>Admin</Link>
        </nav>
      </header>
      <main style={{ flex: 1, padding: "3rem 2rem", maxWidth: "1200px", margin: "0 auto", width: "100%" }}>
        <h1 style={{ fontSize: "2.5rem", fontWeight: 800, color: "#0B192C", marginBottom: "0.5rem" }}>Our Courses</h1>
        <p style={{ color: "#6b7280", fontSize: "1.1rem", marginBottom: "2.5rem" }}>Explore programs designed to build real-world skills.</p>
        {loading ? (
          <p style={{ color: "#9ca3af", textAlign: "center", padding: "4rem" }}>Loading courses...</p>
        ) : courses.length === 0 ? (
          <div style={{ textAlign: "center", padding: "4rem", color: "#9ca3af" }}>
            <p style={{ fontSize: "3rem", marginBottom: "1rem" }}>📚</p>
            <p>No courses available yet. Check back soon!</p>
          </div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(340px, 1fr))", gap: "1.5rem" }}>
            {courses.map(course => (
              <div key={course.id} style={{ background: "#fff", borderRadius: "14px", border: "1px solid #e5e7eb", overflow: "hidden", transition: "box-shadow 0.2s" }}>
                {course.heroImage && (
                  <img src={course.heroImage} alt={course.title} style={{ width: "100%", height: "200px", objectFit: "cover" }} />
                )}
                <div style={{ padding: "1.5rem" }}>
                  <div style={{ display: "flex", gap: "0.5rem", marginBottom: "0.75rem" }}>
                    <span style={{ fontSize: "0.75rem", fontWeight: 600, padding: "0.2rem 0.6rem", borderRadius: "9999px", background: "#fef3c7", color: "#92400e" }}>{course.level}</span>
                    {course.duration && <span style={{ fontSize: "0.75rem", color: "#9ca3af" }}>{course.duration}</span>}
                  </div>
                  <h3 style={{ margin: "0 0 0.5rem", fontSize: "1.2rem", fontWeight: 700, color: "#111827" }}>{course.title}</h3>
                  <p style={{ margin: "0 0 1rem", color: "#6b7280", fontSize: "0.95rem", lineHeight: 1.5 }}>{course.shortDescription}</p>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span style={{ fontWeight: 700, color: "#059669", fontSize: "1.1rem" }}>
                      {course.price > 0 ? `$${course.price}` : "Free"}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
      <footer style={{ background: "#f9fafb", padding: "1.5rem 2rem", textAlign: "center", color: "#9ca3af", fontSize: "0.9rem" }}>
        &copy; {new Date().getFullYear()} Lighthouse Intel Academy. All rights reserved.
      </footer>
    </div>
  );
}
