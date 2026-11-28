import { NextResponse } from "next/server";
import { kv } from "@/lib/kv";
import { computeTranscript, scoresFromSimpleStore, derivePositions } from "@/lib/transcript";
import { resolvePortalStudent } from "@/lib/portalStudent";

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

    const found = await resolvePortalStudent(request, phone);
    if (!found.ok) {
      return NextResponse.json({ error: found.error }, { status: found.status });
    }
    const student = found.student;
    const idx = found.index as number;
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

    // Rank the student's own class + year so the POSITION line fills itself in.
    const course = student.course || student.track || "";
    const intake = student.intake || "";
    const peers = (found.all || [])
      .filter((r: any) => (r.course || r.track || "") === course && (r.intake || "") === intake)
      .slice(0, 80);
    const peerTranscripts = await Promise.all(
      peers.map((r: any, i: number) =>
        computeTranscript(r, i, true, null, scoresFromSimpleStore(r, simple))
      )
    );
    derivePositions(
      peerTranscripts.map((t, i) => ({ transcript: t, manual: peers[i]?.position ?? null }))
    );
    const mine = peerTranscripts.find(
      (t, i) => String(peers[i]?.id || "") === String(student.id || "")
    );
    if (mine) transcript.position = mine.position;

    return NextResponse.json({
      released: true,
      transcript,
      courseTitle: transcript.courseTitle,
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
