import { NextRequest, NextResponse } from "next/server";
import { kv } from "@/lib/kv";
import { checkAuth, unauthorized } from "@/lib/auth";
import { logEvent } from "@/lib/log";
import type { Certificate } from "@/types";
import { extractBase64, mimeFor, storeBlob, deleteBlob } from "@/lib/showcase";

export const dynamic = "force-dynamic";

const MAX_BYTES = 30 * 1024 * 1024;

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
    const body = await request.json().catch(() => ({}));
    const { certId, studentName, course, completionDate, fileName, fileBase64 } = body;
    const name = String(studentName || "").trim();
    const certName = String(certId || "").trim();
    if (!name) return NextResponse.json({ error: "Student name is required" }, { status: 400 });

    const code = certName.toUpperCase() || `LIA-${Date.now().toString(36).toUpperCase()}-${Math.floor(Math.random() * 900 + 100)}`;
    const all = (await kv.get<Certificate[]>("certificates")) || [];
    if (all.some((c) => (c.certId || "").toLowerCase() === code.toLowerCase())) {
      return NextResponse.json({ error: "That certificate ID is already in use" }, { status: 409 });
    }

    // Optional certificate file (e.g. a PDF of the actual certificate).
    let link: string | undefined;
    let storedMime: string | undefined;
    let storedFileName: string | undefined;
    let chunkCount = 0;
    if (fileBase64 && fileName) {
      const { base64, mime, err } = extractBase64(fileBase64);
      if (err) return NextResponse.json({ error: err }, { status: 400 });
      const sizeBytes = Math.ceil((base64.length * 3) / 4);
      if (sizeBytes > MAX_BYTES) return NextResponse.json({ error: "Certificate file too large (max 30MB)." }, { status: 400 });
      if (sizeBytes < 4) return NextResponse.json({ error: "The certificate file appears empty." }, { status: 400 });
      const id = "certfile_" + Date.now().toString(36) + Math.random().toString(36).substring(2, 8);
      chunkCount = await storeBlob("certificate_file", id, base64);
      link = `/api/certificates/file/${id}`;
      storedMime = mime || mimeFor(fileName);
      storedFileName = fileName;
    }

    const cert: Certificate = {
      id: "cert" + Date.now().toString(36) + Math.random().toString(36).substring(2, 7),
      certId: code,
      studentName: name,
      course: String(course || "").trim(),
      completionDate: completionDate || new Date().toISOString(),
      ...(link ? { link, fileName: storedFileName, mimeType: storedMime, chunkCount } : {}),
    };
    all.push(cert);
    await kv.set("certificates", all);
    await logEvent("certificates", `Issued certificate ${code} to ${name}`, "admin");

    return NextResponse.json({ ok: true, certificate: cert }, { status: 201 });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  if (!checkAuth(request)) return unauthorized();
  try {
    const body = await request.json().catch(() => ({}));
    const id = String(body.id || "");
    if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

    const all = (await kv.get<Certificate[]>("certificates")) || [];
    const idx = all.findIndex((c) => c.id === id);
    if (idx === -1) return NextResponse.json({ error: "Certificate not found" }, { status: 404 });

    if (body.studentName !== undefined) all[idx].studentName = String(body.studentName).trim() || all[idx].studentName;
    if (body.course !== undefined) all[idx].course = String(body.course).trim();
    if (body.completionDate !== undefined) all[idx].completionDate = body.completionDate;

    // Replace the certificate file if a new one was uploaded.
    if (body.fileName && body.fileBase64) {
      const { base64, mime, err } = extractBase64(body.fileBase64);
      if (err) return NextResponse.json({ error: err }, { status: 400 });
      const sizeBytes = Math.ceil((base64.length * 3) / 4);
      if (sizeBytes > MAX_BYTES) return NextResponse.json({ error: "Certificate file too large (max 30MB)." }, { status: 400 });
      if (all[idx].link) {
        const oldFileId = (all[idx].link || "").split("/").pop();
        if (oldFileId) await deleteBlob("certificate_file", oldFileId, all[idx].chunkCount || 1);
      }
      const newId = "certfile_" + Date.now().toString(36) + Math.random().toString(36).substring(2, 8);
      const chunkCount = await storeBlob("certificate_file", newId, base64);
      all[idx].link = `/api/certificates/file/${newId}`;
      all[idx].chunkCount = chunkCount;
      all[idx].mimeType = mime || mimeFor(body.fileName);
      all[idx].fileName = body.fileName;
    }

    await kv.set("certificates", all);
    await logEvent("certificates", `Edited certificate ${all[idx].certId || id}`, "admin");
    return NextResponse.json({ ok: true, certificate: all[idx] });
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
    if (target?.link) {
      const fileId = target.link.split("/").pop();
      if (fileId) await deleteBlob("certificate_file", fileId, target.chunkCount || 1);
    }
    await logEvent("certificates", `Revoked certificate ${target?.certId || id}`, "admin");
    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export const runtime = "nodejs";
export const maxDuration = 60;