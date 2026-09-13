import { NextResponse } from "next/server";
import { kv } from "@/lib/kv";
import { computeTranscript, scoresFromSimpleStore } from "@/lib/transcript";
import { authedPhone } from "@/lib/session";

export const dynamic = "force-dynamic";

/**
 * Student-facing transcript endpoint.
 * Returns the student's transcript ONLY if an admin has released it.
 * Always scoped to the single phone number supplied (each student sees only
 * their own) and protected by the signed portal session token.
 */
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const phone = String(searchParams.get("phone") || "").trim();

    if (!authedPhone(request, phone)) {
      return NextResponse.json({ error: "Not authorized. Please sign in again." }, { status: 401 });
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

    const simple = (await kv.get<Record<string, any>>("simple-scores")) || {};
    const transcript = await computeTranscript(
      student,
      idx,
      true,
      student.transcriptReleasedAt || null,
      scoresFromSimpleStore(student, simple)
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
