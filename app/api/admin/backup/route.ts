import { NextRequest, NextResponse } from "next/server";
import { kv } from "@/lib/kv";

export const dynamic = "force-dynamic";

function checkAuth(request: NextRequest): boolean {
  const auth = request.headers.get("Authorization") || "";
  return auth === `Bearer ${process.env.ADMIN_SECRET}`;
}

export async function GET(request: NextRequest) {
  if (!checkAuth(request)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const [courses, instructors, pages, reviews] = await Promise.all([
    kv.get("courses"),
    kv.get("instructors"),
    kv.get("pages"),
    kv.get("reviews"),
  ]);

  const backup = {
    courses: courses || [],
    instructors: instructors || [],
    pages: pages || [],
    reviews: reviews || [],
    exportedAt: new Date().toISOString(),
    version: "1.0",
  };

  return new NextResponse(JSON.stringify(backup, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="lighthouse-backup-${new Date().toISOString().slice(0, 10)}.json"`,
    },
  });
}
