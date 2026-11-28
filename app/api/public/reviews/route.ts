import { NextResponse } from "next/server";
import crypto from "crypto";
import { kv } from "@/lib/kv";
import { Review } from "@/types";

export const dynamic = "force-dynamic";
export const revalidate = 60; // revalidate every 60 seconds

function sanitize(text: string, max: number): string {
  return (text || "").toString().slice(0, max).trim();
}

/** Public endpoint: list published reviews with Cache-Control / revalidateTag caching. */
export async function GET() {
  try {
    const data = await kv.get<Review[]>("reviews");
    const reviews = (data || [])
      .filter((r: Review) => r.isPublished !== false)
      .sort((a: Review, b: Review) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    const publicReviews = reviews.map(({ editToken: _editToken, authorEmail: _authorEmail, ...rest }) => rest);
    return NextResponse.json(publicReviews);
  } catch {
    return NextResponse.json([], { status: 500 });
  }
}

/** Honeypot fields: real users never see/fill these. Bots filling them are silently trapped. */
function isBot(body: Record<string, unknown>): boolean {
  return Boolean(body.website) || Boolean(body.confirm_email);
}

const RATE_WINDOW_SEC = 60;
const RATE_MAX = 3;

async function rateLimited(request: NextRequest): Promise<boolean> {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip")?.trim() ||
    "unknown";
  const key = `rl:reviews:${ip}`;
  const count = await kv.incr(key);
  if (count === 1) await kv.expire(key, RATE_WINDOW_SEC);
  return count > RATE_MAX;
}

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => ({}));

  if (isBot(body)) {
    return NextResponse.json({ ok: true, review: null }, { status: 201 });
  }

  if (await rateLimited(request)) {
    return NextResponse.json(
      { error: "Too many reviews. Please wait a moment and try again." },
      { status: 429 }
    );
  }

  const authorName = sanitize(body.name || body.authorName, 80);
  const authorEmail = sanitize(body.email || body.authorEmail, 120);
  const content = sanitize(body.content || body.message, 1000);
  const rating = Math.min(5, Math.max(1, Math.round(Number(body.rating) || 0)));

  if (!authorName) return NextResponse.json({ error: "Name is required" }, { status: 400 });
  if (!content) return NextResponse.json({ error: "Message is required" }, { status: 400 });

  const editToken = crypto.randomUUID();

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