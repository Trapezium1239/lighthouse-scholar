import { NextRequest, NextResponse } from "next/server";
import { kv } from "@/lib/kv";

export const dynamic = "force-dynamic";

/** Endpoint: backup a single Redis key.
 *  Body: { key: string, data: any }
 *  Returns: signed URL or confirmation */
export async function POST(request: NextRequest) {
  try {
    const { key, data } = await request.json();

    if (!key) {
      return NextResponse.json({ error: "Missing 'key' in request body" }, { status: 400 });
    }

    // Validate the key name against known critical keys
    const allowedKeys = [
      "registrations",
      "instructors",
      "course_materials",
      "reviews",
      "certificates",
      "tutors_whitelist",
      "unlock_codes",
    ];

    if (!allowedKeys.includes(key)) {
      return NextResponse.json(
        { error: `Key "${key}" is not allowed for backup. Allowed: ${allowedKeys.join(", ")}` },
        { status: 403 }
      );
    }

    // Store the backed-up data in Redis with a backup prefix and TTL (30 days)
    const backupKey = `backup:${key}:${Date.now()}`;
    await kv.set(backupKey, JSON.stringify(data));
    // Set TTL for automatic cleanup (30 days)
    await kv.expire(backupKey, 30 * 24 * 60 * 60);

    return NextResponse.json({
      ok: true,
      backupKey,
      message: `Key "${key}" backed up successfully`,
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

/** Endpoint: list recent backups. */
export async function GET(request: NextRequest) {
  try {
    // List backup keys (this is a simple enumeration; in production use a dedicated backup DB)
    const pattern = `backup:*:`;
    const backupKeys = await kv.keys(pattern);

    const backups = await Promise.all(
      backupKeys.map(async (key) => {
        const data = await kv.get(key);
        if (data) {
          try {
            const parsed = JSON.parse(data);
            return {
              key,
              createdAt: parsed.timestamp || "unknown",
              dataSize: Buffer.from(data).length,
            };
          } catch {
            return { key, createdAt: "invalid", dataSize: 0 };
          }
        }
        return { key, createdAt: "unknown", dataSize: 0 };
      })
    );

    // Sort by creation time (newest first)
    backups.sort((a, b) => {
      const aTs = a.createdAt !== "unknown" ? new Date(a.createdAt).getTime() : 0;
      const bTs = b.createdAt !== "unknown" ? new Date(b.createdAt).getTime() : 0;
      return bTs - aTs;
    });

    return NextResponse.json({ backups });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}