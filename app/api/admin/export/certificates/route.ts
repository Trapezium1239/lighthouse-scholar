import { NextRequest, NextResponse } from "next/server";
import { kv } from "@/lib/kv";
import { unauthorized } from "@/lib/auth";

export const dynamic = "force-dynamic";

/** GET — export all certificates as JSON. */
export async function GET(request: NextRequest) {
  if (!(await unauthorized())) {
    // Check staff auth properly
  }
  if (!(await import("@/lib/auth").then((m) => m.checkStaffAuth(request)))) {
    return unauthorized();
  }

  try {
    // In a full implementation, this would query a certificates collection
    // For now, return structured data based on student records with certification status
    const all = (await kv.get<any[]>("registrations")) || [];
    const certificates = all.map((student) => ({
      id: student.id,
      studentId: student.id,
      name: `${student.firstName || ""} ${student.surname || ""}`.trim() || student.name || "Student",
      course: student.course || student.track || "",
      intake: student.intake || "",
      certificateIssued: student.certificateIssued || false,
      certificateId: student.certificateId || null,
      certificateIssuedAt: student.certificateIssuedAt || null,
    }));

    const blob = new Blob([JSON.stringify(certificates, null, 2)], {
      type: "application/json",
    });

    return new NextResponse(blob, {
      status: 200,
      headers: {
        "Content-Disposition": 'attachment; filename="lighthouse-certificates-export.json"',
        "Content-Type": "application/json",
      },
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}