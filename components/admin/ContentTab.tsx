"use client";

export function ContentTab() {
  return (
    <div style={{ padding: "24px" }}>
      <h2 style={{ fontSize: "1.3rem", fontWeight: 800, color: "#0B192C", marginBottom: "16px" }}>Content Management</h2>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "16px" }}>
        <AdminCard title="Courses" desc="Manage tracks, weeks, pricing" link="/admin/courses" icon="📚" />
        <AdminCard title="Instructors" desc="Team bios, photos, specialties" link="/admin/instructors" icon="👨‍🏫" />
        <AdminCard title="Pages" desc="CMS pages, sections, SEO" link="/admin/pages" icon="📄" />
        <AdminCard title="Media" desc="Images, videos, auto-post to FB/IG/Telegram" link="/admin/media" icon="🖼️" />
        <AdminCard title="Tutor Materials" desc="Approve pending uploads" link="/admin/tutor-materials" icon="📝" />
      </div>
    </div>
  );
}

function AdminCard({ title, desc, link, icon }: { title: string; desc: string; link: string; icon: string }) {
  return (
    <a href={link} style={{ textDecoration: "none", display: "block" }}>
      <div style={{ background: "#fff", border: "1px solid #e5e7eb", borderRadius: "12px", padding: "20px", transition: "all 0.15s" }}>
        <div style={{ fontSize: "2rem", marginBottom: "8px" }}>{icon}</div>
        <h3 style={{ fontSize: "1.1rem", fontWeight: 700, color: "#0B192C", marginBottom: "4px" }}>{title}</h3>
        <p style={{ color: "#6b7280", fontSize: "0.85rem" }}>{desc}</p>
        <span style={{ display: "inline-block", marginTop: "12px", fontSize: "0.8rem", fontWeight: 600, color: "#0B192C" }}>Open →</span>
      </div>
    </a>
  );
}