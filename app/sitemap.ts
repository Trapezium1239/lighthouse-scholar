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
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const today = new Date();
  const lastModified = today.toISOString();

  return BASE_ROUTES.map((route) => ({
    url: `${SITE_URL}${route === "/" ? "" : route}`,
    lastModified,
    changeFrequency: route === "/" || route === "/courses" ? "weekly" : "monthly",
    priority: route === "/" ? 1 : route === "/courses" || route === "/register" ? 0.9 : 0.6,
  }));
}
