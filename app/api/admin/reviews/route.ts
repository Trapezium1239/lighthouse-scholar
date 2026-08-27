import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { kv } from "@/lib/kv";
import { Review } from "@/types";

export const dynamic = "force-dynamic";

function checkAuth(request: NextRequest): boolean {
  const auth = request.headers.get("Authorization") || "";
  return auth === `Bearer ${process.env.ADMIN_SECRET}`;
}

const EDIT_WINDOW_MS = 15 * 60 * 1000;

function isWithinEditWindow(review: Review): boolean {
  const created = new Date(review.createdAt).getTime();
  if (Number.isNaN(created)) return false;
  return Date.now() - created <= EDIT_WINDOW_MS;
}

function revalidate() {
  revalidatePath("/");
  revalidatePath("/reviews");
}

export async function GET(request: NextRequest) {
  if (!checkAuth(request)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const data = await kv.get<Review[]>("reviews");
  const reviews = (data || []).sort(
    (a: Review, b: Review) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
  return NextResponse.json(reviews);
}

export async function PUT(request: NextRequest) {
  const body = await request.json().catch(() => ({}));
  const id = request.nextUrl.searchParams.get("id") || body.id;

  const reviews = (await kv.get<Review[]>("reviews")) || [];
  const idx = reviews.findIndex((r: Review) => r.id === id);
  if (idx === -1) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const review = reviews[idx];

  const editToken = body.editToken;
  const isAdmin = checkAuth(request);

  if (body.publish !== undefined || isAdmin) {
    if (!isAdmin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (typeof body.publish === "boolean") review.isPublished = body.publish;
    if (typeof body.rating === "number") review.rating = Math.min(5, Math.max(1, Math.round(body.rating)));
    if (typeof body.content === "string") review.content = body.content;
    if (typeof body.authorName === "string") review.authorName = body.authorName;
  } else {
    if (!editToken || review.editToken !== editToken) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (!isWithinEditWindow(review)) {
      return NextResponse.json({ error: "The 15-minute edit window has expired." }, { status: 403 });
    }
    if (typeof body.rating === "number") review.rating = Math.min(5, Math.max(1, Math.round(body.rating)));
    if (typeof body.content === "string") review.content = body.content;
  }

  review.updatedAt = new Date().toISOString();
  reviews[idx] = review;
  await kv.set("reviews", reviews);
  revalidate();
  return NextResponse.json({ ok: true, review });
}

export async function DELETE(request: NextRequest) {
  const id = request.nextUrl.searchParams.get("id");
  const editToken = request.nextUrl.searchParams.get("editToken") || "";
  const isAdmin = checkAuth(request);

  const reviews = (await kv.get<Review[]>("reviews")) || [];
  const found = reviews.find((r: Review) => r.id === id);
  if (!found) return NextResponse.json({ error: "Not found" }, { status: 404 });

  if (!isAdmin) {
    if (!(editToken && found.editToken === editToken)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (!isWithinEditWindow(found)) {
      return NextResponse.json({ error: "The 15-minute delete window has expired." }, { status: 403 });
    }
  }

  const filtered = reviews.filter((r: Review) => r.id !== id);
  await kv.set("reviews", filtered);
  revalidate();
  return NextResponse.json({ ok: true });
}

export const runtime = "nodejs";
export const maxDuration = 10;
