import Link from "next/link";
import Image from "next/image";

export default function NotFound() {
  return (
    <main className="min-h-screen bg-[#0B192C] text-white flex items-center justify-center px-4 py-16">
      <div className="max-w-2xl w-full text-center">
        <Link href="/" aria-label="Lighthouse Intel Academy Home" className="inline-block mb-8">
          <Image
            src="/Logo.png"
            alt="Lighthouse Intel Academy"
            width={320}
            height={175}
            priority
            className="w-56 sm:w-64 mx-auto object-contain"
          />
        </Link>

        <p className="text-[#C9A227] font-semibold tracking-widest uppercase text-sm mb-2">404 — Lost in the dark</p>
        <h1 className="text-5xl sm:text-6xl font-extrabold mb-4">Page Not Found</h1>
        <p className="text-lg text-slate-200 max-w-xl mx-auto mb-8">
          The page you&apos;re looking for doesn&apos;t exist or may have moved. Don&apos;t worry — every lighthouse guides you back to safe waters.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Link
            href="/"
            className="inline-flex items-center justify-center gap-2 bg-[#C9A227] text-[#0B192C] px-7 py-3 rounded-lg font-bold hover:bg-[#b8931f] transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l9-9 9 9M5 10v10a1 1 0 001 1h3a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1h3a1 1 0 001-1V10" />
            </svg>
            Back to Home
          </Link>
          <Link
            href="/courses/"
            className="inline-flex items-center justify-center gap-2 bg-white/10 text-white px-7 py-3 rounded-lg font-semibold hover:bg-white/20 transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
            </svg>
            Explore Courses
          </Link>
        </div>
      </div>
    </main>
  );
}
