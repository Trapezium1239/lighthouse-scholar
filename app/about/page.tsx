"use client";

import Link from "next/link";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";

const TEAM_HIGHLIGHTS = [
  {
    name: "Academy Leadership",
    title: "Chief Vision & Direction",
    initials: "AL",
    description: "Sets the strategic vision and ensures every programme aligns with our mission of practical, job-ready training.",
  },
  {
    name: "Tech Training Leads",
    title: "Curriculum & Instruction",
    initials: "TL",
    description: "Industry-experienced instructors who build our hands-on, project-based curriculum across all three tracks.",
  },
  {
    name: "IT Administrators",
    title: "Facilities & Systems",
    initials: "IT",
    description: "Keep our labs, networks, and systems running so every student has a seamless learning experience.",
  },
  {
    name: "Student Success Team",
    title: "Admissions & Support",
    initials: "SS",
    description: "From registration and payments to portfolio reviews and graduation, we support students at every step.",
  },
];

export default function AboutPage() {
  return (
    <>
      <Header />
      <main className="min-h-screen bg-gray-50">
        <section className="bg-primary text-white py-16 sm:py-24">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <h1 className="text-4xl sm:text-5xl font-bold mb-4">About Lighthouse Intel Academy</h1>
            <p className="text-xl text-gray-200 max-w-3xl mx-auto">
              Formerly Lighthouse Scholar — transforming lives through practical ICT skills in the heart of Ibadan, Nigeria.
            </p>
          </div>
        </section>

        <section className="py-16 bg-white">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="prose prose-lg max-w-none">
              <h2 className="text-3xl font-bold text-gray-900 mb-6">Our Story</h2>
              <p className="text-gray-600 mb-6">
                Lighthouse Intel Academy was born from a vision to bridge the digital skills gap in Nigeria. Founded with the belief that practical, hands-on training is the key to unlocking opportunities, we have grown from a small training centre to one of Ibadan&apos;s most respected tech academies.
              </p>
              <p className="text-gray-600 mb-6">
                Our name draws inspiration from Matthew 5:14 — &quot;You are the light of the world.&quot; Like a lighthouse that guides ships safely to shore, we aim to guide our students toward brighter futures through technology education.
              </p>
            </div>
          </div>
        </section>

        <section className="py-16 bg-gray-50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <h2 className="text-3xl font-bold text-gray-900 text-center mb-12">Our Mission & Values</h2>
            <div className="grid gap-8 md:grid-cols-3">
              <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100">
                <div className="w-12 h-12 bg-accent/10 rounded-xl flex items-center justify-center mb-4">
                  <svg className="w-6 h-6 text-accent" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-3">Practical Skills</h3>
                <p className="text-gray-600">
                  We don&apos;t just teach theory. Every lesson is hands-on, project-based, and designed to give you real-world skills you can apply immediately.
                </p>
              </div>
              <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100">
                <div className="w-12 h-12 bg-accent/10 rounded-xl flex items-center justify-center mb-4">
                  <svg className="w-6 h-6 text-accent" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                  </svg>
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-3">Community First</h3>
                <p className="text-gray-600">
                  We are more than a school — we are a family. Our graduates join a supportive community of tech professionals who lift each other up.
                </p>
              </div>
              <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100">
                <div className="w-12 h-12 bg-accent/10 rounded-xl flex items-center justify-center mb-4">
                  <svg className="w-6 h-6 text-accent" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                  </svg>
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-3">Innovation</h3>
                <p className="text-gray-600">
                  From AI tools to modern web development, we stay at the forefront of technology to ensure our students are always relevant.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="py-16 bg-white">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
            <h2 className="text-3xl font-bold text-gray-900 mb-8 text-center">Why Choose Us?</h2>
            <div className="grid gap-6 md:grid-cols-2">
              <div className="flex items-start gap-4 p-4">
                <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                  <svg className="w-4 h-4 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <div>
                  <h4 className="font-bold text-gray-900 mb-1">Affordable Fees</h4>
                  <p className="text-gray-600">Quality tech education starting from ₦15,000 with flexible payment plans.</p>
                </div>
              </div>
              <div className="flex items-start gap-4 p-4">
                <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                  <svg className="w-4 h-4 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <div>
                  <h4 className="font-bold text-gray-900 mb-1">Small Class Sizes</h4>
                  <p className="text-gray-600">Personal attention with limited students per batch.</p>
                </div>
              </div>
              <div className="flex items-start gap-4 p-4">
                <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                  <svg className="w-4 h-4 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <div>
                  <h4 className="font-bold text-gray-900 mb-1">Job-Ready Skills</h4>
                  <p className="text-gray-600">Graduates leave with a portfolio and the confidence to freelance or get hired.</p>
                </div>
              </div>
              <div className="flex items-start gap-4 p-4">
                <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                  <svg className="w-4 h-4 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <div>
                  <h4 className="font-bold text-gray-900 mb-1">Certificate of Completion</h4>
                  <p className="text-gray-600">Verified certificates you can share with employers and on LinkedIn.</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="py-16 bg-gray-50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold text-gray-900 mb-3">The Team Behind the Light</h2>
              <p className="text-gray-600 max-w-2xl mx-auto">
                A dedicated crew of leaders, instructors, administrators, and support staff work together to make Lighthouse Intel Academy shine.
              </p>
            </div>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {TEAM_HIGHLIGHTS.map((member) => (
                <div key={member.name} className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm hover:shadow-lg transition-shadow text-center">
                  <div className="w-16 h-16 mx-auto rounded-full bg-primary flex items-center justify-center mb-4 border-2 border-accent">
                    <span className="text-accent font-bold">{member.initials}</span>
                  </div>
                  <h3 className="font-bold text-gray-900 mb-1">{member.name}</h3>
                  <p className="text-accent text-sm font-medium mb-3">{member.title}</p>
                  <p className="text-gray-600 text-sm">{member.description}</p>
                </div>
              ))}
            </div>
            <div className="text-center mt-10">
              <Link
                href="/team/"
                className="inline-flex items-center gap-2 text-accent font-semibold hover:underline"
              >
                Meet our instructors & full team →
              </Link>
            </div>
          </div>
        </section>

        <section className="py-16 bg-primary text-white text-center">
          <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
            <h2 className="text-3xl font-bold mb-4">Ready to Start Your Journey?</h2>
            <p className="text-xl text-gray-200 mb-4">
              Take the next step and transform your career through Lighthouse Intel Academy.
            </p>
            <p className="text-gray-200 mb-8">
              One-time <strong className="text-accent">₦2,500 registration fee</strong> (separate from your course fee: Basic ₦15,000 · Master ₦20,000 · Professional ₦30,000). Payment secures your registration.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
              <Link
                href="/register/"
                className="inline-block bg-accent text-primary px-8 py-3 rounded-lg font-semibold hover:bg-accent-dark transition-colors"
              >
                Register Now — ₦2,500
              </Link>
              <a
                href="https://whatsapp.com/channel/0029Vb98ToiDJ6H7DbFYFJ3j"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 bg-green-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-green-500 transition-colors"
              >
                Follow Our WhatsApp Channel
              </a>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
