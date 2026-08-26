import type { VercelRequest, VercelResponse } from "@vercel/node";
import { kv } from "./lib/kv.js";

function checkAuth(req: VercelRequest): boolean {
  const auth = (req.headers.authorization || "") as string;
  return auth === `Bearer ${process.env.ADMIN_SECRET}`;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method === "OPTIONS") return res.status(204).end();
  if (!checkAuth(req)) return res.status(401).json({ error: "Unauthorized" });

  try {
    switch (req.method) {
      case "GET": {
        const data = await kv.get("pages");
        return res.status(200).json(data || []);
      }
      case "POST": {
        const existing: any[] = ((await kv.get("pages")) as any[]) || [];
        const newPage = {
          id: Date.now().toString(36) + Math.random().toString(36).substring(2, 8),
          ...req.body,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        existing.push(newPage);
        await kv.set("pages", existing);
        return res.status(201).json(newPage);
      }
      case "PUT": {
        const id = req.query.id as string;
        const pages: any[] = ((await kv.get("pages")) as any[]) || [];
        const body = req.body;
        const idx = pages.findIndex((p: any) => p.id === id);
        if (idx === -1) return res.status(404).json({ error: "Not found" });
        pages[idx] = { ...pages[idx], ...body, updatedAt: new Date().toISOString() };
        await kv.set("pages", pages);
        return res.status(200).json(pages[idx]);
      }
      case "DELETE": {
        const id = req.query.id as string;
        const pages: any[] = ((await kv.get("pages")) as any[]) || [];
        const filtered = pages.filter((p: any) => p.id !== id);
        await kv.set("pages", filtered);
        return res.status(200).json({ ok: true });
      }
      default:
        return res.status(405).json({ error: "Method not allowed" });
    }
  } catch (err) {
    return res.status(500).json({ error: String(err) });
  }
}
