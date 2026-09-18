import { NextRequest, NextResponse } from "next/server";
import { kv } from "@/lib/kv";
import { checkAuth, unauthorized } from "@/lib/auth";
import { logEvent } from "@/lib/log";
import { assignSerialsToExisting, currentIndex, formatSerial, registerSerial, stampSerial } from "@/lib/serial";

export const dynamic = "force-dynamic";

/**
 * Bulk entry for past cohorts (2023 → 2025) and the current set.
 * Admin / super-admin only (checkAuth).
 *
 * GET   → { total, missing, nextSerial } so the tab can show serial coverage.
 * POST  body { action: "preview" | "paste" | "serials", intake?, course?, text? }
 *   • preview — parse a pasted list and report what would happen, no writes
 *   • paste   — create the records (phone is the future portal login)
 *   • serials — assign serial numbers to every record that has none
 *
 * List format, one student per line (comma, tab, dash or pipe separated):
 *   SURNAME FirstName, 08012345678
 *   08012345678 SURNAME FirstName
 */

interface ParsedRow {
  raw: string;
  surname: string;
  firstName: string;
  name: string;
  phone: string;
  error?: string;
}

/** Normalise Nigerian phone numbers to 11 digits starting with 0. */
function normPhone(raw: string): string {
  let v = String(raw || "").replace(/[^\d+]/g, "").replace(/^\+/, "");
  if (v.startsWith("234")) v = "0" + v.slice(3);
  if (/^\d{10}$/.test(v)) v = "0" + v;
  return /^\d{11}$/.test(v) ? v : "";
}

function parseList(text: string): ParsedRow[] {
  const rows: ParsedRow[] = [];
  for (const line of String(text || "").split(/\r?\n/)) {
    const raw = line.trim();
    if (!raw || raw.startsWith("#")) continue;

    const phoneMatch = raw.match(/(\+?234\d{9,10}|\d{10,11})/);
    const phone = phoneMatch ? normPhone(phoneMatch[0]) : "";
    const name = raw
      .replace(phoneMatch ? phoneMatch[0] : "", " ")
      .replace(/[,;|\t]+/g, " ")
      .replace(/\s{2,}/g, " ")
      .replace(/^[\s-]+|[\s-]+$/g, "")
      .trim();

    const parts = name.split(" ").filter(Boolean);
    const row: ParsedRow = {
      raw,
      surname: parts[0] || "",
      firstName: parts.slice(1).join(" "),
      name,
      phone,
    };
    if (!phone) row.error = "No valid 11-digit phone number found.";
    else if (parts.length < 2) row.error = "Add both a surname and a first name.";
    rows.push(row);
  }
  return rows;
}

function normCourse(raw: string | null | undefined): string {
  const n = String(raw || "").trim().toLowerCase();
  if (n.includes("master")) return "Master Class";
  if (n.includes("professional") || n.includes("advanc")) return "Professional Class";
  return "Basic Class";
}

export async function GET(request: NextRequest) {
  if (!checkAuth(request)) return unauthorized();
  try {
    const all = (await kv.get<any[]>("registrations")) || [];
    const missing = all.filter((r) => !r.serial).length;
    const next = await currentIndex();
    return NextResponse.json({ total: all.length, missing, nextSerial: formatSerial(next + 1) });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  if (!checkAuth(request)) return unauthorized();
  try {
    const body = await request.json();
    const action = String(body.action || "preview");
    const all = (await kv.get<any[]>("registrations")) || [];

    // ── One-time serial backfill ────────────────────────────────────────────
    if (action === "serials") {
      const assigned = await assignSerialsToExisting();
      const next = await currentIndex();
      await logEvent("students", `Serial numbers assigned to ${assigned} existing record(s)`, "admin");
      return NextResponse.json({ ok: true, assigned, nextSerial: formatSerial(next + 1) });
    }

    // ── Past-cohort paste import ────────────────────────────────────────────
    const intake = String(body.intake || "").match(/(19|20)\d{2}/)?.[0] || "";
    const course = normCourse(body.course);
    const rows = parseList(body.text);

    if (rows.length === 0) {
      return NextResponse.json({ error: "Nothing to import — paste at least one student." }, { status: 400 });
    }

    const preview = rows.map((r) => {
      const samePhone = r.phone ? all.filter((s) => String(s.phone || "").trim() === r.phone) : [];
      const duplicate = samePhone.some(
        (s) => (s.course || s.track || "") === course && String(s.intake || "") === intake
      );
      return {
        ...r,
        serial: samePhone.find((s) => s.serial)?.serial || null,
        action: r.error ? "invalid" : duplicate ? "skip" : samePhone.length ? "extend" : "create",
      };
    });

    if (action === "preview") {
      return NextResponse.json({
        preview: true,
        intake,
        course,
        totalRows: preview.length,
        validCount: preview.filter((p) => !p.error).length,
        createCount: preview.filter((p) => p.action === "create").length,
        extendCount: preview.filter((p) => p.action === "extend").length,
        skipCount: preview.filter((p) => p.action === "skip").length,
        invalidCount: preview.filter((p) => p.error).length,
        rows: preview.filter((p) => !p.error),
        invalid: preview.filter((p) => p.error),
      });
    }

    // action === "paste" — write the records.
    const now = new Date().toISOString();
    let created = 0;
    let extended = 0;
    const students: { name: string; phone: string; serial: string }[] = [];

    for (const row of preview) {
      if (row.error || row.action === "skip") continue;

      const rec: any = {
        id: Date.now().toString(36) + Math.random().toString(36).slice(2, 9),
        regId: "",
        surname: row.surname,
        firstName: row.firstName,
        name: row.name,
        phone: row.phone,
        email: "",
        course,
        track: course,
        intake,
        scores: {},
        totalFee: 0,
        paidAmount: 0,
        payments: [],
        registrationDate: now,
        submittedAt: now,
        locked: true,
        // Past students are not auto-released — the admin presses Release.
        transcriptReleased: false,
        updatedAt: now,
      };
      if (row.serial) await registerSerial(row.phone, row.serial);
      await stampSerial(rec);
      all.push(rec);
      students.push({ name: row.name, phone: row.phone, serial: rec.serial || "" });
      if (row.action === "extend") extended++;
      else created++;
    }

    await kv.set("registrations", all);
    await logEvent(
      "students",
      `Past-student import (${course} ${intake || "year not set"}): created ${created}, added another course for ${extended}`,
      "admin"
    );
    return NextResponse.json({ ok: true, created, extended, course, intake, students });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}