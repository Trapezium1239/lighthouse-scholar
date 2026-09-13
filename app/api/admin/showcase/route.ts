import { NextRequest, NextResponse } from "next/server";
import { kv } from "@/lib/kv";
import { checkAuth, unauthorized } from "@/lib/auth";
import { logEvent } from "@/lib/log";
import type { ShowcaseItem, ShowcaseCategory } from "@/types";
import {
  SHOWCASE_CATEGORIES,
  classifyFile,
  toInitials,
  nextSerial,
  extractBase64,
  mimeFor,
  storeBlob,
  deleteBlob,
} from "@/lib/showcase";

export const dynamic = "force-dynamic";

const MAX_BYTES = 14 * 1024 * 1024;

function bad(msg: string) {
  return NextResponse.json({ error: msg }, { status: 400 });
}

export async function GET(request: NextRequest) {
  if (!checkAuth(request)) return unauthorized();
  try {
    const items = (await kv.get<ShowcaseItem[]>("showcase_items")) || [];
    return NextResponse.json({ items });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  if (!checkAuth(request)) return unauthorized();
  let body: any = {};
  try {
    body = await request.json();
  } catch {
    return bad("Invalid request.");
  }

  const fullName = String(body.fullName || "").trim();
  const title = String(body.title || "").trim();
  const fileName = String(body.fileName || "").trim();
  const fileBase64 = String(body.fileBase64 || "");
  const category = (body.category as ShowcaseCategory) || null;

  if (!fullName) return bad("Student name is required.");
  if (!title) return bad("Title is required.");
  if (!fileName) return bad("File is required.");

  const { base64, mime, err } = extractBase64(fileBase64);
  if (err) return bad(err);
  const sizeBytes = Math.ceil((base64.length * 3) / 4);
  if (sizeBytes > MAX_BYTES) return bad("File too large (max 4MB).");
  if (sizeBytes < 4) return bad("The file appears empty.");

  const items = (await kv.get<ShowcaseItem[]>("showcase_items")) || [];
  const id = "shw_" + Date.now().toString(36) + Math.random().toString(36).substring(2, 8);

  const inferred = classifyFile(fileName);
  const finalCategory: ShowcaseCategory = category && SHOWCASE_CATEGORIES.includes(category) ? category : inferred.category;

  const item: ShowcaseItem = {
    id,
    serial: nextSerial(items),
    initials: toInitials(fullName),
    subject: inferred.subject,
    category: finalCategory,
    title,
    fileName,
    mimeType: mime || mimeFor(fileName),
    link: `/api/showcase/file/${id}`,
    createdAt: new Date().toISOString(),
  };

  try {
    const chunkCount = await storeBlob("showcase_file", id, base64);
    await kv.set(`showcase_meta:${id}`, { fileName: item.fileName, mimeType: item.mimeType, chunkCount });
    items.push(item);
    await kv.set("showcase_items", items);
    await logEvent("showcase", `Added showcase item ${item.serial} (${title})`, "admin");
  } catch (e: any) {
    return NextResponse.json({ error: "Could not store file: " + (e?.message || "storage") }, { status: 500 });
  }

  return NextResponse.json({ ok: true, item }, { status: 201 });
}

export async function PUT(request: NextRequest) {
  if (!checkAuth(request)) return unauthorized();
  try {
    const body = await request.json();
    const id = String(body.id || "");
    if (!id) return bad("Missing id");

    const items = (await kv.get<ShowcaseItem[]>("showcase_items")) || [];
    const idx = items.findIndex((it) => it.id === id);
    if (idx === -1) return NextResponse.json({ error: "Not found" }, { status: 404 });

    if (body.title !== undefined) items[idx].title = String(body.title).trim() || items[idx].title;
    if (body.fullName !== undefined) items[idx].initials = toInitials(String(body.fullName || ""));
    if (body.serial !== undefined && String(body.serial).trim()) items[idx].serial = String(body.serial).trim();
    if (body.category !== undefined && SHOWCASE_CATEGORIES.includes(body.category)) items[idx].category = body.category;

    await kv.set("showcase_items", items);
    await logEvent("showcase", `Edited showcase item ${items[idx].serial}`, "admin");
    return NextResponse.json({ ok: true, item: items[idx] });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  if (!checkAuth(request)) return unauthorized();
  try {
    const id = request.nextUrl.searchParams.get("id");
    if (!id) return bad("Missing id");
    const items = (await kv.get<ShowcaseItem[]>("showcase_items")) || [];
    const target = items.find((it) => it.id === id);
    await kv.set("showcase_items", items.filter((it) => it.id !== id));
    const meta = await kv.get<any>(`showcase_meta:${id}`);
    const chunkCount = typeof meta?.chunkCount === "number" ? meta.chunkCount : 1;
    await deleteBlob("showcase_file", id, chunkCount);
    await kv.del(`showcase_meta:${id}`);
    await logEvent("showcase", `Removed showcase item ${target?.serial || id}`, "admin");
    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export const runtime = "nodejs";
export const maxDuration = 60;
