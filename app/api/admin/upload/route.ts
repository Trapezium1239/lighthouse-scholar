import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

function checkAuth(request: NextRequest): boolean {
  const auth = request.headers.get("Authorization") || "";
  return auth === `Bearer ${process.env.ADMIN_SECRET}`;
}

interface CloudinaryUploadResponse {
  secure_url?: string;
  public_id?: string;
  width?: number;
  height?: number;
  error?: { message?: string };
}

export async function POST(request: NextRequest) {
  if (!checkAuth(request)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  const authHeader = "Basic " + Buffer.from(`${apiKey}:${apiSecret}`).toString("base64");

  const { file, folder } = (await request.json()) as { file: string; folder?: string };
  const uploadFolder = folder || "lighthouse-scholar/uploads";

  // File validation: max 10MB, image/* only
  const MAX_SIZE_BYTES = 10 * 1024 * 1024;
  const dataUriMatch = file.match(/^data:([^;]+);base64,(.+)$/);
  if (dataUriMatch) {
    const mimeType = dataUriMatch[1];
    const base64Data = dataUriMatch[2];
    if (!mimeType.startsWith("image/")) {
      return NextResponse.json({ error: "Only image files are allowed" }, { status: 400 });
    }
    const sizeBytes = Math.ceil((base64Data.length * 3) / 4);
    if (sizeBytes > MAX_SIZE_BYTES) {
      return NextResponse.json({ error: "File too large (max 10MB)" }, { status: 400 });
    }
  }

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
    return NextResponse.json({ error: err }, { status: 500 });
  }

  const result = (await r.json()) as CloudinaryUploadResponse;
  return NextResponse.json({
    url: result.secure_url,
    public_id: result.public_id,
    width: result.width,
    height: result.height,
  });
}

export const runtime = "nodejs";
export const maxDuration = 10;
