import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const certId = request.nextUrl.searchParams.get("certId");

  if (!certId) {
    return NextResponse.json({ found: false, error: "Certificate ID is required" }, { status: 400 });
  }

  try {
    const { kv } = await import("@/lib/kv");
    const certificates = ((await kv.get("certificates")) as any[]) || [];
    const cert = certificates.find(
      (c: any) => c.id?.toLowerCase() === certId.toLowerCase() || c.certId?.toLowerCase() === certId.toLowerCase()
    );

    if (cert) {
      return NextResponse.json({
        found: true,
        data: {
          name: cert.studentName || cert.name || "N/A",
          course: cert.course || "N/A",
          date: cert.completionDate || cert.date || "N/A",
          status: "Verified",
        },
      });
    }

    return NextResponse.json({ found: false });
  } catch {
    return NextResponse.json({ found: false });
  }
}
