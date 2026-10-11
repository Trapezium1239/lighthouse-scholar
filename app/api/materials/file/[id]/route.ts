import { NextRequest } from "next/server";
import { kv } from "@/lib/kv";

export const dynamic = "force-dynamic";

/**
 * Public download endpoint for tutor-uploaded materials. The file bytes are
 * stored base64 in Redis under `material_file:<id>`; we return them decoded
 * with the right content type and a filename so browsers download it.
 */
export async function GET(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  const id = String(params?.id || "");
  if (!id) return new Response("Not found", { status: 404 });

  try {
    const base64 = (await kv.get<string>(`material_file:${id}`)) || "";
    if (!base64) return new Response("Not found", { status: 404 });

    let list: any[] = [];
    try {
      list = (await kv.get<any[]>("course_materials")) || [];
    } catch (err) {
      console.error("Failed to load course_materials metadata:", err);
    }
    const meta = list.find((m) => m && m.id === id);
    const mimeType = meta?.mimeType || "application/octet-stream";
    const fileName = meta?.fileName || `${id}.file`;

    const buf = Buffer.from(base64, "base64");
    return new Response(new Uint8Array(buf), {
      status: 200,
      headers: {
        "Content-Type": mimeType,
        "Content-Disposition": `attachment; filename="${fileName}"`,
        "Content-Length": String(buf.length),
        "Cache-Control": "public, max-age=3600",
      },
    });
  } catch (err) {
    console.error("Failed to stream material file:", id, err);
    return new Response("Not found", { status: 404 });
  }
}

export const runtime = "nodejs";