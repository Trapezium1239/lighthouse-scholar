"use client";

import { useEffect, useMemo, useState } from "react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Icon, type IconName } from "@/components/ui/icon";
import { SHOWCASE_CATEGORIES, CATEGORY_META } from "@/lib/showcase";
import type { ShowcaseItem } from "@/types";

type Filter = "All" | (typeof SHOWCASE_CATEGORIES)[number];

export default function ShowcasePage() {
  const [filter, setFilter] = useState<Filter>("All");
  const [query, setQuery] = useState("");
  const [items, setItems] = useState<ShowcaseItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/showcase", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { items: [] }))
      .then((j) => setItems(j.items || []))
      .catch((err) => {
        console.error("Failed to load showcase items:", err);
        setItems([]);
      })
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((it) => {
      const inCategory = filter === "All" || it.category === filter;
      const inQuery =
        !q ||
        it.title.toLowerCase().includes(q) ||
        it.serial.toLowerCase().includes(q) ||
        it.initials.toLowerCase().includes(q) ||
        it.subject.toLowerCase().includes(q);
      return inCategory && inQuery;
    });
  }, [items, filter, query]);

  // Count per category for the filter bar
  const counts = useMemo(() => {
    const c: Record<string, number> = { All: items.length };
    for (const cat of SHOWCASE_CATEGORIES) c[cat] = items.filter((i) => i.category === cat).length;
    return c;
  }, [items]);

  return (
    <>
      <Header />
      <main className="min-h-screen bg-gray-50">
        <section className="bg-primary text-white py-16 sm:py-24">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <h1 className="text-4xl sm:text-5xl font-bold mb-4">Student Showcase</h1>
            <p className="text-xl text-gray-200 max-w-3xl mx-auto">
              Real work from our students — assignments, presentations and spreadsheets. Files are public and downloadable.
            </p>
          </div>
        </section>

        <section className="py-16 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
              <div className="flex flex-wrap gap-2">
                {(["All", ...SHOWCASE_CATEGORIES] as Filter[]).map((f) => (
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
                    {f} ({counts[f] ?? 0})
                  </button>
                ))}
              </div>
              <div className="relative sm:w-64">
                <svg className="w-5 h-5 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search title, serial, initials..."
                  aria-label="Search showcase"
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
            </div>

            {loading ? (
              <div className="text-center py-20 text-gray-500">Loading showcase…</div>
            ) : items.length === 0 ? (
              <div className="text-center py-20">
                <svg className="w-20 h-20 text-gray-300 mx-auto mb-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                <h2 className="text-2xl font-bold text-gray-900 mb-3">Featured Work Coming Soon</h2>
                <p className="text-gray-600 max-w-md mx-auto">
                  Students&apos; assignments and projects will appear here as they are added.
                </p>
              </div>
            ) : filtered.length === 0 ? (
              <div className="text-center py-20">
                <h2 className="text-2xl font-bold text-gray-900 mb-3">No work matches your search</h2>
                <button
                  onClick={() => { setFilter("All"); setQuery(""); }}
                  className="inline-block bg-primary text-white px-6 py-3 rounded-lg font-semibold hover:bg-primary-dark transition-colors"
                >
                  Show All
                </button>
              </div>
            ) : (
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {filtered.map((item) => {
                  const style = CATEGORY_META[item.category as keyof typeof CATEGORY_META] || CATEGORY_META["Word Processing"];
                  return (
                    <article
                      key={item.id}
                      className="bg-white border border-gray-200 rounded-2xl overflow-hidden hover:shadow-lg transition-shadow flex flex-col"
                    >
                      <div className={`relative ${style.tile} h-44 flex items-center justify-center`}>
                        <Icon name={style.icon as IconName} size="5x" className="text-white" />
                        <span className={`absolute top-3 left-3 px-2.5 py-0.5 rounded-full text-xs font-semibold ${style.badge}`}>
                          {item.category}
                        </span>
                        <span className="absolute top-3 right-3 px-2.5 py-0.5 rounded-full text-xs font-medium bg-black/30 text-white font-mono">
                          {item.serial}
                        </span>
                      </div>
                      <div className="p-6 flex flex-col flex-1">
                        <h3 className="text-lg font-bold text-gray-900 mb-1">{item.title}</h3>
                        <p className="text-sm text-gray-500 mb-3">{item.initials} · {item.subject}</p>
                        <div className="flex flex-wrap gap-1.5 mb-5">
                          <span className="px-2 py-0.5 rounded bg-gray-100 text-gray-600 text-xs font-medium">{item.subject}</span>
                        </div>
                        <a
                          href={item.link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center justify-center gap-2 bg-primary text-white px-4 py-2.5 rounded-lg text-sm font-semibold hover:bg-primary-dark transition-colors mt-auto"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                          </svg>
                          Download File
                        </a>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}