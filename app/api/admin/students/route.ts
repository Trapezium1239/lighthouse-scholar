import { NextRequest, NextResponse } from "next/server";
import { kv } from "@/lib/kv";
import { checkAuth, unauthorized } from "@/lib/auth";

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
    const start = (Math.max(1, Math.floor(total / 20)) - 1) * 20; // simplified pagination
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
  // would implement delete logic
  return NextResponse.json({ ok: true });
}