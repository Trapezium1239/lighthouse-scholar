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
        const data = await kv.get("instructors");
        return res.status(200).json(data || []);
      }
      case "POST": {
        const existing: any[] = ((await kv.get("instructors")) as any[]) || [];
        const newInstructor = {
          id: Date.now().toString(36) + Math.random().toString(36).substring(2, 8),
          ...req.body,
          order: existing.length + 1,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        existing.push(newInstructor);
        await kv.set("instructors", existing);
        return res.status(201).json(newInstructor);
      }
      case "PUT": {
        const id = req.query.id as string;
        const instructors: any[] = ((await kv.get("instructors")) as any[]) || [];
        const body = req.body;

        if (body.reorder) {
          const reordered = body.reorder.map((rid: string, i: number) => {
            const found = instructors.find((inst: any) => inst.id === rid);
            if (found) found.order = i + 1;
            return found;
          }).filter(Boolean);
          await kv.set("instructors", reordered);
          return res.status(200).json(reordered);
        }

        const idx = instructors.findIndex((inst: any) => inst.id === id);
        if (idx === -1) return res.status(404).json({ error: "Not found" });
        instructors[idx] = { ...instructors[idx], ...body, updatedAt: new Date().toISOString() };
        await kv.set("instructors", instructors);
        return res.status(200).json(instructors[idx]);
      }
      case "DELETE": {
        const id = req.query.id as string;
        const instructors: any[] = ((await kv.get("instructors")) as any[]) || [];
        const filtered = instructors.filter((inst: any) => inst.id !== id);
        await kv.set("instructors", filtered);
        return res.status(200).json({ ok: true });
      }
      default:
        return res.status(405).json({ error: "Method not allowed" });
    }
  } catch (err) {
    return res.status(500).json({ error: String(err) });
  }
}
