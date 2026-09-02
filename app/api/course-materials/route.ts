import { NextResponse } from "next/server";
import { kv } from "@/lib/kv";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const materials = (await kv.get<any[]>("course_materials")) || [];
    return NextResponse.json({ materials });
  } catch {
    return NextResponse.json({ materials: [] });
  }
}
