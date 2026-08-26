import { NextRequest, NextResponse } from "next/server";
import { kv } from "@/lib/kv";

export const dynamic = "force-dynamic";

function checkAuth(request: NextRequest): boolean {
  const auth = request.headers.get("Authorization") || "";
  return auth === `Bearer ${process.env.ADMIN_SECRET}`;
}

export async function GET(request: NextRequest) {
  if (!checkAuth(request)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const data = await kv.get("instructors");
  return NextResponse.json(data || []);
}

export async function POST(request: NextRequest) {
  if (!checkAuth(request)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const existing: any[] = ((await kv.get("instructors")) as any[]) || [];
  const body = await request.json();
  const newInstructor = {
    id: Date.now().toString(36) + Math.random().toString(36).substring(2, 8),
    ...body,
    order: existing.length + 1,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  existing.push(newInstructor);
  await kv.set("instructors", existing);
  return NextResponse.json(newInstructor, { status: 201 });
}

export async function PUT(request: NextRequest) {
  if (!checkAuth(request)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const id = request.nextUrl.searchParams.get("id");
  const instructors: any[] = ((await kv.get("instructors")) as any[]) || [];
  const body = await request.json();

  if (body.reorder) {
    const reordered = body.reorder.map((rid: string, i: number) => {
      const found = instructors.find((inst: any) => inst.id === rid);
      if (found) found.order = i + 1;
      return found;
    }).filter(Boolean);
    await kv.set("instructors", reordered);
    return NextResponse.json(reordered);
  }

  const idx = instructors.findIndex((inst: any) => inst.id === id);
  if (idx === -1) return NextResponse.json({ error: "Not found" }, { status: 404 });
  instructors[idx] = { ...instructors[idx], ...body, updatedAt: new Date().toISOString() };
  await kv.set("instructors", instructors);
  return NextResponse.json(instructors[idx]);
}

export async function DELETE(request: NextRequest) {
  if (!checkAuth(request)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const id = request.nextUrl.searchParams.get("id");
  const instructors: any[] = ((await kv.get("instructors")) as any[]) || [];
  const filtered = instructors.filter((inst: any) => inst.id !== id);
  await kv.set("instructors", filtered);
  return NextResponse.json({ ok: true });
}
