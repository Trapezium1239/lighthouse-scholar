import { NextRequest, NextResponse } from "next/server";
import { kv } from "@/lib/kv";
import { checkAuth, unauthorized } from "@/lib/auth";
import { logEvent } from "@/lib/log";
import { ContactSubmission } from "@/types";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  if (!checkAuth(request)) return unauthorized();
  try {
    const submissions = (await kv.get<ContactSubmission[]>("contact_submissions")) || [];
    return NextResponse.json({ submissions });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  if (!checkAuth(request)) return unauthorized();
  try {
    const id = request.nextUrl.searchParams.get("id");
    let submissions = (await kv.get<ContactSubmission[]>("contact_submissions")) || [];
    submissions = submissions.filter((s: any) => s.id !== id);
    await kv.set("contact_submissions", submissions);
    await logEvent("contacts", `Deleted contact submission ${id}`, "admin");
    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
