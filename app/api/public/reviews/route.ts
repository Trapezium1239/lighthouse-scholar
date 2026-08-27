import { NextRequest, NextResponse } from "next/server";
import { kv } from "@/lib/kv";
import { Review } from "@/types";

export const dynamic = "force-dynamic";

function sanitize(text: string, max: number): string {
  return (text || "").toString().slice(0, max).trim();
}

export async function GET() {
  const data = await kv.get<Review[]>("reviews");
  const reviews = (data || [])
    .filter((r: Review) => r.isPublished !== false)
    .sort((a: Review, b: Review) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const publicReviews = reviews.map(({ editToken: _editToken, authorEmail: _authorEmail, ...rest }) => rest);
  return NextResponse.json(publicReviews);
}

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => ({}));
  const authorName = sanitize(body.name || body.authorName, 80);
  const authorEmail = sanitize(body.email || body.authorEmail, 120);
  const content = sanitize(body.content || body.message, 1000);
  const rating = Math.min(5, Math.max(1, Math.round(Number(body.rating) || 0)));

  if (!authorName) return NextResponse.json({ error: "Name is required" }, { status: 400 });
  if (!content) return NextResponse.json({ error: "Message is required" }, { status: 400 });

  const editToken =
    Math.random().toString(36).substring(2, 10) +
    Date.now().toString(36) +
    Math.random().toString(36).substring(2, 8);

  const review: Review = {
    id: Date.now().toString(36) + Math.random().toString(36).substring(2, 8),
    authorName,
    authorEmail,
    rating,
    content,
    courseId: sanitize(body.courseId, 80) || undefined,
    instructorId: sanitize(body.instructorId, 80) || undefined,
    editToken,
    isPublished: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  const existing = (await kv.get<Review[]>("reviews")) || [];
  existing.push(review);
  await kv.set("reviews", existing);

  return NextResponse.json(
    { review: { id: review.id, authorName: review.authorName, rating: review.rating, content: review.content, courseId: review.courseId, createdAt: review.createdAt }, editToken },
    { status: 201 }
  );
}
