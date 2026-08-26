import { NextRequest, NextResponse } from "next/server";
import { kv } from "@/lib/kv";

export const dynamic = "force-dynamic";

function checkAuth(request: NextRequest): boolean {
  const auth = request.headers.get("Authorization") || "";
  return auth === `Bearer ${process.env.ADMIN_SECRET}`;
}

export async function GET(request: NextRequest) {
  if (!checkAuth(request)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const data = await kv.get("pages");
  return NextResponse.json(data || []);
}

export async function POST(request: NextRequest) {
  if (!checkAuth(request)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const existing: any[] = ((await kv.get("pages")) as any[]) || [];
  const body = await request.json();
  const newPage = {
    id: Date.now().toString(36) + Math.random().toString(36).substring(2, 8),
    ...body,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  existing.push(newPage);
  await kv.set("pages", existing);
  return NextResponse.json(newPage, { status: 201 });
}

export async function PUT(request: NextRequest) {
  if (!checkAuth(request)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const id = request.nextUrl.searchParams.get("id");
  const pages: any[] = ((await kv.get("pages")) as any[]) || [];
  const body = await request.json();
  const idx = pages.findIndex((p: any) => p.id === id);
  if (idx === -1) return NextResponse.json({ error: "Not found" }, { status: 404 });
  pages[idx] = { ...pages[idx], ...body, updatedAt: new Date().toISOString() };
  await kv.set("pages", pages);
  return NextResponse.json(pages[idx]);
}

export async function DELETE(request: NextRequest) {
  if (!checkAuth(request)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const id = request.nextUrl.searchParams.get("id");
  const pages: any[] = ((await kv.get("pages")) as any[]) || [];
  const filtered = pages.filter((p: any) => p.id !== id);
  await kv.set("pages", filtered);
  return NextResponse.json({ ok: true });
}
