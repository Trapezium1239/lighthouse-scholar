import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { kv } from "@/lib/kv";
import { Course } from "@/types";

export const dynamic = "force-dynamic";

function checkAuth(request: NextRequest): boolean {
  const auth = request.headers.get("Authorization") || "";
  return auth === `Bearer ${process.env.ADMIN_SECRET}`;
}

function revalidate() {
  revalidatePath("/courses");
  revalidatePath("/");
}

export async function GET(request: NextRequest) {
  if (!checkAuth(request)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const data = await kv.get<Course[]>("courses");
  return NextResponse.json(data || []);
}

export async function POST(request: NextRequest) {
  if (!checkAuth(request)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const existing = (await kv.get<Course[]>("courses")) || [];
  const body = (await request.json()) as Omit<Partial<Course>, "id" | "createdAt" | "updatedAt" | "order">;
  const newCourse: Course = {
    ...(body as Course),
    id: Date.now().toString(36) + Math.random().toString(36).substring(2, 8),
    order: existing.length + 1,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  existing.push(newCourse);
  await kv.set("courses", existing);
  revalidate();
  return NextResponse.json(newCourse, { status: 201 });
}

export async function PUT(request: NextRequest) {
  if (!checkAuth(request)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const id = request.nextUrl.searchParams.get("id");
  const courses = (await kv.get<Course[]>("courses")) || [];
  const body = (await request.json()) as Partial<Course> & { reorder?: string[] };

  if (body.reorder) {
    const reordered = body.reorder
      .map((rid: string, i: number) => {
        const found = courses.find((c: Course) => c.id === rid);
        if (found) found.order = i + 1;
        return found;
      })
      .filter((c): c is Course => Boolean(c));
    await kv.set("courses", reordered);
    revalidate();
    return NextResponse.json(reordered);
  }

  const idx = courses.findIndex((c: Course) => c.id === id);
  if (idx === -1) return NextResponse.json({ error: "Not found" }, { status: 404 });
  courses[idx] = { ...courses[idx], ...body, updatedAt: new Date().toISOString() };
  await kv.set("courses", courses);
  revalidate();
  return NextResponse.json(courses[idx]);
}

export async function DELETE(request: NextRequest) {
  if (!checkAuth(request)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const id = request.nextUrl.searchParams.get("id");
  const courses = (await kv.get<Course[]>("courses")) || [];
  const filtered = courses.filter((c: Course) => c.id !== id);
  await kv.set("courses", filtered);
  revalidate();
  return NextResponse.json({ ok: true });
}

export const runtime = "nodejs";
export const maxDuration = 10;
