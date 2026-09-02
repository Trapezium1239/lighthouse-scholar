import { NextResponse } from "next/server";
import { kv } from "@/lib/kv";
import { computeTranscript } from "@/lib/transcript";

export const dynamic = "force-dynamic";

/**
 * Student-facing transcript endpoint.
 * Returns the student's transcript ONLY if an admin has released it.
 * Always scoped to the single phone number supplied (each student sees only their own).
 */
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const phone = String(searchParams.get("phone") || "").trim();

    if (!/^\d{11}$/.test(phone)) {
      return NextResponse.json({ error: "Invalid phone number." }, { status: 400 });
    }

    const all = (await kv.get<any[]>("registrations")) || [];
    const idx = all.findIndex((s: any) => String(s?.phone || "").trim() === phone);
    if (idx === -1) {
      return NextResponse.json({ error: "Student not found." }, { status: 404 });
    }

    const student = all[idx];
    const released = !!student.transcriptReleased;

    // Never leak data before release.
    if (!released) {
      return NextResponse.json({
        released: false,
        transcript: null,
        courseTitle: student.course || student.track || "Basic Class",
      });
    }

    const transcript = computeTranscript(
      student,
      idx,
      true,
      student.transcriptReleasedAt || null
    );

    return NextResponse.json({
      released: true,
      transcript,
      courseTitle: transcript.courseTitle,
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
