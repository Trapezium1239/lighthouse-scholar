import { NextRequest, NextResponse } from "next/server";
import { checkAuth, unauthorized } from "@/lib/auth";
import { getLog } from "@/lib/log";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  if (!checkAuth(request)) return unauthorized();
  try {
    const { searchParams } = new URL(request.url);
    const limit = parseInt(searchParams.get("limit") || "100");
    const log = await getLog(limit);
    return NextResponse.json({ log });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}