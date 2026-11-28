import { NextRequest, NextResponse } from "next/server";
import { kv } from "@/lib/kv";
import { exportAllStudents } from "@/lib/import-export";
import { checkStaffAuth, unauthorized } from "@/lib/auth";

export const dynamic = "force-dynamic";

/** GET — export all student records as JSON. */
export async function GET(request: NextRequest) {
  if (!(await checkStaffAuth(request))) return unauthorized();
  try {
    const all = (await kv.get<any[]>("registrations")) || [];
    const blob = exportAllStudents(all);
    return new NextResponse(blob, {
      status: 200,
      headers: {
        "Content-Disposition": 'attachment; filename="lighthouse-students-export.json"',
        "Content-Type": "application/json",
      },
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

/** GET — export a single student record. */
export async function GET_STUDENT(request: NextRequest) {
  if (!(await checkStaffAuth(request))) return unauthorized();
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id") || "";

    const all = (await kv.get<any[]>("registrations")) || [];
    const student = all.find((s: any) => s.id === id);
    if (!student) {
      return NextResponse.json({ error: "Student not found" }, { status: 404 });
    }

    const blob = exportStudentRecord(student);
    return new NextResponse(blob, {
      status: 200,
      headers: {
        "Content-Disposition": `attachment; filename="student-${id}.json"`,
        "Content-Type": "application/json",
      },
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}