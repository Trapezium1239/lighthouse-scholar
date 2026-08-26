import { NextRequest, NextResponse } from "next/server";
import { kv } from "@/lib/kv";

export const dynamic = "force-dynamic";

function checkAuth(request: NextRequest): boolean {
  const auth = request.headers.get("Authorization") || "";
  return auth === `Bearer ${process.env.ADMIN_SECRET}`;
}

export async function GET(request: NextRequest) {
  if (!checkAuth(request)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const data = await kv.get("courses");
  return NextResponse.json(data || []);
}

export async function POST(request: NextRequest) {
  if (!checkAuth(request)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const existing: any[] = ((await kv.get("courses")) as any[]) || [];
  const body = await request.json();
  const newCourse = {
    id: Date.now().toString(36) + Math.random().toString(36).substring(2, 8),
    ...body,
    order: existing.length + 1,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  existing.push(newCourse);
  await kv.set("courses", existing);
  return NextResponse.json(newCourse, { status: 201 });
}

export async function PUT(request: NextRequest) {
  if (!checkAuth(request)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const id = request.nextUrl.searchParams.get("id");
  const courses: any[] = ((await kv.get("courses")) as any[]) || [];
  const body = await request.json();

  if (body.reorder) {
    const reordered = body.reorder.map((rid: string, i: number) => {
      const found = courses.find((c: any) => c.id === rid);
      if (found) found.order = i + 1;
      return found;
    }).filter(Boolean);
    await kv.set("courses", reordered);
    return NextResponse.json(reordered);
  }

  const idx = courses.findIndex((c: any) => c.id === id);
  if (idx === -1) return NextResponse.json({ error: "Not found" }, { status: 404 });
  courses[idx] = { ...courses[idx], ...body, updatedAt: new Date().toISOString() };
  await kv.set("courses", courses);
  return NextResponse.json(courses[idx]);
}

export async function DELETE(request: NextRequest) {
  if (!checkAuth(request)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const id = request.nextUrl.searchParams.get("id");
  const courses: any[] = ((await kv.get("courses")) as any[]) || [];
  const filtered = courses.filter((c: any) => c.id !== id);
  await kv.set("courses", filtered);
  return NextResponse.json({ ok: true });
}

export const runtime = "nodejs";
export const maxDuration = 10;
