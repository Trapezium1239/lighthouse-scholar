import { NextResponse } from "next/server";
import { kv } from "@/lib/kv";

export const dynamic = "force-dynamic";

export async function GET() {
  const data = (await kv.get("courses")) as any[] | null;
  const courses = (data || []).filter((c: any) => c.isPublished !== false);
  courses.sort((a: any, b: any) => (a.order || 0) - (b.order || 0));
  return NextResponse.json(courses);
}
