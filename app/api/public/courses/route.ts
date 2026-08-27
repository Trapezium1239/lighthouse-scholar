import { NextResponse } from "next/server";
import { kv } from "@/lib/kv";
import { Course } from "@/types";

export const dynamic = "force-dynamic";

export async function GET() {
  const data = await kv.get<Course[]>("courses");
  const courses = (data || []).filter((c: Course) => c.isPublished !== false);
  courses.sort((a: Course, b: Course) => (a.order || 0) - (b.order || 0));
  return NextResponse.json(courses);
}
