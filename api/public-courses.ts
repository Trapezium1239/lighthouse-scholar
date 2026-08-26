import type { VercelRequest, VercelResponse } from "@vercel/node";
import { kv } from "./lib/kv.js";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "GET") return res.status(405).json({ error: "Method not allowed" });

  try {
    const data = (await kv.get("courses")) as any[] | null;
    const courses = (data || []).filter((c: any) => c.isPublished !== false);
    courses.sort((a: any, b: any) => (a.order || 0) - (b.order || 0));
    return res.status(200).json(courses);
  } catch (err) {
    return res.status(500).json({ error: String(err) });
  }
}
