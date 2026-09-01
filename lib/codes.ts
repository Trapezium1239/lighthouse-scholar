import crypto from "crypto";
import { kv } from "./kv";

/**
 * Shared unlock-code generation used by /api/admin/codes (POST) and
 * /api/admin/codes/generate (POST).
 */
export async function createCodes(count: number, expiryHours: number): Promise<{ created: number; codes: any[] }> {
  const codes = (await kv.get<any[]>("unlock_codes")) || [];

  const existing = new Set(codes.map((c: any) => c.Code));
  const expires = new Date(Date.now() + expiryHours * 60 * 60 * 1000);
  const batchId = `BATCH-${new Date().toISOString().slice(0, 10)}-${Math.floor(Math.random() * 10000)}`;

  const newCodes: any[] = [];
  const max = Math.min(Math.max(1, Math.floor(count)), 500);
  while (newCodes.length < max) {
    let code = crypto.randomBytes(9).toString("hex").slice(0, 18);
    if (code[0] === "0") code = crypto.randomBytes(9).toString("hex").slice(0, 18);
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

  await kv.set("unlock_codes", [...codes, ...newCodes]);
  return { created: newCodes.length, codes: newCodes };
}