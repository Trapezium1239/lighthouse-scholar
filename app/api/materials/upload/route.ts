import { NextRequest, NextResponse } from "next/server";
import { kv } from "@/lib/kv";
import { resolveRoleFromToken, getTutorNames } from "@/lib/auth";
import { logEvent } from "@/lib/log";

export const dynamic = "force-dynamic";

interface CloudinaryRawResponse {
  secure_url?: string;
  public_id?: string;
  error?: { message?: string };
}

const MAX_SIZE_BYTES = 15 * 1024 * 1024;
const ALLOWED_EXT = ["pdf", "doc", "docx", "ppt", "pptx", "txt", "rtf", "odt", "csv"];
const BLOCKED_EXT = ["mp4", "mov", "avi", "mkv", "webm", "mp3", "wav", "m4a", "ogg", "flac", "aac", "wma"];

function fileNameToBase64(fileBase64: string): { base64: string; err: string | null } {
  const m = String(fileBase64 || "").match(/^data:([^;]+);base64,(.+)$/);
  if (m) return { base64: m[2], err: null };
  if (/^[A-Za-z0-9+/=\s]+$/.test(String(fileBase64))) return { base64: String(fileBase64), err: null };
  return { base64: "", err: "File data was not a valid base64 blob." };
}

export async function POST(request: NextRequest) {
  // Authenticate: a recognised tutor name (Bear), or admin/super secret.
  const token = (request.headers.get("Authorization") || "").replace("Bearer ", "").trim();
  if (!token) return NextResponse.json({ error: "Sign in as a tutor first." }, { status: 401 });
  const role = await resolveRoleFromToken(token);
  const names = await getTutorNames();
  const isRecognisedTutor = role === "tutor" || role === "admin" || role === "super" || names.includes(token);
  if (!isRecognisedTutor) {
    return NextResponse.json({ error: "Not recognised as a tutor. Contact the school to be added." }, { status: 403 });
  }

  // Parse + validate the payload.
  let body: {
    tutorName?: string;
    course?: string;
    week?: string;
    title?: string;
    description?: string;
    fileName?: string;
    mimeType?: string;
    fileBase64?: string;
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

  if (!fileName) return NextResponse.json({ error: "File is required." }, { status: 400 });
  if (!title) return NextResponse.json({ error: "Title is required." }, { status: 400 });

  const ext = fileName.split(".").pop()?.toLowerCase() || "";
  if (BLOCKED_EXT.includes(ext)) {
    return NextResponse.json({ error: "Video/audio files are not allowed. Upload the document instead and add the media link." }, { status: 400 });
  }
  if (!ALLOWED_EXT.includes(ext)) {
    return NextResponse.json({ error: "Only pdf, doc, docx, ppt, pptx, txt, rtf, odt, csv are allowed." }, { status: 400 });
  }

  const { base64, err } = fileNameToBase64(body.fileBase64 || "");
  if (err) return NextResponse.json({ error: err }, { status: 400 });
  const sizeBytes = Math.ceil((base64.length * 3) / 4);
  if (sizeBytes > MAX_SIZE_BYTES) {
    return NextResponse.json({ error: "File too large (max 15MB)." }, { status: 400 });
  }
  if (sizeBytes < 4) return NextResponse.json({ error: "The file appears empty." }, { status: 400 });

  // Upload to Cloudinary as a raw (non-image) asset with correct resource type.
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  if (!cloudName || !apiKey || !apiSecret) {
    return NextResponse.json({ error: "Upload storage is not configured on the server." }, { status: 500 });
  }

  const authHeader = "Basic " + Buffer.from(`${apiKey}:${apiSecret}`).toString("base64");
  const folder = "lighthouse-scholar/materials";
  const formData = new URLSearchParams();
  formData.append("file", `data:application/octet-stream;base64,${base64}`);
  formData.append("folder", folder);
  formData.append("resource_type", "raw");
  formData.append("upload_preset", "ml_default");

  let foundry: CloudinaryRawResponse;
  try {
    const r = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/raw/upload`, {
      method: "POST",
      headers: { Authorization: authHeader },
      body: formData,
    });
    const txt = await r.text();
    try {
      foundry = JSON.parse(txt);
    } catch {
      foundry = { error: { message: txt } };
    }
    if (!r.ok || foundry.error) {
      return NextResponse.json({ error: foundry.error?.message || "Cloudinary upload failed." }, { status: 502 });
    }
  } catch (e: any) {
    return NextResponse.json({ error: "Upload service error: " + (e?.message || "network") }, { status: 502 });
  }

  // Persist a public material record so /api/course-materials + the site expose it.
  const item = {
    id: "t" + Date.now().toString(36) + Math.random().toString(36).substring(2, 7),
    name: title,
    type: "Slides",
    course,
    week,
    link: foundry.secure_url || "",
    public_id: foundry.public_id || "",
    description: String(body.description || "").trim(),
    tutorName,
    approved: true,
    createdAt: new Date().toISOString(),
  };

  try {
    const existing = (await kv.get<any[]>("course_materials")) || [];
    existing.unshift(item);
    await kv.set("course_materials", existing);
    await logEvent("materials", `Tutor ${tutorName} uploaded material: ${title} (${fileName})`, "tutor");
  } catch (e: any) {
    return NextResponse.json({ error: "File stored but could not record it: " + (e?.message || "redis"), url: item.link }, { status: 500 });
  }

  return NextResponse.json(
    {
      ok: true,
      material: {
        id: item.id,
        name: item.name,
        type: item.type,
        course: item.course,
        week: item.week,
        link: item.link,
      },
    },
    { status: 201 }
  );
}

export const runtime = "nodejs";
export const maxDuration = 60;