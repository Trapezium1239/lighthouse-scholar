import type { VercelRequest, VercelResponse } from "@vercel/node";
import { kv } from "./lib/kv.js";

const CORS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Content-Type": "application/json",
};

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
        const data = await kv.get("courses");
        return res.status(200).json(data || []);
      }
      case "POST": {
        const existing: any[] = ((await kv.get("courses")) as any[]) || [];
        const newCourse = {
          id: Date.now().toString(36) + Math.random().toString(36).substring(2, 8),
          ...req.body,
          order: existing.length + 1,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        existing.push(newCourse);
        await kv.set("courses", existing);
        return res.status(201).json(newCourse);
      }
      case "PUT": {
        const id = req.query.id as string;
        const courses: any[] = ((await kv.get("courses")) as any[]) || [];
        const body = req.body;

        if (body.reorder) {
          const reordered = body.reorder.map((rid: string, i: number) => {
            const found = courses.find((c: any) => c.id === rid);
            if (found) found.order = i + 1;
            return found;
          }).filter(Boolean);
          await kv.set("courses", reordered);
          return res.status(200).json(reordered);
        }

        const idx = courses.findIndex((c: any) => c.id === id);
        if (idx === -1) return res.status(404).json({ error: "Not found" });
        courses[idx] = { ...courses[idx], ...body, updatedAt: new Date().toISOString() };
        await kv.set("courses", courses);
        return res.status(200).json(courses[idx]);
      }
      case "DELETE": {
        const id = req.query.id as string;
        const courses: any[] = ((await kv.get("courses")) as any[]) || [];
        const filtered = courses.filter((c: any) => c.id !== id);
        await kv.set("courses", filtered);
        return res.status(200).json({ ok: true });
      }
      default:
        return res.status(405).json({ error: "Method not allowed" });
    }
  } catch (err) {
    return res.status(500).json({ error: String(err) });
  }
}

export const config = { api: { bodyParser: { sizeLimit: "10mb" } } };
