"use client";

import { useState } from "react";
import Link from "next/link";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";

const tracks = [
  {
    id: "basic",
    name: "Basic Class",
    duration: "8 Weeks",
    price: "₦15,000",
    color: "bg-blue-50 border-blue-200",
    badge: "bg-blue-100 text-blue-800",
    skills: ["Computer Fundamentals", "Typing Skills", "MS Word", "PowerPoint", "Excel", "File Management"],
    weeks: [
      "Week 1: Computer Fundamentals & Operating System Basics",
      "Week 2: Keyboard Typing & Speed Building",
      "Week 3: Microsoft Word — Document Creation & Formatting",
      "Week 4: Microsoft Word — Advanced Features (Tables, Mail Merge)",
      "Week 5: Microsoft PowerPoint — Presentations & Design",
      "Week 6: Microsoft Excel — Formulas, Charts & Formatting",
      "Week 7: Microsoft Excel — Advanced (Pivot Tables, VLOOKUP)",
      "Week 8: File Management, Internet Basics & Final Project",
    ],
  },
  {
    id: "master",
    name: "Master Class",
    duration: "12 Weeks",
    price: "₦20,000",
    color: "bg-purple-50 border-purple-200",
    badge: "bg-purple-100 text-purple-800",
    skills: ["Graphic Design", "Video Editing", "AI Tools", "Prompt Engineering", "AI Image Generation"],
    weeks: [
      "Week 1: Introduction to Graphic Design Principles",
      "Week 2: Canva & Figma — Design Tools Mastery",
      "Week 3: Logo Design & Brand Identity",
      "Week 4: Social Media Graphics & Thumbnails",
      "Week 5: Introduction to Video Editing",
      "Week 6: CapCut — Mobile Video Editing Mastery",
      "Week 7: Adobe Premiere Pro — Professional Editing",
      "Week 8: Audio Editing & Color Grading Basics",
      "Week 9: Introduction to AI Tools for Creatives",
      "Week 10: Prompt Engineering — Getting Better Results from AI",
      "Week 11: AI Image Generation (Midjourney, DALL-E, Stable Diffusion)",
      "Week 12: Final Project — Create a Complete Brand Package",
    ],
  },
  {
    id: "professional",
    name: "Professional Class",
    duration: "16 Weeks",
    price: "₦30,000",
    color: "bg-green-50 border-green-200",
    badge: "bg-green-100 text-green-800",
    skills: ["Web Development", "Video Editing Pro", "Research Methods", "SPSS", "Advanced Excel", "Data Visualization"],
    weeks: [
      "Week 1: HTML & CSS Fundamentals",
      "Week 2: JavaScript Essentials",
      "Week 3: Responsive Design & CSS Frameworks",
      "Week 4: Building Your First Website",
      "Week 5: Video Editing — Advanced Techniques",
      "Week 6: Motion Graphics & Visual Effects",
      "Week 7: Research Methods — Principles & Ethics",
      "Week 8: Research Design — Quantitative & Qualitative",
      "Week 9: Data Collection & Survey Design",
      "Week 10: Introduction to SPSS",
      "Week 11: SPSS — Statistical Analysis",
      "Week 12: Advanced Excel — Macros & VBA",
      "Week 13: Data Visualization with Excel & Google Data Studio",
      "Week 14: Dashboard Creation & Reporting",
      "Week 15: Final Project — Research Report with Data Analysis",
      "Week 16: Portfolio Review, Career Guidance & Graduation",
    ],
  },
];

const quizQuestions = [
  {
    question: "What is your current experience with technology?",
    options: [
      { label: "Beginner — I'm just getting started", track: "basic" },
      { label: "Intermediate — I know my way around computers", track: "master" },
      { label: "Advanced — I want to go deeper into tech", track: "professional" },
    ],
  },
  {
    question: "What is your main goal?",
    options: [
      { label: "Get a job in tech", track: "professional" },
      { label: "Start freelancing or a side hustle", track: "master" },
      { label: "Learn essential computer skills", track: "basic" },
    ],
  },
  {
    question: "How much time can you commit weekly?",
    options: [
      { label: "A few hours — I have other commitments", track: "basic" },
      { label: "Moderate — I can dedicate regular time", track: "master" },
      { label: "Full-time — I'm ready to go all in", track: "professional" },
    ],
  },
];

export default function HomePage() {
  const [quizStep, setQuizStep] = useState(0);
  const [quizAnswers, setQuizAnswers] = useState<string[]>([]);
  const [quizDone, setQuizDone] = useState(false);
  const [activeWeeks, setActiveWeeks] = useState<string | null>(null);

  const handleQuizAnswer = (track: string) => {
    const newAnswers = [...quizAnswers, track];
    setQuizAnswers(newAnswers);
    if (quizStep < quizQuestions.length - 1) {
      setQuizStep(quizStep + 1);
    } else {
      setQuizDone(true);
    }
  };

  const getRecommendedTrack = () => {
    const counts: Record<string, number> = { basic: 0, master: 0, professional: 0 };
    quizAnswers.forEach((a) => { counts[a] = (counts[a] || 0) + 1; });
    return Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0];
  };

  return (
    <>
      <Header />
      <main className="min-h-screen">
        {/* Announcement Bar */}
        <div className="bg-accent text-primary py-2 text-center text-sm font-semibold">
          Classes Start Saturday 5th September 2026! Reserve Your Seat —{" "}
          <Link href="/register/" className="underline hover:no-underline">Register Now</Link>
        </div>

        {/* Hero */}
        <section className="bg-primary text-white py-20 sm:py-32">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold mb-6 leading-tight">
              Lighthouse Intel Academy
            </h1>
            <p className="text-xl sm:text-2xl text-accent font-semibold mb-4">
              Transforming the World, One Byte at a Time
            </p>
            <p className="text-lg text-gray-300 max-w-3xl mx-auto mb-8">
              Practical ICT, design, AI and data skills training at Ibadan&apos;s top hands-on tech academy. Grounded in Matthew 5:14.
            </p>
            <Link
              href="/register/"
              className="inline-block bg-accent text-primary px-8 py-4 rounded-xl font-bold text-lg hover:bg-accent-dark transition-colors"
            >
              Register Seat — ₦2,500 Registration Fee
            </Link>
          </div>
        </section>

        {/* Quick Stats */}
        <section className="py-16 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid gap-6 sm:grid-cols-4">
              {[
                { label: "Basic Class", price: "₦15,000", duration: "8 Weeks", icon: "📘" },
                { label: "Master Class", price: "₦20,000", duration: "12 Weeks", icon: "🎨" },
                { label: "Professional Class", price: "₦30,000", duration: "16 Weeks", icon: "💻" },
                { label: "Registration Fee", price: "₦2,500", duration: "One-time", icon: "📋" },
              ].map((item) => (
                <div key={item.label} className="bg-gray-50 p-6 rounded-2xl border border-gray-200 text-center hover:shadow-md transition-shadow">
                  <div className="text-3xl mb-3">{item.icon}</div>
                  <h3 className="font-bold text-gray-900 mb-1">{item.label}</h3>
                  <p className="text-2xl font-bold text-green-600">{item.price}</p>
                  <p className="text-sm text-gray-500 mt-1">{item.duration}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Three Tracks */}
        <section className="py-16 bg-gray-50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <h2 className="text-3xl font-bold text-gray-900 text-center mb-4">Choose Your Track</h2>
            <p className="text-gray-600 text-center mb-12 max-w-2xl mx-auto">
              Three carefully designed programmes — from beginner to professional. Each track is packed with practical, project-based learning.
            </p>
            <div className="grid gap-8 lg:grid-cols-3">
              {tracks.map((track) => (
                <div key={track.id} id={track.id} className={`${track.color} border rounded-2xl p-8 hover:shadow-lg transition-shadow`}>
                  <span className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${track.badge} mb-4`}>
                    {track.duration}
                  </span>
                  <h3 className="text-2xl font-bold text-gray-900 mb-2">{track.name}</h3>
                  <p className="text-3xl font-bold text-green-600 mb-4">{track.price}</p>
                  <div className="space-y-2 mb-6">
                    {track.skills.map((skill) => (
                      <div key={skill} className="flex items-center gap-2 text-sm text-gray-700">
                        <svg className="w-4 h-4 text-green-500 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                        {skill}
                      </div>
                    ))}
                  </div>
                  <button
                    onClick={() => setActiveWeeks(activeWeeks === track.id ? null : track.id)}
                    className="w-full text-primary font-semibold text-sm hover:underline mb-4"
                  >
                    {activeWeeks === track.id ? "Hide Week-by-Week ↓" : "View Week-by-Week →"}
                  </button>
                  {activeWeeks === track.id && (
                    <div className="space-y-2 mb-6 animate-slide-up">
                      {track.weeks.map((week, i) => (
                        <div key={i} className="bg-white/80 p-3 rounded-lg text-sm text-gray-700">
                          {week}
                        </div>
                      ))}
                    </div>
                  )}
                  <Link
                    href="/register/"
                    className="block text-center bg-primary text-white py-3 rounded-xl font-semibold hover:bg-primary-dark transition-colors"
                  >
                    Enrol Now
                  </Link>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Class Finder Quiz */}
        <section className="py-16 bg-white">
          <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8">
            <h2 className="text-3xl font-bold text-gray-900 text-center mb-4">Which Track is Right for You?</h2>
            <p className="text-gray-600 text-center mb-8">Answer 3 quick questions and we&apos;ll recommend the best fit.</p>

            <div className="bg-gray-50 p-8 rounded-2xl border border-gray-200">
              {!quizDone ? (
                <>
                  <p className="text-sm text-gray-500 mb-2">Question {quizStep + 1} of {quizQuestions.length}</p>
                  <h3 className="text-lg font-bold text-gray-900 mb-6">{quizQuestions[quizStep].question}</h3>
                  <div className="space-y-3">
                    {quizQuestions[quizStep].options.map((opt) => (
                      <button
                        key={opt.label}
                        onClick={() => handleQuizAnswer(opt.track)}
                        className="w-full text-left p-4 bg-white border border-gray-200 rounded-xl hover:border-primary hover:bg-primary/5 transition-colors font-medium text-gray-800"
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </>
              ) : (
                <div className="text-center">
                  <div className="text-4xl mb-4">🎯</div>
                  <h3 className="text-xl font-bold text-gray-900 mb-2">
                    We recommend: <span className="text-accent">{tracks.find((t) => t.id === getRecommendedTrack())?.name}</span>
                  </h3>
                  <p className="text-gray-600 mb-6">
                    Based on your answers, this track is the best fit for your goals and experience level.
                  </p>
                  <Link
                    href="/register/"
                    className="inline-block bg-accent text-primary px-6 py-3 rounded-lg font-semibold hover:bg-accent-dark transition-colors"
                  >
                    Register for {tracks.find((t) => t.id === getRecommendedTrack())?.name}
                  </Link>
                  <button
                    onClick={() => { setQuizStep(0); setQuizAnswers([]); setQuizDone(false); }}
                    className="block mx-auto mt-4 text-sm text-gray-500 hover:text-gray-700"
                  >
                    Retake Quiz
                  </button>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Testimonials */}
        <section className="py-16 bg-gray-50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">Alumni Stories</h2>
            <p className="text-gray-600 mb-10 max-w-2xl mx-auto">Hear from graduates who have transformed their careers.</p>
            <div className="grid gap-6 md:grid-cols-3">
              {[
                { name: "Adaeze O.", track: "Professional Class", quote: "Lighthouse gave me the skills to land my first web development role. The hands-on approach made all the difference." },
                { name: "Tunde M.", track: "Master Class", quote: "I started freelancing within weeks of completing the Master Class. The AI tools module was a game-changer." },
                { name: "Blessing A.", track: "Basic Class", quote: "I went from barely using a computer to confidently managing office documents. Thank you, Lighthouse!" },
              ].map((review, i) => (
                <div key={i} className="bg-white p-6 rounded-2xl border border-gray-200 text-left">
                  <div className="flex gap-1 mb-3">
                    {[...Array(5)].map((_, j) => (
                      <svg key={j} className="w-4 h-4 text-accent" fill="currentColor" viewBox="0 0 20 20">
                        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                      </svg>
                    ))}
                  </div>
                  <p className="text-gray-700 mb-4 italic">&ldquo;{review.quote}&rdquo;</p>
                  <div>
                    <p className="font-bold text-gray-900">{review.name}</p>
                    <p className="text-sm text-gray-500">{review.track}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* News */}
        <section className="py-16 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <h2 className="text-3xl font-bold text-gray-900 text-center mb-10">News &amp; Events</h2>
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              <div className="bg-gray-50 p-6 rounded-2xl border border-gray-200">
                <p className="text-sm text-accent font-semibold mb-2">September 2026</p>
                <h3 className="font-bold text-gray-900 mb-2">New Session Begins — Registration Open</h3>
                <p className="text-gray-600 text-sm">Classes start Saturday, 5th September. Reserve your seat now with the ₦2,500 registration fee.</p>
              </div>
              <div className="bg-gray-50 p-6 rounded-2xl border border-gray-200">
                <p className="text-sm text-accent font-semibold mb-2">August 2026</p>
                <h3 className="font-bold text-gray-900 mb-2">AI Tools Workshop — Free for Enrolled Students</h3>
                <p className="text-gray-600 text-sm">Master Class and Professional students get access to a special AI tools workshop.</p>
              </div>
              <div className="bg-gray-50 p-6 rounded-2xl border border-gray-200">
                <p className="text-sm text-accent font-semibold mb-2">Ongoing</p>
                <h3 className="font-bold text-gray-900 mb-2">Flexible Payment Plans Available</h3>
                <p className="text-gray-600 text-sm">Can&apos;t pay all at once? Ask about our instalment options when you register.</p>
              </div>
            </div>
          </div>
        </section>

        {/* Visit Us / Location */}
        <section className="py-16 bg-gray-50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <h2 className="text-3xl font-bold text-gray-900 text-center mb-10">Visit Us</h2>
            <div className="grid gap-8 lg:grid-cols-2">
              <div className="bg-white p-8 rounded-2xl border border-gray-200">
                <address className="not-italic space-y-4">
                  <div className="flex items-start gap-4">
                    <svg className="w-5 h-5 text-accent mt-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                    <p className="text-gray-700">Behind Danax, Adamasingba, Mokola, Ibadan, Oyo State, Nigeria</p>
                  </div>
                  <div className="flex items-center gap-4">
                    <svg className="w-5 h-5 text-accent" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                    </svg>
                    <a href="tel:+2348162079136" className="text-accent hover:text-accent-dark transition-colors">+234 816 207 9136</a>
                  </div>
                  <div className="flex items-center gap-4">
                    <svg className="w-5 h-5 text-accent" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.182.288-.448.396-.739.099-.297.099-.574-.058-.834-.149-.247-.394-.59-.728-.895-.333-.305-.688-.628-.94-.965-.25-.336-.47-.537-.67-.74-.199-.2-.401-.42-.607-.642-.206-.22-.418-.44-.63-.652-.21-.213-.422-.42-.636-.626-.214-.205-.425-.407-.637-.61-.212-.203-.423-.404-.636-.607-.213-.204-.424-.404-.636-.607-.213-.204-.424-.404-.636-.607-.213-.204-.424-.404-.636-.607l-.003-.003c-.148-.148-.296-.296-.444-.444-.148-.148-.296-.296-.444-.444-.148-.148-.296-.296-.444-.444-.148-.148-.296-.296-.444-.444-.148-.148-.296-.296-.444-.444-.148-.148-.296-.296-.444-.444z"/>
                    </svg>
                    <a href="https://wa.me/2348162079136" target="_blank" rel="noopener noreferrer" className="text-green-600 hover:text-green-700 transition-colors">WhatsApp Chat</a>
                  </div>
                </address>

                <div className="mt-6 bg-gray-50 p-4 rounded-xl">
                  <h4 className="font-bold text-gray-900 text-sm mb-2">Payment Details (OPay)</h4>
                  <p className="text-sm text-gray-600">Account: <span className="font-mono">8125472584</span></p>
                  <p className="text-sm text-gray-600">Name: Lighthouse Intel Academy</p>
                </div>
              </div>
              <div className="rounded-2xl overflow-hidden border border-gray-200 h-80 bg-gray-200">
                <iframe
                  src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3956.8!2d3.9!3d7.38!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x0%3A0x0!2zN8KwMjMnMDAuMCJOIDDCsDAyJzAwLjAiRQ!5e0!3m2!1sen!2sng!4v1"
                  width="100%"
                  height="100%"
                  style={{ border: 0 }}
                  allowFullScreen
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  title="Lighthouse Intel Academy Location"
                />
              </div>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
