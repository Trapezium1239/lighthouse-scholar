import { NextRequest, NextResponse } from "next/server";
import { kv } from "@/lib/kv";
import { checkStaffAuth, unauthorized } from "@/lib/auth";
import { logEvent } from "@/lib/log";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  if (!(await checkStaffAuth(request))) return unauthorized();
  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search") || "";
    const status = searchParams.get("status") || "";
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "20");

    const all = (await kv.get<any[]>("registrations")) || [];
    
    let filtered = all;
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
    const record = {
      id: body.id || Date.now().toString(36) + Math.random().toString(36).slice(2, 9),
      regId: body.regId || "",
      surname: body.surname || "",
      firstName: body.firstName || "",
      track: body.track || "",
      course: body.course || "Basic Class",
      phone: body.phone || "",
      email: body.email || "",
      locked: false,
      submittedAt: now,
      totalFee: Number(body.totalFee) || 0,
      paidAmount: Number(body.paidAmount) || 0,
      payments: [],
      scores: {},
      updatedAt: now,
    };
    all.push(record);
    await kv.set("registrations", all);
    await logEvent("students", `Added student ${record.firstName} ${record.surname}`.trim(), "staff");
    return NextResponse.json({ ok: true, student: record });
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
  try {
    const body = await request.json();
    const { id, ...updates } = body;
    if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });
    
    const all = (await kv.get<any[]>("registrations")) || [];
    const idx = all.findIndex((r: any) => r.id === id);
    if (idx === -1) {
      return NextResponse.json({ error: "Student not found" }, { status: 404 });
    }
    
    // Update allowed fields
    const allowedFields = ["surname", "firstName", "track", "course", "phone", "email", "address", "gender", "dob", "guardiansName", "guardiansPhone", "locked", "totalFee", "paidAmount", "fee"];
    for (const field of allowedFields) {
      if (updates[field] !== undefined) {
        all[idx][field] = updates[field];
      }
    }
    all[idx].updatedAt = new Date().toISOString();
    
    await kv.set("registrations", all);
    await logEvent("students", `Edited student ${all[idx].firstName} ${all[idx].surname || ""}`.trim(), "staff");
    return NextResponse.json({ ok: true, student: all[idx] });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}