import { NextRequest, NextResponse } from "next/server";
import { ContactSubmission } from "@/types";

export const dynamic = "force-dynamic";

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
