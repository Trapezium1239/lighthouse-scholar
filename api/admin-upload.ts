import type { VercelRequest, VercelResponse } from "@vercel/node";

function checkAuth(req: VercelRequest): boolean {
  const auth = (req.headers.authorization || "") as string;
  return auth === `Bearer ${process.env.ADMIN_SECRET}`;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method === "OPTIONS") return res.status(204).end();
  if (!checkAuth(req)) return res.status(401).json({ error: "Unauthorized" });
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  const authHeader = "Basic " + Buffer.from(`${apiKey}:${apiSecret}`).toString("base64");

  try {
    const { file, folder } = req.body;
    const uploadFolder = folder || "lighthouse-scholar/uploads";

    const formData = new URLSearchParams();
    formData.append("file", file);
    formData.append("folder", uploadFolder);
    formData.append("upload_preset", "ml_default");

    const r = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
      method: "POST",
      headers: { Authorization: authHeader },
      body: formData,
    });

    if (!r.ok) {
      const err = await r.text();
      return res.status(500).json({ error: err });
    }

    const result: any = await r.json();
    return res.status(200).json({
      url: result.secure_url,
      public_id: result.public_id,
      width: result.width,
      height: result.height,
    });
  } catch (err) {
    return res.status(500).json({ error: String(err) });
  }
}

export const config = { api: { bodyParser: { sizeLimit: "20mb" } } };
