import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { kv } from "@/lib/kv";
import { PageContent } from "@/types";

export const dynamic = "force-dynamic";

function checkAuth(request: NextRequest): boolean {
  const auth = request.headers.get("Authorization") || "";
  return auth === `Bearer ${process.env.ADMIN_SECRET}`;
}

function revalidate() {
  revalidatePath("/");
  revalidatePath("/about");
  revalidatePath("/courses");
}

export async function GET(request: NextRequest) {
  if (!checkAuth(request)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const data = await kv.get<PageContent[]>("pages");
  return NextResponse.json(data || []);
}

export async function POST(request: NextRequest) {
  if (!checkAuth(request)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const existing = (await kv.get<PageContent[]>("pages")) || [];
  const body = (await request.json()) as Omit<Partial<PageContent>, "id" | "updatedAt">;
  const newPage: PageContent = {
    ...(body as PageContent),
    id: Date.now().toString(36) + Math.random().toString(36).substring(2, 8),
    updatedAt: new Date().toISOString(),
  };
  existing.push(newPage);
  await kv.set("pages", existing);
  revalidate();
  return NextResponse.json(newPage, { status: 201 });
}

export async function PUT(request: NextRequest) {
  if (!checkAuth(request)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const id = request.nextUrl.searchParams.get("id");
  const pages = (await kv.get<PageContent[]>("pages")) || [];
  const body = (await request.json()) as Partial<PageContent>;
  const idx = pages.findIndex((p: PageContent) => p.id === id);
  if (idx === -1) return NextResponse.json({ error: "Not found" }, { status: 404 });
  pages[idx] = { ...pages[idx], ...body, updatedAt: new Date().toISOString() };
  await kv.set("pages", pages);
  revalidate();
  return NextResponse.json(pages[idx]);
}

export async function DELETE(request: NextRequest) {
  if (!checkAuth(request)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const id = request.nextUrl.searchParams.get("id");
  const pages = (await kv.get<PageContent[]>("pages")) || [];
  const filtered = pages.filter((p: PageContent) => p.id !== id);
  await kv.set("pages", filtered);
  revalidate();
  return NextResponse.json({ ok: true });
}

export const runtime = "nodejs";
export const maxDuration = 10;
