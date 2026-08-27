"use client";

import { useMemo, useState } from "react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";

type Category = "Web Dev" | "Graphic Design" | "Video" | "Data Analysis";

interface Project {
  id: string;
  title: string;
  student: string;
  track: string;
  edition: string;
  category: Category;
  description: string;
  url?: string;
  tags: string[];
}

// Real student projects will be added here as they are provided.
const PROJECTS: Project[] = [];

const CATEGORY_STYLES: Record<Category, { tile: string; icon: JSX.Element; badge: string }> = {
  "Web Dev": {
    tile: "from-blue-600 to-indigo-700",
    badge: "bg-blue-100 text-blue-800",
    icon: (
      <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
      </svg>
    ),
  },
  "Graphic Design": {
    tile: "from-purple-600 to-fuchsia-700",
    badge: "bg-purple-100 text-purple-800",
    icon: (
      <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
      </svg>
    ),
  },
  Video: {
    tile: "from-rose-600 to-red-700",
    badge: "bg-rose-100 text-rose-800",
    icon: (
      <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
      </svg>
    ),
  },
  "Data Analysis": {
    tile: "from-emerald-600 to-teal-700",
    badge: "bg-emerald-100 text-emerald-800",
    icon: (
      <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
      </svg>
    ),
  },
};

const FILTERS: Array<Category | "All"> = ["All", "Web Dev", "Graphic Design", "Video", "Data Analysis"];

export default function ShowcasePage() {
  const [filter, setFilter] = useState<Category | "All">("All");
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return PROJECTS.filter((p) => {
      const inCategory = filter === "All" || p.category === filter;
      const inQuery =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.student.toLowerCase().includes(q) ||
        p.tags.some((t) => t.toLowerCase().includes(q));
      return inCategory && inQuery;
    });
  }, [filter, query]);

  return (
    <>
      <Header />
      <main className="min-h-screen bg-gray-50">
        <section className="bg-primary text-white py-16 sm:py-24">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <h1 className="text-4xl sm:text-5xl font-bold mb-4">Student Showcase</h1>
            <p className="text-xl text-gray-200 max-w-3xl mx-auto">
              Work from our students — real projects, real skills, real results across web, design, video and data.
            </p>
          </div>
        </section>

        <section className="py-16 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
              <div className="flex flex-wrap gap-2">
                {FILTERS.map((f) => (
                  <button
                    key={f}
                    onClick={() => setFilter(f)}
                    aria-pressed={filter === f}
                    className={`px-4 py-2 rounded-lg text-sm font-medium border-2 transition-colors ${
                      filter === f
                        ? "border-primary bg-primary text-white"
                        : "border-gray-300 bg-white text-gray-700 hover:border-primary/50"
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
              <div className="relative sm:w-64">
                <svg className="w-5 h-5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search projects, students, skills..."
                  aria-label="Search showcase projects"
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
            </div>

            {PROJECTS.length === 0 ? (
              <div className="text-center py-20">
                <svg className="w-20 h-20 text-gray-300 mx-auto mb-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                <h2 className="text-2xl font-bold text-gray-900 mb-3">Featured Projects Coming Soon</h2>
                <p className="text-gray-600 max-w-md mx-auto mb-8">
                  Our students are working on amazing projects across web development, graphic design, video and data analysis. Check back soon to see their work featured here.
                </p>
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 max-w-4xl mx-auto text-left">
                  <div className="bg-gray-50 p-6 rounded-2xl border border-gray-200">
                    <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center mx-auto mb-4">
                      <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" /></svg>
                    </div>
                    <h4 className="font-bold text-gray-900 mb-2 text-center">Web Projects</h4>
                    <p className="text-gray-600 text-sm">Websites and web apps built by our students</p>
                  </div>
                  <div className="bg-gray-50 p-6 rounded-2xl border border-gray-200">
                    <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center mx-auto mb-4">
                      <svg className="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" /></svg>
                    </div>
                    <h4 className="font-bold text-gray-900 mb-2 text-center">Design Work</h4>
                    <p className="text-gray-600 text-sm">Graphics, logos, and visual designs</p>
                  </div>
                  <div className="bg-gray-50 p-6 rounded-2xl border border-gray-200">
                    <div className="w-12 h-12 bg-emerald-100 rounded-xl flex items-center justify-center mx-auto mb-4">
                      <svg className="w-6 h-6 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>
                    </div>
                    <h4 className="font-bold text-gray-900 mb-2 text-center">Data Analysis</h4>
                    <p className="text-gray-600 text-sm">SPSS reports and data dashboards</p>
                  </div>
                </div>
              </div>
            ) : filtered.length === 0 ? (
              <div className="text-center py-20">
                <h2 className="text-2xl font-bold text-gray-900 mb-3">No projects match your search</h2>
                <button
                  onClick={() => { setFilter("All"); setQuery(""); }}
                  className="inline-block bg-primary text-white px-6 py-3 rounded-lg font-semibold hover:bg-primary-dark transition-colors"
                >
                  Show All Projects
                </button>
              </div>
            ) : (
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {filtered.map((project) => {
                  const style = CATEGORY_STYLES[project.category];
                  return (
                    <article
                      key={project.id}
                      className="bg-white border border-gray-200 rounded-2xl overflow-hidden hover:shadow-lg transition-shadow flex flex-col"
                    >
                      <div className={`relative bg-gradient-to-br ${style.tile} h-44 flex items-center justify-center text-white`}>
                        {style.icon}
                        <span className={`absolute top-3 left-3 px-2.5 py-0.5 rounded-full text-xs font-semibold ${style.badge}`}>
                          {project.category}
                        </span>
                        <span className="absolute top-3 right-3 px-2.5 py-0.5 rounded-full text-xs font-medium bg-black/30 text-white">
                          {project.edition}
                        </span>
                      </div>
                      <div className="p-6 flex flex-col flex-1">
                        <h3 className="text-lg font-bold text-gray-900 mb-1">{project.title}</h3>
                        <p className="text-sm text-gray-500 mb-3">
                          {project.student} · {project.track}
                        </p>
                        <p className="text-gray-600 text-sm flex-1 mb-4">{project.description}</p>
                        <div className="flex flex-wrap gap-1.5 mb-5">
                          {project.tags.map((tag) => (
                            <span key={tag} className="px-2 py-0.5 rounded bg-gray-100 text-gray-600 text-xs font-medium">
                              {tag}
                            </span>
                          ))}
                        </div>
                        {project.url ? (
                          <a
                            href={project.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center justify-center gap-2 bg-primary text-white px-4 py-2.5 rounded-lg text-sm font-semibold hover:bg-primary-dark transition-colors"
                          >
                            View Project
                          </a>
                        ) : null}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        <section className="py-16 bg-gray-50 text-center">
          <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Are You a Graduate?</h2>
            <p className="text-gray-600 mb-6">
              Want to showcase your project? Send us your work and we&apos;ll feature it here.
            </p>
            <a
              href="mailto:lighthouseintelacademy@gmail.com?subject=Showcase%20Submission"
              className="inline-flex items-center gap-2 bg-primary text-white px-6 py-3 rounded-lg font-semibold hover:bg-primary-dark transition-colors"
            >
              Submit Your Project
            </a>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
