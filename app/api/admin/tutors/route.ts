import { NextRequest, NextResponse } from "next/server";
import { kv } from "@/lib/kv";
import { checkAuth, unauthorized } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  if (!checkAuth(request)) return unauthorized();
  try {
    const tutors = await kv.get<any[]>("tutors_whitelist") || [];
    return NextResponse.json({ tutors });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  if (!checkAuth(request)) return unauthorized();
  try {
    const { email } = await request.json();
    if (!email || !email.includes("@")) {
      return NextResponse.json({ error: "Valid email required" }, { status: 400 });
    }
    const tutors = await kv.get<any[]>("tutors_whitelist") || [];
    if (tutors.some(t => t.email === email)) {
      return NextResponse.json({ error: "Tutor already exists" }, { status: 409 });
    }
    tutors.push({ email, role: "tutor", addedAt: new Date().toISOString() });
    await kv.set("tutors_whitelist", tutors);
    return NextResponse.json({ ok: true, tutors });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  if (!checkAuth(request)) return unauthorized();
  try {
    const { email } = await request.json();
    let tutors = await kv.get<any[]>("tutors_whitelist") || [];
    tutors = tutors.filter(t => t.email !== email);
    await kv.set("tutors_whitelist", tutors);
    return NextResponse.json({ ok: true, tutors });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
