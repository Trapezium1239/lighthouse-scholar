import { NextRequest, NextResponse } from "next/server";
import { kv } from "@/lib/kv";
import { checkAuth, unauthorized } from "@/lib/auth";
import { DEFAULT_TUTOR_NAMES, SUPER_NAMES } from "@/lib/roles";
import { logEvent } from "@/lib/log";

export const dynamic = "force-dynamic";

async function getWhitelist(): Promise<any[]> {
  const list = (await kv.get<any[]>("tutors_whitelist")) || [];
  if (list.length === 0) {
    // Seed the default tutor roster on first access so it is visible and
    // editable without touching the backend.
    const seeded = DEFAULT_TUTOR_NAMES.map((name, i) => ({
      name,
      role: "tutor",
      course: "Basic Class",
      addedAt: new Date().toISOString(),
      seed: true,
    }));
    await kv.set("tutors_whitelist", seeded).catch((err) => {
      console.error("Failed to seed tutor whitelist:", err);
    });
    return seeded;
  }
  return list;
}

export async function GET(request: NextRequest) {
  if (!checkAuth(request)) return unauthorized();
  try {
    const tutors = await getWhitelist();
    return NextResponse.json({ tutors });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  if (!checkAuth(request)) return unauthorized();
  try {
    const { name, course } = await request.json();
    const trimmed = String(name || "").trim();
    if (!trimmed) {
      return NextResponse.json({ error: "Name required" }, { status: 400 });
    }
    const tutors = await getWhitelist();
    if (tutors.some((t) => t.name === trimmed)) {
      return NextResponse.json({ error: "Tutor already exists" }, { status: 409 });
    }
    tutors.push({ name: trimmed, role: "tutor", course: course || "", addedAt: new Date().toISOString() });
    await kv.set("tutors_whitelist", tutors);
    await logEvent("roster", `Added tutor: ${trimmed}`, "admin");
    return NextResponse.json({ ok: true, tutors });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  if (!checkAuth(request)) return unauthorized();
  try {
    const { name } = await request.json();
    let tutors = await getWhitelist();
    tutors = tutors.filter((t) => t.name !== String(name || "").trim());
    await kv.set("tutors_whitelist", tutors);
    await logEvent("roster", `Removed tutor: ${String(name || "").trim()}`, "admin");
    return NextResponse.json({ ok: true, tutors });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

/**
 * Update a tutor's details, most importantly their assigned course track(s).
 * Body: { name: string, course?: string | string[] }
 * A tutor only sees and edits students in their assigned course.
 */
export async function PUT(request: NextRequest) {
  if (!checkAuth(request)) return unauthorized();
  try {
    const { name, course } = await request.json();
    const trimmed = String(name || "").trim();
    if (!trimmed) return NextResponse.json({ error: "Name required" }, { status: 400 });

    const tutors = await getWhitelist();
    const idx = tutors.findIndex((t) => t.name === trimmed);
    if (idx === -1) {
      return NextResponse.json({ error: "Tutor not found" }, { status: 404 });
    }

    if (course !== undefined) {
      tutors[idx].course = course;
    }
    tutors[idx].updatedAt = new Date().toISOString();

    await kv.set("tutors_whitelist", tutors);
    await logEvent("roster", `Updated tutor ${trimmed} (course: ${JSON.stringify(course)})`, "admin");

    const adminNames = tutors.filter((t) => t.role === "admin").map((t) => t.name);
    return NextResponse.json({
      ok: true,
      tutor: tutors[idx],
      adminNames,
      superNames: [...SUPER_NAMES],
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}