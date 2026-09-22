import { NextRequest, NextResponse } from "next/server";
import { kv } from "@/lib/kv";
import { resolveRoleFromToken, getTutorNames } from "@/lib/auth";
import { getTutorContext } from "@/lib/tutor";
import { logEvent } from "@/lib/log";

export const dynamic = "force-dynamic";

const MAX_BYTES = 2 * 1024 * 1024; // 2MB raw file, stored as base64 in Redis
const ALLOWED_EXT = ["pdf", "doc", "docx", "ppt", "pptx", "txt", "rtf", "odt", "csv"];
const BLOCKED_EXT = ["mp4", "mov", "avi", "mkv", "webm", "mp3", "wav", "m4a", "ogg", "flac", "aac", "wma"];

const MIME_BY_EXT: Record<string, string> = {
  pdf: "application/pdf",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ppt: "application/vnd.ms-powerpoint",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  txt: "text/plain",
  rtf: "application/rtf",
  odt: "application/vnd.oasis.opendocument.text",
  csv: "text/csv",
};

function extractBase64(fileBase64: string): { base64: string; mime: string | null; err: string | null } {
  const m = String(fileBase64 || "").match(/^data:([^;]+);base64,(.+)$/);
  if (m) return { base64: m[2].replace(/\s+/g, ""), mime: m[1], err: null };
  if (/^[A-Za-z0-9+/=\s]+$/.test(String(fileBase64))) return { base64: String(fileBase64).replace(/\s+/g, ""), mime: null, err: null };
  return { base64: "", mime: null, err: "File data was not a valid base64 blob." };
}

export async function POST(request: NextRequest) {
  const token = (request.headers.get("Authorization") || "").replace("Bearer ", "").trim();
  if (!token) return NextResponse.json({ error: "Sign in as a tutor first." }, { status: 401 });
  const role = await resolveRoleFromToken(token);
  const names = await getTutorNames();
  const isRecognisedTutor = role === "tutor" || role === "admin" || role === "super" || names.includes(token);
  if (!isRecognisedTutor) {
    return NextResponse.json({ error: "Not recognised as a tutor. Contact the school to be added." }, { status: 403 });
  }

  let body: {
    tutorName?: string;
    course?: string;
    week?: string;
    title?: string;
    description?: string;
    fileName?: string;
    fileBase64?: string;
    videoLink?: string;
    audioLink?: string;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const fileName = String(body.fileName || "").trim();
  const title = String(body.title || "").trim();
  const tutorName = String(body.tutorName || "Unknown tutor").trim();
  const course = String(body.course || "Basic Class").trim();
  const week = String(body.week || "Week 1").trim();

  // Plain tutors may only upload materials to the class(es) they are assigned.
  if (role === "tutor") {
    const ctx = await getTutorContext(request);
    if (!ctx.courses.includes(course)) {
      const assigned = ctx.courses.length ? ctx.courses.join(", ") : "no class assigned yet";
      return NextResponse.json(
        { error: `You can only upload for your assigned class (${assigned}). Ask an admin to assign your course track.` },
        { status: 403 }
      );
    }
  }

  if (!fileName) return NextResponse.json({ error: "File is required." }, { status: 400 });
  if (!title) return NextResponse.json({ error: "Title is required." }, { status: 400 });

  const ext = fileName.split(".").pop()?.toLowerCase() || "";
  if (BLOCKED_EXT.includes(ext)) {
    return NextResponse.json({ error: "Video/audio files are not allowed. Upload the document instead and add the media link." }, { status: 400 });
  }
  if (!ALLOWED_EXT.includes(ext)) {
    return NextResponse.json({ error: "Only pdf, doc, docx, ppt, pptx, txt, rtf, odt, csv are allowed." }, { status: 400 });
  }

  const { base64, mime, err } = extractBase64(body.fileBase64 || "");
  if (err) return NextResponse.json({ error: err }, { status: 400 });
  const sizeBytes = Math.ceil((base64.length * 3) / 4);
  if (sizeBytes > MAX_BYTES) {
    return NextResponse.json({ error: "File too large (max 2MB)." }, { status: 400 });
  }
  if (sizeBytes < 4) return NextResponse.json({ error: "The file appears empty." }, { status: 400 });

  // Store the file bytes in Redis and record metadata in the public list.
  const id = "mat_" + Date.now().toString(36) + Math.random().toString(36).substring(2, 8);
  const fileUrl = `/api/materials/file/${id}`;
  const item = {
    id,
    name: title,
    type: "Slides",
    course,
    week,
    link: fileUrl,
    fileName,
    mimeType: mime || MIME_BY_EXT[ext] || "application/octet-stream",
    description: String(body.description || "").trim(),
    videoLink: String(body.videoLink || "").trim(),
    audioLink: String(body.audioLink || "").trim(),
    tutorName,
    approved: true,
    createdAt: new Date().toISOString(),
  };

  try {
    await kv.set(`material_file:${id}`, base64);
    const existing = (await kv.get<any[]>("course_materials")) || [];
    existing.unshift(item);
    await kv.set("course_materials", existing);
    await logEvent("materials", `Tutor ${tutorName} uploaded material: ${title} (${fileName})`, "tutor");
  } catch (e: any) {
    return NextResponse.json({ error: "Could not store the material: " + (e?.message || "storage") }, { status: 500 });
  }

  return NextResponse.json(
    { ok: true, material: { id: item.id, name: item.name, course: item.course, week: item.week, link: fileUrl } },
    { status: 201 }
  );
}

export const runtime = "nodejs";
export const maxDuration = 60;