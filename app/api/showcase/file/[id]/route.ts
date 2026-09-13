import { NextRequest, NextResponse } from "next/server";
import { kv } from "@/lib/kv";
import { readBlob } from "@/lib/showcase";

export const dynamic = "force-dynamic";

/**
 * Public file download for a hosted showcase item. Serves the stored base64
 * blob as a downloadable file. Students' initials + serial are shown publicly,
 * so the files themselves are intentionally public too (showcase gallery).
 */
export async function GET(_request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const id = params.id;
    const meta = await kv.get<any>(`showcase_meta:${id}`);
    if (!meta || !meta.fileName) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    // Legacy items stored a single key with no chunkCount.
    const chunkCount = typeof meta.chunkCount === "number" ? meta.chunkCount : 1;
    const base64 = await readBlob("showcase_file", id, chunkCount);
    if (!base64) {
      return NextResponse.json({ error: "File missing" }, { status: 404 });
    }
    const buf = Buffer.from(base64, "base64");
    return new Response(new Uint8Array(buf), {
      headers: {
        "Content-Type": meta.mimeType || "application/octet-stream",
        "Content-Disposition": `attachment; filename="${meta.fileName}"`,
        "Cache-Control": "public, max-age=3600",
      },
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}