import { NextRequest, NextResponse } from "next/server";
import { CloudinaryAsset } from "@/types";

export const dynamic = "force-dynamic";

function checkAuth(request: NextRequest): boolean {
  const auth = request.headers.get("Authorization") || "";
  return auth === `Bearer ${process.env.ADMIN_SECRET}`;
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
  const r = await fetch(apiUrl, { headers: { Authorization: authHeader } });
  const result = (await r.json()) as CloudinaryListResponse;
  return NextResponse.json({ assets: result.resources || [], next_cursor: result.next_cursor || null });
}

export async function DELETE(request: NextRequest) {
  if (!checkAuth(request)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  const authHeader = "Basic " + Buffer.from(`${apiKey}:${apiSecret}`).toString("base64");

  const { public_id } = (await request.json()) as { public_id: string };
  const r = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/destroy`, {
    method: "POST",
    headers: { Authorization: authHeader, "Content-Type": "application/json" },
    body: JSON.stringify({ public_id }),
  });
  const result = (await r.json()) as CloudinaryDestroyResponse;
  return NextResponse.json(result);
}

export const runtime = "nodejs";
export const maxDuration = 10;
