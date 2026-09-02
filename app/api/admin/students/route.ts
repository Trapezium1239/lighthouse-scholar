import { NextRequest, NextResponse } from "next/server";
import { kv } from "@/lib/kv";
import { checkAuth, unauthorized } from "@/lib/auth";
import { logEvent } from "@/lib/log";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  if (!checkAuth(request)) return unauthorized();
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

export async function DELETE(request: NextRequest) {
  if (!checkAuth(request)) return unauthorized();
  const id = request.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });
  try {
    const all = (await kv.get<any[]>("registrations")) || [];
    const filtered = all.filter((r: any) => r.id !== id);
    if (filtered.length === all.length) {
      return NextResponse.json({ error: "Student not found" }, { status: 404 });
    }
    await kv.set("registrations", filtered);
    await logEvent("students", `Deleted student record ${id}`, "admin");
    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  if (!checkAuth(request)) return unauthorized();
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
    const allowedFields = ["surname", "firstName", "track", "course", "phone", "email", "address", "gender", "dob", "guardiansName", "guardiansPhone", "locked"];
    for (const field of allowedFields) {
      if (updates[field] !== undefined) {
        all[idx][field] = updates[field];
      }
    }
    all[idx].updatedAt = new Date().toISOString();
    
    await kv.set("registrations", all);
    await logEvent("students", `Edited student ${all[idx].firstName} ${all[idx].surname || ""}`.trim(), "admin");
    return NextResponse.json({ ok: true, student: all[idx] });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}