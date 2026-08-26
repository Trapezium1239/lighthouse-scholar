import type { VercelRequest, VercelResponse } from "@vercel/node";
import { kv } from "./lib/kv.js";

function checkAuth(req: VercelRequest): boolean {
  const auth = (req.headers.authorization || "") as string;
  return auth === `Bearer ${process.env.ADMIN_SECRET}`;
}

function generateEditToken(): string {
  return "edit_" + Date.now().toString(36) + Math.random().toString(36).substring(2, 12);
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method === "OPTIONS") return res.status(204).end();

  try {
    switch (req.method) {
      case "GET": {
        const data = (await kv.get("reviews")) as any[] | null;
        const reviews = (data || []).filter((r: any) => r.isPublished !== false);
        reviews.sort((a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        return res.status(200).json(reviews);
      }
      case "POST": {
        const body = req.body;
        const existing: any[] = ((await kv.get("reviews")) as any[]) || [];
        const editToken = generateEditToken();
        const newReview = {
          id: Date.now().toString(36) + Math.random().toString(36).substring(2, 10),
          authorName: body.authorName || "Anonymous",
          authorEmail: body.authorEmail || "",
          rating: Math.min(5, Math.max(1, Number(body.rating) || 5)),
          content: body.content || "",
          courseId: body.courseId || "",
          instructorId: body.instructorId || "",
          editToken,
          isPublished: true,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        existing.push(newReview);
        await kv.set("reviews", existing);
        return res.status(201).json({ review: newReview, editToken });
      }
      case "PUT": {
        const editToken = (req.headers["x-edit-token"] as string) || "";
        const body = req.body;
        const reviews: any[] = ((await kv.get("reviews")) as any[]) || [];
        const idx = reviews.findIndex((r: any) => r.editToken === editToken);
        if (idx === -1) return res.status(403).json({ error: "Invalid or missing edit token" });
        reviews[idx] = {
          ...reviews[idx],
          rating: Math.min(5, Math.max(1, Number(body.rating) || reviews[idx].rating)),
          content: body.content || reviews[idx].content,
          updatedAt: new Date().toISOString(),
        };
        await kv.set("reviews", reviews);
        return res.status(200).json(reviews[idx]);
      }
      case "DELETE": {
        const isAdmin = checkAuth(req);
        const id = req.query.id as string;
        const editToken = (req.headers["x-edit-token"] as string) || "";
        const reviews: any[] = ((await kv.get("reviews")) as any[]) || [];
        const idx = reviews.findIndex((r: any) => r.id === id);
        if (idx === -1) return res.status(404).json({ error: "Review not found" });
        if (!isAdmin && reviews[idx].editToken !== editToken) {
          return res.status(403).json({ error: "Unauthorized" });
        }
        const filtered = reviews.filter((r: any) => r.id !== id);
        await kv.set("reviews", filtered);
        return res.status(200).json({ ok: true });
      }
      default:
        return res.status(405).json({ error: "Method not allowed" });
    }
  } catch (err) {
    return res.status(500).json({ error: String(err) });
  }
}
