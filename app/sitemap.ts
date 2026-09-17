import type { MetadataRoute } from "next";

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
  "/portal",
  "/tutor",
  "/resources",
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const today = new Date();
  const lastModified = today.toISOString();

  const courses = await fetch(`${SITE_URL}/api/public/courses`).then((r) => r.json()).catch(() => []);
  const courseSlugs = (courses || []).map((c: { slug: string }) => c.slug).filter(Boolean);

  const resources = await import("@/data/resources.json").then((d) => (d as any).categories || []).catch(() => []);
  const resourceSlugs = resources.flatMap((cat: any) => (cat.materials || []).map((m: any) => m.slug)).filter(Boolean);

  const pages: MetadataRoute.Sitemap = BASE_ROUTES.map((route) => ({
    url: `${SITE_URL}${route === "/" ? "" : route}`,
    lastModified,
    changeFrequency: route === "/" || route === "/courses" ? "weekly" : route === "/register" ? "monthly" : "monthly",
    priority: route === "/" ? 1 : route === "/courses" || route === "/register" || route === "/portal" || route === "/tutor" ? 0.9 : 0.6,
  }));

  const coursePages: MetadataRoute.Sitemap = courseSlugs.map((slug: string) => ({
    url: `${SITE_URL}/courses/${slug}`,
    lastModified,
    changeFrequency: "monthly" as const,
    priority: 0.7,
  }));

  const resourcePages: MetadataRoute.Sitemap = resourceSlugs.map((slug: string) => ({
    url: `${SITE_URL}/resources/${slug}`,
    lastModified,
    changeFrequency: "monthly" as const,
    priority: 0.6,
  }));

  return [...pages, ...coursePages, ...resourcePages];
}
