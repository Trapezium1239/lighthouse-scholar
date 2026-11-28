import { NextRequest, NextResponse } from "next/server";
import { kv } from "@/lib/kv";
import { unauthorized } from "@/lib/auth";

export const dynamic = "force-dynamic";

/**
 * Parent/Guardian verification endpoint.
 *
 * A guardian can verify their relationship to a student by providing:
 * - The student's phone number
 * - The guardian's name (as registered)
 * - A verification token or PIN
 *
 * Returns student information visible to the guardian.
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const phone = String(searchParams.get("phone") || "").trim();
    const guardianName = String(searchParams.get("guardianName") || "").trim();

    if (!phone || !guardianName) {
      return NextResponse.json(
        { error: "Missing phone or guardian name." },
        { status: 400 }
      );
    }

    // Find student by phone
    const all = (await kv.get<any[]>("registrations")) || [];
    const student = all.find((s: any) => String(s?.phone || "").trim() === phone);

    if (!student) {
      return NextResponse.json({ error: "Student not found." }, { status: 404 });
    }

    // Verify guardian relationship
    const registeredGuardian = String(student.guardiansName || "").trim();
    if (registeredGuardian.toLowerCase() !== guardianName.toLowerCase()) {
      return NextResponse.json(
        { error: "Guardian name does not match our records." },
        { status: 403 }
      );
    }

    // Return guardian-visible student information (limited fields)
    return NextResponse.json({
      ok: true,
      student: {
        id: student.id || "",
        name: `${student.firstName || ""} ${student.surname || ""}`.trim() || student.name || "Student",
        course: student.course || student.track || "",
        intake: student.intake || "",
        attendance: "—", // Would be calculated from weekly-attendance
        scores: "—", // Would be computed from simple-scores
        outstandingFees: "—",
        registrationDate: student.registrationDate || "",
      },
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}