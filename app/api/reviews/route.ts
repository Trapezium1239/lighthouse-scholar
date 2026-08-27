import { NextRequest, NextResponse } from "next/server";
import { kv } from "@/lib/kv";
import { Review } from "@/types";

export const dynamic = "force-dynamic";

function checkAuth(request: NextRequest): boolean {
  const auth = request.headers.get("Authorization") || "";
  return auth === `Bearer ${process.env.ADMIN_SECRET}`;
}

function generateEditToken(): string {
  return "edit_" + Date.now().toString(36) + Math.random().toString(36).substring(2, 12);
}

export async function GET() {
  const data = await kv.get<Review[]>("reviews");
  const reviews = (data || []).filter((r: Review) => r.isPublished !== false);
  reviews.sort((a: Review, b: Review) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  return NextResponse.json(reviews);
}

export async function POST(request: NextRequest) {
  const body = (await request.json()) as Partial<Review>;
  const existing = (await kv.get<Review[]>("reviews")) || [];
  const editToken = generateEditToken();
  const newReview: Review = {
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
  const body = (await request.json()) as Partial<Review>;
  const reviews = (await kv.get<Review[]>("reviews")) || [];
  const idx = reviews.findIndex((r: Review) => r.editToken === editToken);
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
  const reviews = (await kv.get<Review[]>("reviews")) || [];
  const idx = reviews.findIndex((r: Review) => r.id === id);
  if (idx === -1) return NextResponse.json({ error: "Review not found" }, { status: 404 });
  if (!isAdmin && reviews[idx].editToken !== editToken) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }
  const filtered = reviews.filter((r: Review) => r.id !== id);
  await kv.set("reviews", filtered);
  return NextResponse.json({ ok: true });
}

export const runtime = "nodejs";
export const maxDuration = 10;
