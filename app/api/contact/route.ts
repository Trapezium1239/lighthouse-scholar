import { NextRequest, NextResponse } from "next/server";
import { ContactSubmission } from "@/types";

export const dynamic = "force-dynamic";

const RATE_WINDOW_SEC = 60;

async function isRateLimited(request: NextRequest): Promise<boolean> {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip")?.trim() ||
    "unknown";
  try {
    const { kv } = await import("@/lib/kv");
    const key = `rl:contact:${ip}`;
    const count = await kv.incr(key);
    if (count === 1) await kv.expire(key, RATE_WINDOW_SEC);
    return count > 1;
  } catch {
    return false;
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      name?: string;
      email?: string;
      subject?: string;
      message?: string;
    };
    const { name, email, subject, message } = body;

    if (!name || !email || !message) {
      return NextResponse.json({ error: "Name, email, and message are required" }, { status: 400 });
    }

    if (await isRateLimited(request)) {
      return NextResponse.json({ error: "Too many submissions. Please wait a moment and try again." }, { status: 429 });
    }

    try {
      const { kv } = await import("@/lib/kv");
      const submissions = (await kv.get<ContactSubmission[]>("contact_submissions")) || [];
      submissions.push({
        id: Date.now().toString(36) + Math.random().toString(36).substring(2, 8),
        name,
        email,
        subject: subject || "",
        message,
        createdAt: new Date().toISOString(),
      });
      await kv.set("contact_submissions", submissions);
    } catch {
      // Redis not available — log to console as fallback
      console.log("Contact form submission:", { name, email, subject, message });
    }

    return NextResponse.json({ ok: true, message: "Message received. We'll get back to you soon." });
  } catch {
    return NextResponse.json({ error: "Failed to process request" }, { status: 500 });
  }
}

export const runtime = "nodejs";
export const maxDuration = 10;
