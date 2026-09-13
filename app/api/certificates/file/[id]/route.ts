import { NextRequest, NextResponse } from "next/server";
import { kv } from "@/lib/kv";
import { readBlob } from "@/lib/showcase";

export const dynamic = "force-dynamic";

/** Public download for a certificate file (PDF). */
export async function GET(_request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const id = params.id;
    const certs = (await kv.get<any[]>("certificates")) || [];
    const cert = certs.find((c) => c.link === `/api/certificates/file/${id}`);
    if (!cert) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const chunkCount = typeof cert.chunkCount === "number" ? cert.chunkCount : 1;
    const base64 = await readBlob("certificate_file", id, chunkCount);
    if (!base64) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const buf = Buffer.from(base64, "base64");
    return new Response(new Uint8Array(buf), {
      headers: {
        "Content-Type": cert?.mimeType || "application/pdf",
        "Content-Disposition": `inline; filename="${cert?.fileName || "certificate.pdf"}"`,
        "Cache-Control": "public, max-age=3600",
      },
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}