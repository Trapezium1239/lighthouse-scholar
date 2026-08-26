import type { VercelRequest, VercelResponse } from "@vercel/node";
import { kv } from "./lib/kv.js";

function checkAuth(req: VercelRequest): boolean {
  const auth = (req.headers.authorization || "") as string;
  return auth === `Bearer ${process.env.ADMIN_SECRET}`;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method === "OPTIONS") return res.status(204).end();
  if (!checkAuth(req)) return res.status(401).json({ error: "Unauthorized" });
  if (req.method !== "GET") return res.status(405).json({ error: "Method not allowed" });

  try {
    const [courses, instructors, pages, reviews] = await Promise.all([
      kv.get("courses"),
      kv.get("instructors"),
      kv.get("pages"),
      kv.get("reviews"),
    ]);

    const backup = {
      courses: courses || [],
      instructors: instructors || [],
      pages: pages || [],
      reviews: reviews || [],
      exportedAt: new Date().toISOString(),
      version: "1.0",
    };

    res.setHeader("Content-Type", "application/json");
    res.setHeader("Content-Disposition", `attachment; filename="lighthouse-backup-${new Date().toISOString().slice(0, 10)}.json"`);
    return res.status(200).json(backup);
  } catch (err) {
    return res.status(500).json({ error: String(err) });
  }
}
