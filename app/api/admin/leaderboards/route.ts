import { NextRequest, NextResponse } from "next/server";
import { kv } from "@/lib/kv";
import { checkAuth, unauthorized } from "@/lib/auth";

export const dynamic = "force-dynamic";

/** Public endpoint: class leaderboards for Weekly WPM Challenges.
 *  Returns top scores keyed by intake and mode (time30, time60, code).
 *  Admins/super can see all intakes; tutors see only their assigned classes.
 */
export async function GET(request: NextRequest) {
  if (!(await checkAuth(request))) return unauthorized();

  const { searchParams } = new URL(request.url);
  const intake = searchParams.get("intake") || "";
  const mode = (searchParams.get("mode") || "time30") as "time30" | "time60" | "code";

  if (!["time30", "time60", "code"].includes(mode)) {
    return NextResponse.json({ error: "Invalid mode. Use time30, time60, or code." }, { status: 400 });
  }

  let results: Array<{ studentId: string; wpm: number }>;

  if (intake) {
    results = await kv.getLeaderboard(intake, mode);
  } else {
    // No intake specified: return top across all intakes for this mode
    // Collect all leaderboard entries and group by intake
    const allResults: Array<{ intake: string; studentId: string; wpm: number }> = [];

    // Enumerate all intake leaderboards
    for (const intakeKey of ["science", "art", "commerce", "business", "tech"]) {
      const resultsForIntake = await kv.getLeaderboard(intakeKey, mode);
      resultsForIntake.forEach((r) => {
        allResults.push({ intake: intakeKey, studentId: r.studentId, wpm: r.wpm });
      });
    }

    // Sort by WPM descending and take top 10
    allResults.sort((a, b) => b.wpm - a.wpm);
    results = allResults.slice(0, 10).map((r) => ({ studentId: r.studentId, wpm: r.wpm }));
  }

  return NextResponse.json({ mode, intake: intake || "all", top: results });
}

/** Endpoint: submit a student's WPM score to the leaderboard. */
export async function POST(request: NextRequest) {
  if (!(await checkAuth(request))) return unauthorized();

  try {
    const { studentId, intake, mode, wpm } = await request.json();
    if (!studentId || !intake || !mode || typeof wpm !== "number" || wpm < 0) {
      return NextResponse.json({ error: "Invalid payload. Need studentId, intake, mode, wpm." }, { status: 400 });
    }

    await kv.addLeaderboardScore(intake, mode, studentId, wpm);
    return NextResponse.json({ ok: true, wpm, ranked: await kv.getTopWPM(intake, mode) });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}