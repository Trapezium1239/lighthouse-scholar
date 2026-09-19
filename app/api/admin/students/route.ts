import { NextRequest, NextResponse } from "next/server";
import { kv } from "@/lib/kv";
import { checkAuth, checkStaffAuth, unauthorized } from "@/lib/auth";
import { logEvent } from "@/lib/log";
import { stampSerial } from "@/lib/serial";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  if (!(await checkStaffAuth(request))) return unauthorized();
  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search") || "";
    const status = searchParams.get("status") || "";
    const course = searchParams.get("course") || "";
    const intake = searchParams.get("intake") || "";
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "20");

    const all = (await kv.get<any[]>("registrations")) || [];
    
    let filtered = all;
    if (course) {
      filtered = filtered.filter((r: any) => r.course === course);
    }
    if (intake) {
      filtered = filtered.filter((r: any) => String(r.intake || "") === String(intake));
    }
    if (search) {
      const s = search.toLowerCase();
      filtered = filtered.filter((r: any) => 
        (r.surname?.toLowerCase().includes(s)) ||
        (r.firstName?.toLowerCase().includes(s)) ||
        (r.regId?.toLowerCase().includes(s)) ||
        (r.phone?.includes(s)) ||
        (r.email?.toLowerCase().includes(s))
      );
    }
    if (status) {
      filtered = filtered.filter((r: any) => (r.locked ? "locked" : "pending") === status);
    }

    const total = filtered.length;
    const start = (page - 1) * limit;
    const students = filtered.slice(start, start + limit);

    return NextResponse.json({ students, total });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  if (!(await checkStaffAuth(request))) return unauthorized();
  try {
    const body = await request.json();
    const now = new Date().toISOString();
    const all = (await kv.get<any[]>("registrations")) || [];
    const phone = String(body.phone || "").trim();
    const record: any = {
      id: body.id || Date.now().toString(36) + Math.random().toString(36).slice(2, 9),
      regId: body.regId || "",
      surname: body.surname || "",
      firstName: body.firstName || "",
      name: [body.firstName, body.surname].filter(Boolean).join(" ").trim(),
      track: body.track || "",
      course: body.course || "Basic Class",
      intake: String(body.intake || ""),
      phone,
      email: body.email || "",
      locked: false,
      submittedAt: now,
      totalFee: Number(body.totalFee) || 0,
      paidAmount: Number(body.paidAmount) || 0,
      payments: [],
      scores: {},
      updatedAt: now,
    };
    if (body.serial) record.serial = String(body.serial).trim();

    // The phone number is the student's portal login. If it is already on file
    // the new record shares that person's serial (same person, another course)
    // and the portal will ask for a first name at login.
    const sharedPhone = phone ? all.some((r) => String(r.phone || "").trim() === phone) : false;
    if (phone || record.serial) await stampSerial(record);

    all.push(record);
    await kv.set("registrations", all);
    await logEvent("students", `Added student ${record.firstName} ${record.surname}`.trim(), "staff");
    return NextResponse.json({ ok: true, student: record, sharedPhone });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  if (!(await checkStaffAuth(request))) return unauthorized();
  const id = request.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });
  try {
    const all = (await kv.get<any[]>("registrations")) || [];
    const filtered = all.filter((r: any) => r.id !== id);
    if (filtered.length === all.length) {
      return NextResponse.json({ error: "Student not found" }, { status: 404 });
    }
    await kv.set("registrations", filtered);
    await logEvent("students", `Deleted student record ${id}`, "staff");
    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  if (!(await checkStaffAuth(request))) return unauthorized();
  const isAdmin = checkAuth(request);
  try {
    const body = await request.json();
    const { id, ...updates } = body;
    if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });
    
    const all = (await kv.get<any[]>("registrations")) || [];
    const idx = all.findIndex((r: any) => r.id === id);
    if (idx === -1) {
      return NextResponse.json({ error: "Student not found" }, { status: 404 });
    }
    
    // Update allowed fields. The phone number doubles as the student's portal
    // login, so it is admin / super-admin only — tutors never get it.
    const allowedFields = ["surname", "firstName", "track", "course", "intake", "email", "address", "gender", "dob", "guardiansName", "guardiansPhone", "locked", "totalFee", "paidAmount", "fee", "serial"];
    if (isAdmin) allowedFields.push("phone");

    for (const field of allowedFields) {
      if (updates[field] !== undefined) {
        all[idx][field] = updates[field];
      }
    }

    // Keep the combined "name" field in step with the split name fields.
    if (updates.firstName !== undefined || updates.surname !== undefined) {
      all[idx].name = [all[idx].firstName, all[idx].surname].filter(Boolean).join(" ").trim();
    }

    // A phone number set or changed here is live immediately: the student can
    // sign in with it, and a phone already on file keeps its serial number.
    if (String(all[idx].phone || "").trim() || all[idx].serial) {
      await stampSerial(all[idx]);
    }

    all[idx].updatedAt = new Date().toISOString();
    
    await kv.set("registrations", all);
    await logEvent("students", `Edited student ${all[idx].firstName} ${all[idx].surname || ""}`.trim(), "staff");
    return NextResponse.json({ ok: true, student: all[idx], canEditPhone: isAdmin });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}