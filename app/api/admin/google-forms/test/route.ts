import { NextRequest, NextResponse } from "next/server";
import { checkStaffAuth, unauthorized } from "@/lib/auth";
import { getSheetInfo } from "@/lib/google-forms";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * Test a spreadsheet connection: verifies credentials, checks the sheet is
 * shared with the service account, and returns title / tabs / headers /
 * sample rows so the admin can pick the right tab and build the answer key.
 */
export async function POST(request: NextRequest) {
  if (!(await checkStaffAuth(request))) return unauthorized();
  try {
    const { spreadsheetId, tabName } = await request.json();
    if (!spreadsheetId || !String(spreadsheetId).trim()) {
      return NextResponse.json({ error: "spreadsheetId is required" }, { status: 400 });
    }
    const info = await getSheetInfo(String(spreadsheetId).trim(), tabName ? String(tabName) : undefined);
    return NextResponse.json({ info });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
