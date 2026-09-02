"use client";

import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";

const MATERIALS = [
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

export default function MaterialsPage() {
  return (
    <>
      <Header />
      <main className="min-h-screen bg-gray-50">
        <section className="bg-primary text-white py-16 text-center">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
            <h1 className="text-3xl sm:text-4xl font-bold mb-3">Course Materials &amp; Downloads</h1>
            <p className="text-gray-200 max-w-2xl mx-auto">
              Download the weekly classroom presentations from the Basic Class track. Each deck covers one
              week&apos;s lesson with diagrams, charts and key takeaways you can study, print or follow along with.
            </p>
          </div>
        </section>

        <section className="py-12">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {MATERIALS.map((m) => (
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
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                  </div>
                  <h3 className="font-bold text-gray-900 mb-1 group-hover:text-primary transition-colors">{m.title}</h3>
                  <p className="text-sm text-gray-500 mb-4">{m.summary}</p>
                  <span className="mt-auto inline-flex items-center gap-2 text-primary font-semibold text-sm">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                    </svg>
                    Download Slides
                  </span>
                </a>
              ))}
            </div>

            <div className="mt-10 bg-white rounded-2xl border border-gray-200 p-6 sm:p-8">
              <h2 className="font-bold text-gray-900 mb-2">About these materials</h2>
              <p className="text-sm text-gray-600 leading-relaxed">
                These are the official lesson slides used in our <strong>Basic Class</strong> (Computer
                Fundamentals, Typing, MS Office &amp; File Management). Files are in PowerPoint (.pptx) format
                and open in Microsoft PowerPoint, Google Slides or any compatible presentation app. Simply click
                a card to download. All files are also backed up to the class Google Drive folder.
              </p>
              <a
                href="https://drive.google.com/drive/folders/1LnfiyKLC-vF0r18NYKVZdfyzeFvxSrTm"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 mt-4 text-primary font-semibold hover:underline"
              >
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 14.933V2.867h1.733v12.066H12z" />
                  <path d="M12 9.533c0-1.467-.533-2.2-2.667-2.2H1A6.53 6.53 0 0112 9.533z" />
                </svg>
                Open Materials Folder on Google Drive →
              </a>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
