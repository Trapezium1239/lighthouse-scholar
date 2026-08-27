import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { kv } from "@/lib/kv";
import { Instructor } from "@/types";

export const dynamic = "force-dynamic";

function checkAuth(request: NextRequest): boolean {
  const auth = request.headers.get("Authorization") || "";
  return auth === `Bearer ${process.env.ADMIN_SECRET}`;
}

function revalidate() {
  revalidatePath("/team");
  revalidatePath("/about");
  revalidatePath("/courses");
}

export async function GET(request: NextRequest) {
  if (!checkAuth(request)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const data = await kv.get<Instructor[]>("instructors");
  return NextResponse.json(data || []);
}

export async function POST(request: NextRequest) {
  if (!checkAuth(request)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const existing = (await kv.get<Instructor[]>("instructors")) || [];
  const body = (await request.json()) as Omit<Partial<Instructor>, "id" | "createdAt" | "updatedAt" | "order">;
  const newInstructor: Instructor = {
    ...(body as Instructor),
    id: Date.now().toString(36) + Math.random().toString(36).substring(2, 8),
    order: existing.length + 1,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  existing.push(newInstructor);
  await kv.set("instructors", existing);
  revalidate();
  return NextResponse.json(newInstructor, { status: 201 });
}

export async function PUT(request: NextRequest) {
  if (!checkAuth(request)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const id = request.nextUrl.searchParams.get("id");
  const instructors = (await kv.get<Instructor[]>("instructors")) || [];
  const body = (await request.json()) as Partial<Instructor> & { reorder?: string[] };

  if (body.reorder) {
    const reordered = body.reorder
      .map((rid: string, i: number) => {
        const found = instructors.find((inst: Instructor) => inst.id === rid);
        if (found) found.order = i + 1;
        return found;
      })
      .filter((inst): inst is Instructor => Boolean(inst));
    await kv.set("instructors", reordered);
    revalidate();
    return NextResponse.json(reordered);
  }

  const idx = instructors.findIndex((inst: Instructor) => inst.id === id);
  if (idx === -1) return NextResponse.json({ error: "Not found" }, { status: 404 });
  instructors[idx] = { ...instructors[idx], ...body, updatedAt: new Date().toISOString() };
  await kv.set("instructors", instructors);
  revalidate();
  return NextResponse.json(instructors[idx]);
}

export async function DELETE(request: NextRequest) {
  if (!checkAuth(request)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const id = request.nextUrl.searchParams.get("id");
  const instructors = (await kv.get<Instructor[]>("instructors")) || [];
  const filtered = instructors.filter((inst: Instructor) => inst.id !== id);
  await kv.set("instructors", filtered);
  revalidate();
  return NextResponse.json({ ok: true });
}

export const runtime = "nodejs";
export const maxDuration = 10;
