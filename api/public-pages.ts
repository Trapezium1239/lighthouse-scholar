import type { VercelRequest, VercelResponse } from "@vercel/node";
import { kv } from "./lib/kv.js";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "GET") return res.status(405).json({ error: "Method not allowed" });

  try {
    const data = (await kv.get("pages")) as any[] | null;
    const pages = (data || []).filter((p: any) => p.isPublished !== false);
    return res.status(200).json(pages);
  } catch (err) {
    return res.status(500).json({ error: String(err) });
  }
}
