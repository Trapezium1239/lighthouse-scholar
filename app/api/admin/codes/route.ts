import { NextRequest, NextResponse } from "next/server";
import { kv } from "@/lib/kv";
import { checkAuth, checkSuperAuth, unauthorized } from "@/lib/auth";
import crypto from "crypto";

export const dynamic = "force-dynamic";

function generateCode(): string {
  let code = crypto.randomBytes(9).toString("hex").slice(0, 18);
  if (code[0] === "0") code = generateCode();
  return code;
}

export async function GET(request: NextRequest) {
  if (!checkAuth(request)) return unauthorized();
  try {
    const codes = (await kv.get<any[]>("unlock_codes")) || [];
    return NextResponse.json({ codes });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  if (!checkSuperAuth(request)) return unauthorized();
  try {
    const { count = 50, expiryHours = 24 } = await request.json();
    const codes = (await kv.get<any[]>("unlock_codes")) || [];
    
    const existing = new Set(codes.map((c: any) => c.Code));
    const created = new Date();
    const expires = new Date(Date.now() + expiryHours * 60 * 60 * 1000);
    const batchId = `BATCH-${new Date().toISOString().slice(0,10)}-${Math.floor(Math.random() * 10000)}`;
    
    const newCodes = [];
    while (newCodes.length < Math.min(count, 500)) {
      const code = generateCode();
      if (!existing.has(code)) {
        existing.add(code);
        newCodes.push({
          Code: code,
          CreatedAt: new Date().toISOString(),
          ExpiresAt: expires.toISOString(),
          Used: false,
          "UsedBy Phone": "",
          UsedAt: "",
          BatchId: batchId,
          IsSuper: false,
        });
      }
    }

    const all = [...codes, ...newCodes];
    await kv.set("unlock_codes", all);
    
    return NextResponse.json({ 
      message: `Generated ${newCodes.length} codes`,
      codes: newCodes 
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}