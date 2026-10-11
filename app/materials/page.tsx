"use client";

import { useEffect, useState } from "react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Icon } from "@/components/ui/icon";

const BASE_MATERIALS = [
  {
    file: "Computer Class ( Lesson 1) - IMPROVED.pptx",
    week: "Week 1",
    title: "Computer Fundamentals & Operating System Basics",
    summary: "Introduction to computers, hardware vs software, and the operating system.",
  },
  {
    file: "Computer class (Lesson Two) - IMPROVED.pptx",
    week: "Week 2",
    title: "Software & The Program Side",
    summary: "System and application software, operating system classes and market trends.",
  },
  {
    file: "Computer Class ( Week Three) - IMPROVED.pptx",
    week: "Week 3",
    title: "Files, GUI & The Keyboard",
    summary: "Files and folders, the graphical user interface, and keyboard typing basics.",
  },
  {
    file: "Computer class Week Four - IMPROVED.pptx",
    week: "Week 4",
    title: "Internet Basics & Google Products",
    summary: "Google, its products and the ecosystem behind web search and cloud services.",
  },
  {
    file: "Computer Class week five - IMPROVED.pptx",
    week: "Week 5",
    title: "External Storage & Cables",
    summary: "External storage devices, cloud services and connecting hardware with cables.",
  },
  {
    file: "Computer Class week six - IMPROVED.pptx",
    week: "Week 6",
    title: "Microsoft Office & The Internet",
    summary: "Microsoft Office apps (Word, Excel, PowerPoint, Outlook) and how the internet works.",
  },
  {
    file: "Computer Class week seven - IMPROVED.pptx",
    week: "Week 7",
    title: "Wireless Connections & Networks",
    summary: "Wireless technologies, LAN vs WLAN, Wi-Fi, Bluetooth and networking basics.",
  },
];

interface UploadedMaterial {
  id: string;
  name: string;
  link: string;
  course?: string;
  week?: string;
  tutorName?: string;
  type?: string;
  description?: string;
  videoLink?: string;
  audioLink?: string;
}

export default function MaterialsPage() {
  const [uploaded, setUploaded] = useState<UploadedMaterial[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/course-materials", { cache: "no-store" })
      .then((r) => {
        if (!r.ok) throw new Error(`Request failed: ${r.status}`);
        return r.json();
      })
      .then((data) => {
        if (cancelled) return;
        const live: UploadedMaterial[] = (data?.materials || []).filter(
          (m: UploadedMaterial) => m && m.link && (String(m.link).startsWith("http") || String(m.link).startsWith("/api/materials/file/"))
        );
        setUploaded(live);
      })
      .catch((err) => {
        console.error("Failed to load course materials:", err);
        if (!cancelled) setLoadError(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <>
      <Header />
      <main className="min-h-screen bg-gray-50">
        <section className="bg-primary text-white py-16 text-center">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
            <h1 className="text-3xl sm:text-4xl font-bold mb-3">Course Materials &amp; Downloads</h1>
            <p className="text-gray-200 max-w-2xl mx-auto">
              Weekly classroom presentations and tutor-shared materials. Everything here is publicly
              downloadable — no sign-in required.
            </p>
          </div>
        </section>

        <section className="py-12">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
            {loading && (
              <p className="text-sm text-gray-500 mb-8">Loading tutor-shared materials…</p>
            )}

            {loadError && (
              <div className="mb-8 bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-sm text-red-700">
                Could not load recently shared materials. Please refresh to try again.
              </div>
            )}

            {!loading && !loadError && uploaded.length > 0 && (
              <>
                <h2 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-4">
                  Recently shared by tutors
                </h2>
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 mb-12">
                  {uploaded.map((m) => (
                    <a
                      key={m.id}
                      href={m.link}
                      download
                      className="bg-white rounded-2xl border border-amber-200 p-6 hover:border-amber-500 hover:shadow-md transition-all flex flex-col"
                    >
                      <div className="flex items-center justify-between mb-4">
                        <span className="text-xs font-bold text-amber-600 uppercase tracking-wider">
                          {m.course || "Class"} · {m.week || ""}
                        </span>
                        <span className="text-[11px] font-semibold text-gray-400 uppercase tracking-wide">
                          {m.tutorName ? `by ${m.tutorName}` : m.type}
                        </span>
                      </div>
                      <div className="w-11 h-11 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center mb-4">
                        <Icon name="file" className="w-6 h-6" />
                      </div>
                      <h3 className="font-bold text-gray-900 mb-1">{m.name}</h3>
                      <p className="text-sm text-gray-500 mb-4">{m.description || "Tutor-shared class material."}</p>
                      {(m.videoLink || m.audioLink) && (
                        <div className="flex flex-wrap gap-2 mb-4">
                          {m.videoLink && (
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-600 bg-red-50 px-2 py-1 rounded-lg" title={m.videoLink}>
                              <Icon name="video" className="w-3.5 h-3.5" /> Video
                            </span>
                          )}
                          {m.audioLink && (
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 bg-indigo-50 px-2 py-1 rounded-lg" title={m.audioLink}>
                              <Icon name="music" className="w-3.5 h-3.5" /> Audio
                            </span>
                          )}
                        </div>
                      )}
                      <span className="mt-auto inline-flex items-center gap-2 text-amber-700 font-semibold text-sm">
                        <Icon name="download" className="w-4 h-4" />
                        Download Material
                      </span>
                    </a>
                  ))}
                </div>
              </>
            )}

            {!loading && !loadError && uploaded.length === 0 && (
              <p className="text-sm text-gray-500 mb-8">No tutor-shared materials yet.</p>
            )}

            <h2 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-4">
              Basic Class weekly decks
            </h2>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {BASE_MATERIALS.map((m) => (
                <a
                  key={m.file}
                  href={`/materials/${encodeURIComponent(m.file)}`}
                  download
                  className="group bg-white rounded-2xl border border-gray-200 p-6 hover:border-amber-500 hover:shadow-md transition-all flex flex-col"
                >
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-xs font-bold text-amber-600 uppercase tracking-wider">{m.week}</span>
                    <span className="text-[11px] font-semibold text-gray-400 uppercase tracking-wide">PPTX</span>
                  </div>
                  <div className="w-11 h-11 rounded-xl bg-primary/10 text-primary flex items-center justify-center group-hover:bg-primary group-hover:text-white transition-colors mb-4">
                    <Icon name="filePowerpoint" className="w-6 h-6" />
                  </div>
                  <h3 className="font-bold text-gray-900 mb-1 group-hover:text-primary transition-colors">{m.title}</h3>
                  <p className="text-sm text-gray-500 mb-4">{m.summary}</p>
                  <span className="mt-auto inline-flex items-center gap-2 text-primary font-semibold text-sm">
                    <Icon name="download" className="w-4 h-4" />
                    Download Slides
                  </span>
                </a>
              ))}
            </div>

            <div className="mt-10 bg-white rounded-2xl border border-gray-200 p-6 sm:p-8">
              <h2 className="font-bold text-gray-900 mb-2">Are you a tutor?</h2>
              <p className="text-sm text-gray-600 leading-relaxed">
                Tutors can upload materials from the{" "}
                <a href="/tutor" className="text-primary font-semibold hover:underline">
                  Tutor Upload page
                </a>{" "}
                — sign in with your tutor name and your file goes live here for everyone immediately.
              </p>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}