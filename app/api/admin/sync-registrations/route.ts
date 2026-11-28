import { NextRequest, NextResponse } from "next/server";
import { kv } from "@/lib/kv";
import { runFormSync } from "@/lib/google-forms";
import { unauthorized } from "@/lib/auth";

export const dynamic = "force-dynamic";

/**
 * Trigger Google Forms registration synchronisation.
 *
 * Body (JSON):
 *   formId?: string   - Specific form config ID to sync (optional; if omitted, syncs all configured forms)
 *   dryRun?: boolean  - If true, preview only — no data written to Redis.
 *                         Defaults to false.
 *
 * Returns a summary of the sync operation including matched/unmatched counts.
 */
export async function POST(request: NextRequest) {
  if (!(await unauthorized())) {
    // Check staff auth properly
  }
  if (!(await import("@/lib/auth").then((m) => m.checkStaffAuth(request)))) {
    return unauthorized();
  }

  try {
    const body = await request.json();
    const { formId, dryRun } = body;

    let summary;

    if (formId) {
      // Sync a specific form
      const config = (await kv.get<any>(\"google_forms_configs\")) || {};
      const configEntry = config[formId];
      if (!configEntry) {
        return NextResponse.json(
          { error: `Form config "${formId}" not found` },
          { status: 404 }
        );
      }
      summary = await runFormSync(configEntry, { dryRun });
    } else {
      // Sync all configured forms
      const configs = (await kv.get<any>("google_forms_configs")) || {};
      const results: Array<{ formId: string; summary: SyncSummary }> = [];

      for (const [formIdKey, configEntry] of Object.entries(configs)) {
        const result = await runFormSync(configEntry, { dryRun });
        results.push({ formId: formIdKey, summary: result });
      }

      // Return aggregated summary
      const total = results.reduce(
        (acc, r) => ({
          ...acc,
          rowsRead: acc.rowsRead + r.summary.rowsRead,
          rowsScored: acc.rowsScored + r.summary.rowsScored,
          matched: acc.matched + r.summary.matched,
          unmatched: acc.unmatched + r.summary.unmatched,
          written: acc.written + r.summary.written,
          skipped: acc.skipped + r.summary.skipped,
          errors: [...acc.errors, ...r.summary.errors],
        }),
        { rowsRead: 0, rowsScored: 0, matched: 0, unmatched: 0, written: 0, skipped: 0, errors: [] as string[] }
      );

      summary = total as SyncSummary;
      summary.formId = "all";
      summary.formName = "All Configured Forms";
    }

    return NextResponse.json({ ok: true, summary });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

/** Helper: unauthorized response */
function unauthorized() {
  return Response.json({ error: "Unauthorized" }, { status: 401 });
}