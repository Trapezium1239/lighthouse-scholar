import { NextRequest, NextResponse } from "next/server";
import { kv } from "@/lib/kv";
import { checkAuth, unauthorized } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  if (!checkAuth(request)) return unauthorized();
  try {
    const codes = await kv.get<any[]>("unlock_codes") || [];
    const header = "Code,Created,Expires,Status,Used By\n";
    const rows = codes.map(c =>
      `${c.Code},${c.CreatedAt || ""},${c.ExpiresAt || ""},${c.Used ? "Used" : "Unused"},${c["UsedBy Phone"] || ""}`
    ).join("\n");
    return new NextResponse(header + rows, {
      headers: {
        "Content-Type": "text/csv",
        "Content-Disposition": `attachment; filename="unlock-codes-${new Date().toISOString().slice(0,10)}.csv"`,
      },
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
