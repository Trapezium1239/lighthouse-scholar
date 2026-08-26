import { NextRequest, NextResponse } from "next/server";
import { kv } from "@/lib/kv";

export const dynamic = "force-dynamic";

function checkAuth(request: NextRequest): boolean {
  const auth = request.headers.get("Authorization") || "";
  return auth === `Bearer ${process.env.ADMIN_SECRET}`;
}

function generateEditToken(): string {
  return "edit_" + Date.now().toString(36) + Math.random().toString(36).substring(2, 12);
}

export async function GET() {
  const data = (await kv.get("reviews")) as any[] | null;
  const reviews = (data || []).filter((r: any) => r.isPublished !== false);
  reviews.sort((a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  return NextResponse.json(reviews);
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const existing: any[] = ((await kv.get("reviews")) as any[]) || [];
  const editToken = generateEditToken();
  const newReview = {
    id: Date.now().toString(36) + Math.random().toString(36).substring(2, 10),
    authorName: body.authorName || "Anonymous",
    authorEmail: body.authorEmail || "",
    rating: Math.min(5, Math.max(1, Number(body.rating) || 5)),
    content: body.content || "",
    courseId: body.courseId || "",
    instructorId: body.instructorId || "",
    editToken,
    isPublished: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  existing.push(newReview);
  await kv.set("reviews", existing);
  return NextResponse.json({ review: newReview, editToken }, { status: 201 });
}

export async function PUT(request: NextRequest) {
  const editToken = request.headers.get("x-edit-token") || "";
  const body = await request.json();
  const reviews: any[] = ((await kv.get("reviews")) as any[]) || [];
  const idx = reviews.findIndex((r: any) => r.editToken === editToken);
  if (idx === -1) return NextResponse.json({ error: "Invalid or missing edit token" }, { status: 403 });
  reviews[idx] = {
    ...reviews[idx],
    rating: Math.min(5, Math.max(1, Number(body.rating) || reviews[idx].rating)),
    content: body.content || reviews[idx].content,
    updatedAt: new Date().toISOString(),
  };
  await kv.set("reviews", reviews);
  return NextResponse.json(reviews[idx]);
}

export async function DELETE(request: NextRequest) {
  const isAdmin = checkAuth(request);
  const id = request.nextUrl.searchParams.get("id");
  const editToken = request.headers.get("x-edit-token") || "";
  const reviews: any[] = ((await kv.get("reviews")) as any[]) || [];
  const idx = reviews.findIndex((r: any) => r.id === id);
  if (idx === -1) return NextResponse.json({ error: "Review not found" }, { status: 404 });
  if (!isAdmin && reviews[idx].editToken !== editToken) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }
  const filtered = reviews.filter((r: any) => r.id !== id);
  await kv.set("reviews", filtered);
  return NextResponse.json({ ok: true });
}
