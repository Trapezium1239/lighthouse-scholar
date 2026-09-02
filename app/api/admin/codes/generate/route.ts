import { NextRequest, NextResponse } from "next/server";
import { checkSuperAuth, unauthorized } from "@/lib/auth";
import { createCodes } from "@/lib/codes";
import { logEvent } from "@/lib/log";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  if (!checkSuperAuth(request)) return unauthorized();
  try {
    const { count = 50, expiryHours = 24 } = await request.json();
    const { created, codes } = await createCodes(count, expiryHours);
    await logEvent("codes", `Generated ${created} unlock codes (${expiryHours}h expiry)`, "super");

    return NextResponse.json({
      message: `Generated ${created} codes`,
      codes,
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
