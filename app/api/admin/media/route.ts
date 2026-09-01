import { NextRequest, NextResponse } from "next/server";
import { checkAuth } from "@/lib/auth";

export const dynamic = "force-dynamic";

interface CloudinaryAsset {
  public_id: string;
  secure_url: string;
  format: string;
  width: number;
  height: number;
  bytes: number;
  created_at: string;
}

interface CloudinaryListResponse {
  resources?: CloudinaryAsset[];
  next_cursor?: string | null;
}

interface CloudinaryDestroyResponse {
  result?: string;
  error?: { message?: string };
}

export async function GET(request: NextRequest) {
  if (!checkAuth(request)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  const authHeader = "Basic " + Buffer.from(`${apiKey}:${apiSecret}`).toString("base64");

  const cursor = request.nextUrl.searchParams.get("cursor") || "";
  const apiUrl = `https://api.cloudinary.com/v1_1/${cloudName}/resources/image/upload?prefix=lighthouse-scholar/&max_results=30${cursor ? `&next_cursor=${cursor}` : ""}`;
  const r = await fetch(apiUrl, { headers: { Authorization: "Basic " + Buffer.from(`${process.env.CLOUDINARY_API_KEY}:${process.env.CLOUDINARY_API_SECRET}`).toString("base64") } });
  const result = (await r.json()) as { resources?: any[]; next_cursor?: string | null };
  return NextResponse.json({ assets: result.resources || [], next_cursor: result.next_cursor || null });
}

export async function DELETE(request: NextRequest) {
  if (!checkAuth(request)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { public_id } = (await request.json()) as { public_id: string };
  const r = await fetch(`https://api.cloudinary.com/v1_1/${process.env.CLOUDINARY_CLOUD_NAME}/image/destroy`, {
    method: "POST",
    headers: { 
      "Authorization": "Basic " + Buffer.from(`${process.env.CLOUDINARY_API_KEY}:${process.env.CLOUDINARY_API_SECRET}`).toString("base64"),
      "Content-Type": "application/json" 
    },
    body: JSON.stringify({ public_id }),
  });
  const result = (await r.json()) as { result?: string; error?: { message?: string } };
  return NextResponse.json(result);
}

export const runtime = "nodejs";
export const maxDuration = 10;