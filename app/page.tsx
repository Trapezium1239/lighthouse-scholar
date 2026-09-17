import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import styles from "./page.module.css";

export default function HomePage() {
  return (
    <>
      <Header />
      <main style={{ minHeight: "100vh", background: "#f8fafc" }}>
        {/* Hero — video background */}
        <section className={styles.hero}>
          {/* Clean 1080p hero video — muted, looping, autoplay */}
          <video
            className={styles.video}
            autoPlay
            muted
            loop
            playsInline
            preload="auto"
            aria-hidden="true"
          >
            <source src="/lighthouse-hero-clean.mp4" type="video/mp4" />
          </video>

          {/* Film-grain texture — keeps the clean video from looking flat/cheap */}
          <div className={styles.grain} aria-hidden="true" />

          {/* Thin dark wash — video still reads clearly, white text stays legible */}
          <div className={styles.tint} aria-hidden="true" />

          {/* Centered content — fades up on load */}
          <div className={styles.heroContent}>
            <p className={styles.eyebrow}>
              ICT · Design · AI · Data — Ibadan
            </p>
            <h1 className={styles.heroTitle}>
              Lighthouse Intel Academy
            </h1>
            <p className={styles.heroSubtitle}>
              Practical computer skills for the real world — from basic literacy to professional development. We train, you transform.
            </p>

            <div className={styles.heroCtas}>
              <a href="/register" className={styles.ctaPrimary}>
                Register Now
              </a>
              <a href="/courses" className={styles.ctaSecondary}>
                View Courses
              </a>
            </div>
          </div>

          {/* Soft bottom fade so the next section doesn't snap hard to the video edge */}
          <div className={styles.bottomFade} aria-hidden="true" />
        </section>

        {/* Course cards */}
        <section style={{ maxWidth: 1000, margin: "0 auto", padding: "48px 20px" }}>
          <h2 style={{ fontSize: "1.4rem", fontWeight: 800, color: "#0B192C", textAlign: "center", marginBottom: 8 }}>Our Courses</h2>
          <p style={{ textAlign: "center", color: "#64748b", marginBottom: 36, fontSize: "0.95rem" }}>Choose the path that fits your goals</p>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 20 }}>
            {[
              {
                title: "Basic Class",
                duration: "12 Weeks",
                fee: "₦15,000",
                desc: "Computer fundamentals, typing, MS Office, file management. Perfect for beginners.",
                color: "#0B192C",
                icon: (
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/>
                  </svg>
                ),
              },
              {
                title: "Master Class",
                duration: "12 Weeks",
                fee: "₦20,000",
                desc: "Graphic design, video editing, AI tools, prompt engineering. Level up your creative skills.",
                color: "#7c3aed",
                icon: (
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
                  </svg>
                ),
              },
              {
                title: "Professional Class",
                duration: "12 Weeks",
                fee: "₦30,000",
                desc: "Web development, video production, research methods, SPSS, advanced Excel.",
                color: "#059669",
                icon: (
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>
                  </svg>
                ),
              },
            ].map((c) => (
              <div key={c.title} style={{
                background: "#fff", border: "1px solid #e2e8f0", borderRadius: 16,
                padding: "28px 24px", transition: "box-shadow 0.2s, transform 0.2s",
              }}>
                <div style={{
                  width: 44, height: 44, borderRadius: 12, background: c.color + "10", color: c.color,
                  display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 16,
                }}>{c.icon}</div>
                <h3 style={{ fontSize: "1.1rem", fontWeight: 700, color: "#0B192C", margin: 0 }}>{c.title}</h3>
                <div style={{ display: "flex", gap: 12, marginTop: 8, fontSize: "0.8rem", color: "#64748b" }}>
                  <span>{c.duration}</span>
                  <span style={{ color: "#d1d5db" }}>|</span>
                  <span style={{ fontWeight: 700, color: "#0B192C" }}>{c.fee}</span>
                </div>
                <p style={{ fontSize: "0.88rem", color: "#64748b", marginTop: 12, lineHeight: 1.6 }}>{c.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* How it works */}
        <section style={{ background: "#fff", borderTop: "1px solid #e2e8f0", borderBottom: "1px solid #e2e8f0", padding: "48px 20px" }}>
          <div style={{ maxWidth: 800, margin: "0 auto" }}>
            <h2 style={{ fontSize: "1.4rem", fontWeight: 800, color: "#0B192C", textAlign: "center", marginBottom: 36 }}>How to Register</h2>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 24 }}>
              {[
                { step: "1", title: "Pay the Fee", desc: "Transfer to OPay: 8162079136. Keep your receipt." },
                { step: "2", title: "Get Your Code", desc: "Contact us with your receipt to receive your 18-digit unlock code." },
                { step: "3", title: "Register", desc: "Enter your code on the registration page and complete your form." },
              ].map((s) => (
                <div key={s.step} style={{ textAlign: "center" }}>
                  <div style={{
                    width: 48, height: 48, borderRadius: 14, background: "#0B192C", color: "#f59e0b",
                    display: "inline-flex", alignItems: "center", justifyContent: "center",
                    fontWeight: 800, fontSize: "1.1rem", marginBottom: 12,
                  }}>{s.step}</div>
                  <h3 style={{ fontSize: "0.95rem", fontWeight: 700, color: "#0B192C", margin: "0 0 6px" }}>{s.title}</h3>
                  <p style={{ fontSize: "0.85rem", color: "#64748b", lineHeight: 1.5 }}>{s.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Quick links */}
        <section style={{ maxWidth: 800, margin: "0 auto", padding: "48px 20px" }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 14 }}>
            {[
              { href: "/resources/", label: "Learning Resources", icon: "📚" },
              { href: "/team/", label: "Meet Our Team", icon: "👥" },
              { href: "/community/", label: "Community", icon: "💬" },
              { href: "/showcase/", label: "Showcase", icon: "🎨" },
              { href: "/faq/", label: "FAQ", icon: "❓" },
              { href: "/contact/", label: "Contact Us", icon: "📞" },
            ].map((l) => (
              <a key={l.href} href={l.href} style={{
                display: "flex", alignItems: "center", gap: 10, padding: "14px 16px",
                background: "#fff", border: "1px solid #e2e8f0", borderRadius: 12,
                textDecoration: "none", color: "#0B192C", fontWeight: 600, fontSize: "0.88rem",
                transition: "box-shadow 0.15s",
              }}>
                <span style={{ fontSize: "1.1rem" }}>{l.icon}</span> {l.label}
              </a>
            ))}
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
