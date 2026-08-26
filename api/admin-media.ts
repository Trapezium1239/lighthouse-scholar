import type { VercelRequest, VercelResponse } from "@vercel/node";

function checkAuth(req: VercelRequest): boolean {
  const auth = (req.headers.authorization || "") as string;
  return auth === `Bearer ${process.env.ADMIN_SECRET}`;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method === "OPTIONS") return res.status(204).end();
  if (!checkAuth(req)) return res.status(401).json({ error: "Unauthorized" });

  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  const authHeader = "Basic " + Buffer.from(`${apiKey}:${apiSecret}`).toString("base64");

  try {
    switch (req.method) {
      case "GET": {
        const cursor = (req.query.cursor as string) || "";
        const apiUrl = `https://api.cloudinary.com/v1_1/${cloudName}/resources/image/upload?prefix=lighthouse-scholar/&max_results=30${cursor ? `&next_cursor=${cursor}` : ""}`;
        const r = await fetch(apiUrl, { headers: { Authorization: authHeader } });
        const result: any = await r.json();
        return res.status(200).json({ assets: result.resources || [], next_cursor: result.next_cursor || null });
      }
      case "DELETE": {
        const { public_id } = req.body;
        const r = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/destroy`, {
          method: "POST",
          headers: { Authorization: authHeader, "Content-Type": "application/json" },
          body: JSON.stringify({ public_id }),
        });
        const result: any = await r.json();
        return res.status(200).json(result);
      }
      default:
        return res.status(405).json({ error: "Method not allowed" });
    }
  } catch (err) {
    return res.status(500).json({ error: String(err) });
  }
}
