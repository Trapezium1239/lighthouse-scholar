'use client';

import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Icon, type IconName } from "@/components/ui/icon";
import React from "react";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-slate-50">
      <Header />

      {/* Hero — video background */}
      <section className="relative overflow-hidden">
        <video
          className="absolute inset-0 w-full h-full object-cover"
          autoPlay
          muted
          loop
          playsInline
          aria-hidden="true"
        >
          <source src="/lighthouse-hero.mp4" type="video/mp4" />
        </video>

        <div className="absolute inset-0 bg-[linear-gradient(to_top,rgba(0,0,0,0.3)_0%,transparent_30%),linear-gradient(to_bottom,rgba(0,0,0,0.3)_70%,transparent_100%)]" aria-hidden="true" />

        <div className="relative min-h-screen flex items-center justify-center px-6 py-12">
          <div className="max-w-4xl text-center">
            <p className="inline-block px-2 py-1 text-xs font-medium uppercase tracking-widest text-slate-500 mb-4">
              ICT · Design · AI · Data — Ibadan
            </p>
            <h1 className="text-5xl font-black tracking-tight text-slate-100 mb-6">
              Lighthouse Intel Academy
            </h1>
            <p className="text-lg text-slate-400 max-w-2xl mx-auto mb-8">
              Practical computer skills for the real world — from basic literacy to professional development. We train, you transform.
            </p>

            <div className="inline-flex gap-4">
              <a href="/register" className="inline-flex items-center gap-2 rounded-md bg-primary px-5 py-3 text-slate-100 font-medium text-sm transition-colors hover:bg-primary/90">
                <span className="iconify iconifi-auto text-current" />Register Now
              </a>
              <a href="/courses" className="inline-flex items-center gap-2 rounded-border border px-5 py-3 text-primary font-medium text-sm transition-colors hover:text-slate-200">
                <span className="iconify iconifi-auto text-current" />View Courses
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Course cards */}
      <section className="py-24">
        <div className="max-w-7xl mx-auto px-6">
          <h2 className="text-2xl font-black text-slate-100 text-center mb-8">Our Courses</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {/* Basic Class */}
            <div className="group bg-white rounded-2xl border border-slate-200 overflow-hidden hover:shadow-xl hover transition-shadow duration-300">
              <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-5">
                <svg
                  className="w-6 h-6 text-primary"
                  width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"
                >
                  <rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/>
                </svg>
              </div>
              <h3 className="text-xl font-black text-slate-100 text-center mb-2">Basic Class</h3>
              <p className="text-sm text-slate-500 text-center mb-4">Computer fundamentals, typing, MS Office, file management. Perfect for beginners.</p>
              <div className="grid grid-cols-3 gap-2 text-center">
                <span>12 Weeks</span>
                <span>₦15,000</span>
                <span></span>
              </div>
            </div>

            {/* Master Class */}
            <div className="group bg-white rounded-2xl border border-slate-200 overflow-hidden hover:shadow-xl hover:transition-shadow duration-300">
              <div className="w-12 h-12 rounded-xl bg-amber-500/10 flex items-center justify-center mb-5">
                <svg
                  className="w-6 h-6 text-amber-400"
                  width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"
                >
                  <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
                </svg>
              </div>
              <h3 className="text-xl font-black text-slate-100 text-center mb-2">Master Class</h3>
              <p className="text-sm text-slate-500 text-center mb-4">Graphic design, video editing, AI tools, prompt engineering. Level up your creative skills.</p>
              <div className="grid grid-cols-3 gap-2 text-center">
                <span>12 Weeks</span>
                <span>₦20,000</span>
                <span></span>
              </div>
            </div>

            {/* Professional Class */}
            <div className="group bg-white rounded-2xl border border-slate-200 overflow-hidden hover:shadow-xl hover:transition-shadow duration-300">
              <div className="w-12 h-12 rounded-xl bg-emerald-500/10 flex items-center justify-center mb-5">
                <svg
                  className="w-6 h-6 text-emerald-400"
                  width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"
                >
                  <polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>
                </svg>
              </div>
              <h3 className="text-xl font-black text-slate-100 text-center mb-2">Professional Class</h3>
              <p className="text-sm text-slate-500 text-center mb-4">Web development, video production, research methods, SPSS, advanced Excel.</p>
              <div className="grid grid-cols-3 gap-2 text-center">
                <span>12 Weeks</span>
                <span>₦30,000</span>
                <span></span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="py-24 bg-white">
        <div className="max-w-4xl mx-auto px-6">
          <h2 className="text-2xl font-black text-slate-100 text-center mb-8">How to Register</h2>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            <div className="text-center">
              <div className="w-16 h-16 rounded-2xl bg-primary flex items-center justify-center mx-auto mb-4">
                <span className="text-primary font-black text-3xl">1</span>
              </div>
              <h3 className="text-base font-black text-slate-100 mb-2">Pay the Fee</h3>
              <p className="text-sm text-slate-500">Transfer to OPay: 8162079136. Keep your receipt.</p>
            </div>

            <div className="text-center">
              <div className="w-16 h-16 rounded-2xl bg-amber-500/20 flex items-center justify-center mx-auto mb-4">
                <span className="text-amber-400 font-black text-3xl">2</span>
              </div>
              <h3 className="text-base font-black text-slate-100 mb-2">Get Your Code</h3>
              <p className="text-sm text-slate-500">Contact us with your receipt to receive your 18-digit unlock code.</p>
            </div>

            <div className="text-center">
              <div className="w-16 h-16 rounded-2xl bg-emerald-500/20 flex items-center justify-center mx-auto mb-4">
                <span className="text-emerald-400 font-black text-3xl">3</span>
              </div>
              <h3 className="text-base font-black text-slate-100 mb-2">Register</h3>
              <p className="text-sm text-slate-500">Enter your code on the registration page and complete your form.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Quick links */}
      <section className="py-24 bg-slate-50">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            <a href="/resources/" className="flex items-center gap-3 rounded-lg border border-slate-200 p-4 text-slate-700 hover:border-primary hover:text-primary transition-colors">
              <Icon name="bookOpen" size="lg" className="text-primary" />Learning Resources
            </a>

            <a href="/team/" className="flex items-center gap-3 rounded-lg border border-slate-200 p-4 text-slate-700 hover:border-primary hover:text-primary transition-colors">
              <Icon name="users" size="lg" className="text-primary" />Meet Our Team
            </a>

            <a href="/community/" className="flex items-center gap-3 rounded-lg border border-slate-200 p-4 text-slate-700 hover:border-primary hover:text-primary transition-colors">
              <Icon name="comments" size="lg" className="text-primary" />Community
            </a>

            <a href="/showcase/" className="flex items-center gap-3 rounded-lg border border-slate-200 p-4 text-slate-700 hover:border-primary hover:text-primary transition-colors">
              <Icon name="palette" size="lg" className="text-primary" />Showcase
            </a>

            <a href="/faq/" className="flex items-center gap-3 rounded-lg border border-slate-200 p-4 text-slate-700 hover:border-primary hover:text-primary transition-colors">
              <Icon name="lightbulb" size="lg" className="text-primary" />FAQ
            </a>

            <a href="/contact/" className="flex items-center gap-3 rounded-lg border border-slate-200 p-4 text-slate-700 hover:border-primary hover:text-primary transition-colors">
              <Icon name="envelope" size="lg" className="text-primary" />Contact Us
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}