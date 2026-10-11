import { NextRequest, NextResponse } from "next/server";
import { kv } from "@/lib/kv";
import { checkAuth, unauthorized } from "@/lib/auth";
import { logEvent } from "@/lib/log";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  if (!checkAuth(request)) return unauthorized();
  try {
    const materials = (await kv.get<any[]>("course_materials")) || [];
    return NextResponse.json({ materials });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  if (!checkAuth(request)) return unauthorized();
  try {
    const { name, type, course, link, description } = await request.json();
    const trimmed = String(name || "").trim();
    if (!trimmed) {
      return NextResponse.json({ error: "Material name is required" }, { status: 400 });
    }
    const materials = (await kv.get<any[]>("course_materials")) || [];
    const item = {
      id: Date.now().toString(36) + Math.random().toString(36).substring(2, 8),
      name: trimmed,
      type: String(type || "Document"),
      course: String(course || "All"),
      link: String(link || "").trim(),
      description: String(description || "").trim(),
      createdAt: new Date().toISOString(),
    };
    materials.unshift(item);
    await kv.set("course_materials", materials);
    await logEvent("materials", `Added course material: ${item.name}`, "admin");
    return NextResponse.json({ ok: true, material: item }, { status: 201 });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  if (!checkAuth(request)) return unauthorized();
  try {
    const id = request.nextUrl.searchParams.get("id");
    let materials = (await kv.get<any[]>("course_materials")) || [];
    const target = materials.find((m: any) => m.id === id);
    materials = materials.filter((m: any) => m.id !== id);
    await kv.set("course_materials", materials);
    // Clean up the stored file blob for tutor uploads (internal /api/materials/file links).
    if (target && target.link && String(target.link).startsWith("/api/materials/file/")) {
      await kv.del(`material_file:${id}`).catch((err) => {
        console.error("Failed to delete material file blob:", id, err);
      });
    }
    await logEvent("materials", `Removed course material: ${target?.name || id}`, "admin");
    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
