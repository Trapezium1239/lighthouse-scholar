import { NextRequest, NextResponse } from "next/server";
import { kv } from "@/lib/kv";
import { checkStaffAuth, unauthorized } from "@/lib/auth";
import { logEvent } from "@/lib/log";
import {
  FORMS_CONFIG_KEY,
  FORMS_SYNC_STATE_KEY,
  runFormSync,
  type FormSyncConfig,
} from "@/lib/google-forms";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 60;

/**
 * Run a form sync (manual "Sync now" from the admin Forms tab).
 * Body: { id: string; dryRun?: boolean }
 */
export async function POST(request: NextRequest) {
  if (!(await checkStaffAuth(request))) return unauthorized();
  try {
    const { id, dryRun } = await request.json();
    if (!id) return NextResponse.json({ error: "Missing form id" }, { status: 400 });
    const configs = (await kv.get<Record<string, FormSyncConfig>>(FORMS_CONFIG_KEY)) || {};
    const config = configs[String(id)];
    if (!config) return NextResponse.json({ error: "Form config not found" }, { status: 404 });

    let summary;
    try {
      summary = await runFormSync(config, { dryRun: !!dryRun });
    } catch (e: any) {
      return NextResponse.json({ error: e.message || "Sync failed" }, { status: 500 });
    }

    if (!summary.dryRun) {
      const state = (await kv.get<Record<string, any>>(FORMS_SYNC_STATE_KEY)) || {};
      state[config.id] = {
        syncedAt: summary.syncedAt,
        sheetTitle: summary.sheetTitle,
        tabTitle: summary.tabTitle,
        rowsRead: summary.rowsRead,
        matched: summary.matched,
        unmatched: summary.unmatched,
        written: summary.written,
      };
      await kv.set(FORMS_SYNC_STATE_KEY, state);
      await logEvent(
        "google-forms",
        `Synced "${config.name}": ${summary.matched} matched, ${summary.unmatched} unmatched, ${summary.written} marks written → ${config.subject}`,
        "admin"
      );
    }
    return NextResponse.json({ summary });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
