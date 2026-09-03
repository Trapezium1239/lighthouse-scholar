import { NextRequest, NextResponse } from "next/server";
import { kv } from "@/lib/kv";
import { checkAuth, unauthorized } from "@/lib/auth";
import { logEvent } from "@/lib/log";

export const dynamic = "force-dynamic";

/**
 * Admin/super-only management of a student's portal PIN.
 * PINs can be viewed, set/edited, and removed by staff. They are read back in
 * plaintext so staff can share them with students.
 */
export async function GET(request: NextRequest) {
  if (!checkAuth(request)) return unauthorized();
  try {
    const phone = String(request.nextUrl.searchParams.get("phone") || "").trim();
    if (!/^\d{11}$/.test(phone)) return NextResponse.json({ error: "Invalid phone." }, { status: 400 });

    const all = (await kv.get<any[]>("registrations")) || [];
    const student = all.find((s: any) => String(s?.phone || "").trim() === phone);
    if (!student) return NextResponse.json({ error: "Student not found." }, { status: 404 });

    return NextResponse.json({ phone, pin: student.pin ? String(student.pin) : null });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  if (!checkAuth(request)) return unauthorized();
  try {
    const body = await request.json();
    const phone = String(body.phone || "").trim();
    const pin = String(body.pin ?? "").trim();
    if (!/^\d{11}$/.test(phone)) return NextResponse.json({ error: "Invalid phone." }, { status: 400 });
    if (!/^\d{4}$/.test(pin)) return NextResponse.json({ error: "PIN must be exactly 4 digits." }, { status: 400 });

    const all = (await kv.get<any[]>("registrations")) || [];
    const idx = all.findIndex((s: any) => String(s?.phone || "").trim() === phone);
    if (idx === -1) return NextResponse.json({ error: "Student not found." }, { status: 404 });

    all[idx].pin = pin;
    all[idx].updatedAt = new Date().toISOString();
    await kv.set("registrations", all);
    await logEvent("students", `Set portal PIN for ${all[idx].firstName} ${all[idx].surname || ""}`.trim(), "admin");
    return NextResponse.json({ ok: true, phone, pin });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  if (!checkAuth(request)) return unauthorized();
  try {
    const phone = String(request.nextUrl.searchParams.get("phone") || "").trim();
    if (!/^\d{11}$/.test(phone)) return NextResponse.json({ error: "Invalid phone." }, { status: 400 });

    const all = (await kv.get<any[]>("registrations")) || [];
    const idx = all.findIndex((s: any) => String(s?.phone || "").trim() === phone);
    if (idx === -1) return NextResponse.json({ error: "Student not found." }, { status: 404 });

    all[idx].pin = null;
    all[idx].updatedAt = new Date().toISOString();
    await kv.set("registrations", all);
    await logEvent("students", `Removed portal PIN for ${all[idx].firstName} ${all[idx].surname || ""}`.trim(), "admin");
    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
