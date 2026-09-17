import { NextRequest, NextResponse } from "next/server";
import { kv } from "@/lib/kv";
import { checkStaffAuth, unauthorized } from "@/lib/auth";
import { logEvent } from "@/lib/log";
import {
  FORMS_CONFIG_KEY,
  FORMS_SYNC_STATE_KEY,
  validateConfig,
  getServiceAccountCreds,
  type FormSyncConfig,
  type SyncSummary,
} from "@/lib/google-forms";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** List form configs + last sync summaries + whether Google creds are set. */
export async function GET(request: NextRequest) {
  if (!(await checkStaffAuth(request))) return unauthorized();
  try {
    const configs = (await kv.get<Record<string, FormSyncConfig>>(FORMS_CONFIG_KEY)) || {};
    const syncState = (await kv.get<Record<string, SyncSummary>>(FORMS_SYNC_STATE_KEY)) || {};
    let configured = true;
    let credsHint = "";
    try {
      const creds = getServiceAccountCreds();
      credsHint = creds.client_email;
    } catch {
      configured = false;
    }
    return NextResponse.json({
      configs: Object.values(configs).sort((a, b) => a.name.localeCompare(b.name)),
      syncState,
      configured,
      serviceAccount: credsHint,
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

/** Create or update a form config. */
export async function POST(request: NextRequest) {
  if (!(await checkStaffAuth(request))) return unauthorized();
  try {
    const body = await request.json();
    const { config, error } = validateConfig(body);
    if (error) return NextResponse.json({ error }, { status: 400 });
    const all = (await kv.get<Record<string, FormSyncConfig>>(FORMS_CONFIG_KEY)) || {};
    all[config.id] = config;
    await kv.set(FORMS_CONFIG_KEY, all);
    await logEvent("google-forms", `Saved form sync "${config.name}" → ${config.subject}`, "admin");
    return NextResponse.json({ config });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

/** Delete a form config (keeps already-written scores; only the link is removed). */
export async function DELETE(request: NextRequest) {
  if (!(await checkStaffAuth(request))) return unauthorized();
  try {
    const { searchParams } = new URL(request.url);
    const id = String(searchParams.get("id") || "");
    if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });
    const all = (await kv.get<Record<string, FormSyncConfig>>(FORMS_CONFIG_KEY)) || {};
    const name = all[id]?.name || id;
    delete all[id];
    await kv.set(FORMS_CONFIG_KEY, all);
    const state = (await kv.get<Record<string, SyncSummary>>(FORMS_SYNC_STATE_KEY)) || {};
    if (state[id]) {
      delete state[id];
      await kv.set(FORMS_SYNC_STATE_KEY, state);
    }
    await logEvent("google-forms", `Removed form sync "${name}"`, "admin");
    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
