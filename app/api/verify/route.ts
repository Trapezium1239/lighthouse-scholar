import { NextRequest, NextResponse } from "next/server";
import { Certificate } from "@/types";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const certId = request.nextUrl.searchParams.get("certId");

  if (!certId) {
    return NextResponse.json({ found: false, error: "Certificate ID is required" }, { status: 400 });
  }

  try {
    const { kv } = await import("@/lib/kv");
    const certificates = (await kv.get<Certificate[]>("certificates")) || [];
    const cert = certificates.find(
      (c: Certificate) => c.id?.toLowerCase() === certId.toLowerCase() || c.certId?.toLowerCase() === certId.toLowerCase()
    );

    if (cert) {
      const data: Record<string, string> = {
        name: cert.studentName || cert.name || "N/A",
        course: cert.course || "N/A",
        date: cert.completionDate || cert.date || "N/A",
        status: "Verified",
      };
      if (cert.link) data.file = cert.link;
      return NextResponse.json({ found: true, data });
    }

    return NextResponse.json({ found: false });
  } catch {
    return NextResponse.json({ found: false });
  }
}
