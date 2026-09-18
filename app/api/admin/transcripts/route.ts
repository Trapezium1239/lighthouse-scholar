import { NextRequest, NextResponse } from "next/server";
import { kv } from "@/lib/kv";
import { checkAuth, unauthorized } from "@/lib/auth";
import { logEvent } from "@/lib/log";
import { computeTranscript, scoresFromSimpleStore, derivePositions } from "@/lib/transcript";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  if (!checkAuth(request)) return unauthorized();
  try {
    const all = (await kv.get<any[]>("registrations")) || [];
    // New-style marks live in `simple-scores` (keyed by phone||id); merge them
    // in so transcripts show the same marks staff enter on the Scores tab.
    const simple = (await kv.get<Record<string, any>>("simple-scores")) || {};
    const transcripts = await Promise.all(
      all.map((r, i) =>
        computeTranscript(r, i, !!r.transcriptReleased, r.transcriptReleasedAt || null, scoresFromSimpleStore(r, simple))
      )
    );
    // Rank every class + year so the POSITION line fills itself in.
    derivePositions(transcripts.map((t, i) => ({ transcript: t, manual: all[i]?.position ?? null })));
    return NextResponse.json({ count: transcripts.length, transcripts });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

/**
 * Release / revoke transcripts. Super admin & admin only (checkAuth).
 * Body:
 *   { action: "release" | "revoke", phones?: string[], all?: boolean }
 *   - all: true  → apply to every student
 *   - phones: [..] → apply only to the given phone numbers (partial / single)
 */
export async function POST(request: NextRequest) {
  if (!checkAuth(request)) return unauthorized();
  try {
    const { action, phones, all } = await request.json();
    if (action !== "release" && action !== "revoke") {
      return NextResponse.json({ error: "Invalid action" }, { status: 400 });
    }
    const isRelease = action === "release";
    const phoneList: string[] = Array.isArray(phones) ? phones : [];

    const allStudents = (await kv.get<any[]>("registrations")) || [];
    let changed = 0;

    if (all) {
      for (const r of allStudents) {
        const was = !!r.transcriptReleased;
        r.transcriptReleased = isRelease ? true : false;
        if (isRelease) r.transcriptReleasedAt = new Date().toISOString();
        changed += was !== !!r.transcriptReleased ? 1 : 0;
      }
      await kv.set("registrations", allStudents);
    } else if (phoneList.length > 0) {
      const set = new Set(phoneList.map((p) => String(p).trim()));
      const cells = allStudents.filter((r) => set.has(String(r.phone || "").trim()));
      for (const r of cells) {
        const was = !!r.transcriptReleased;
        r.transcriptReleased = isRelease ? true : false;
        if (isRelease) r.transcriptReleasedAt = new Date().toISOString();
        changed += was !== !!r.transcriptReleased ? 1 : 0;
      }
      await kv.set("registrations", allStudents);
    } else {
      return NextResponse.json({ error: "Provide phones[] or all:true" }, { status: 400 });
    }

    await logEvent(
      "transcripts",
      `${isRelease ? "Released" : "Revoked"} transcripts for ${changed} student(s)${all ? " (all)" : ""}`
      ,
      "admin"
    );

    return NextResponse.json({ ok: true, changed, action: isRelease ? "release" : "revoke" });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
