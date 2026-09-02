import type { MetadataRoute } from "next";
import { kv } from "@/lib/kv";
import type { Course, PageContent } from "@/types";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://lighthouseintelacademy.com";

const BASE_ROUTES = [
  "/",
  "/about",
  "/team",
  "/courses",
  "/materials",
  "/register",
  "/community",
  "/showcase",
  "/verify",
  "/contact",
  "/faq",
  "/privacy",
  "/terms",
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const today = new Date();
  const lastModified = today.toISOString();

  const staticEntries: MetadataRoute.Sitemap = BASE_ROUTES.map((route) => ({
    url: `${SITE_URL}${route === "/" ? "" : route}`,
    lastModified,
    changeFrequency: route === "/" || route === "/courses" ? "weekly" : "monthly",
    priority: route === "/" ? 1 : route === "/courses" || route === "/register" ? 0.9 : 0.6,
  }));

  try {
    const [courses, pages] = await Promise.all([
      kv.get<Course[]>("courses").catch(() => null),
      kv.get<PageContent[]>("pages").catch(() => null),
    ]);

    const courseEntries: MetadataRoute.Sitemap = (courses || [])
      .filter((c) => c.isPublished)
      .map((c) => ({
        url: `${SITE_URL}/courses/${c.slug}`,
        lastModified: c.updatedAt || lastModified,
        changeFrequency: "weekly" as const,
        priority: 0.8,
      }));

    const pageEntries: MetadataRoute.Sitemap = (pages || [])
      .filter((p) => p.isPublished)
      .map((p) => ({
        url: `${SITE_URL}/${p.slug}`,
        lastModified: p.updatedAt || lastModified,
        changeFrequency: "monthly" as const,
        priority: 0.7,
      }));

    return [...staticEntries, ...courseEntries, ...pageEntries];
  } catch {
    return staticEntries;
  }
}
