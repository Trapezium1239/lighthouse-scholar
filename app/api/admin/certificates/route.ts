import { NextRequest, NextResponse } from "next/server";
import { kv } from "@/lib/kv";
import { checkAuth, unauthorized } from "@/lib/auth";
import { logEvent } from "@/lib/log";
import type { Certificate } from "@/types";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  if (!checkAuth(request)) return unauthorized();
  try {
    const certificates = (await kv.get<Certificate[]>("certificates")) || [];
    return NextResponse.json({ certificates });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  if (!checkAuth(request)) return unauthorized();
  try {
    const { certId, studentName, course, completionDate } = await request.json();
    const name = String(studentName || "").trim();
    const certName = String(certId || "").trim();
    if (!name) return NextResponse.json({ error: "Student name is required" }, { status: 400 });

    const code = certName.toUpperCase() || `LIA-${Date.now().toString(36).toUpperCase()}-${Math.floor(Math.random() * 900 + 100)}`;
    const all = (await kv.get<Certificate[]>("certificates")) || [];
    if (all.some((c) => (c.certId || "").toLowerCase() === code.toLowerCase())) {
      return NextResponse.json({ error: "That certificate ID is already in use" }, { status: 409 });
    }

    const cert: Certificate = {
      id: "cert" + Date.now().toString(36) + Math.random().toString(36).substring(2, 7),
      certId: code,
      studentName: name,
      course: String(course || "").trim(),
      completionDate: completionDate || new Date().toISOString(),
    };
    all.push(cert);
    await kv.set("certificates", all);
    await logEvent("certificates", `Issued certificate ${code} to ${name}`, "admin");

    return NextResponse.json({ ok: true, certificate: cert }, { status: 201 });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  if (!checkAuth(request)) return unauthorized();
  try {
    const id = request.nextUrl.searchParams.get("id");
    let all = (await kv.get<Certificate[]>("certificates")) || [];
    const target = all.find((c) => c.id === id);
    all = all.filter((c) => c.id !== id);
    await kv.set("certificates", all);
    await logEvent("certificates", `Revoked certificate ${target?.certId || id}`, "admin");
    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
