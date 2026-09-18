import { NextRequest, NextResponse } from "next/server";
import { kv } from "@/lib/kv";
import { checkAuth, unauthorized } from "@/lib/auth";
import { logEvent } from "@/lib/log";
import { assignSerialsToExisting, allocateSerial, currentIndex, formatSerial, registerSerial, stampSerial } from "@/lib/serial";
import { getConfigFor } from "@/lib/classConfig";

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
    // A phone is optional for past cohorts — the admin adds it later. Only a
    // missing name is fatal.
    if (parts.length < 2) row.error = "Add both a surname and a first name.";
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

    // ── Roster for the selected year + class ─────────────────────────────────
    if (action === "roster") {
      const intake = String(body.intake || "").match(/(19|20)\d{2}/)?.[0] || "";
      const course = normCourse(body.course);
      const students = all
        .filter((r) => (r.course || r.track || "") === course && String(r.intake || "") === intake)
        .map((r) => ({
          id: r.id,
          serial: r.serial || "",
          surname: r.surname || "",
          firstName: r.firstName || "",
          name: [r.firstName, r.surname].filter(Boolean).join(" ") || r.name || "",
          phone: r.phone || "",
          intake: String(r.intake || ""),
          resultsTotal: r.resultsTotal ?? null,
          position: r.position ?? null,
          typingSpeed: r.typingSpeed || null,
          typingAccuracy: r.typingAccuracy || null,
          scores: r.scores || {},
          transcriptReleased: !!r.transcriptReleased,
        }))
        .sort((a, b) => (a.name || "").localeCompare(b.name || ""));
      const intakes = Array.from(new Set(all.map((r) => String(r.intake || "")).filter(Boolean)));
      const config = await getConfigFor(course, intake);
      return NextResponse.json({ intake, course, count: students.length, students, config, intakes });
    }

    // ── Edit one roster row (phone, result, position, marks, year) ──────────
    if (action === "update") {
      const id = String(body.id || "");
      const patch = body.patch || {};
      const idx = all.findIndex((r) => r && r.id === id);
      if (idx === -1) return NextResponse.json({ error: "Student not found." }, { status: 404 });

      const rec = all[idx];
      const now = new Date().toISOString();

      if (patch.phone !== undefined) {
        rec.phone = normPhone(patch.phone); // "" clears the login
      }
      if (patch.intake !== undefined) {
        const m = String(patch.intake || "").match(/(19|20)\d{2}/);
        if (m) rec.intake = m[0];
      }
      if (patch.resultsTotal !== undefined) {
        const n = Number(patch.resultsTotal);
        if (patch.resultsTotal === "" || patch.resultsTotal === null) {
          delete rec.resultsTotal;
        } else if (Number.isFinite(n) && n >= 0 && n <= 100) {
          rec.resultsTotal = Math.round(n * 100) / 100;
        }
      }
      if (patch.position !== undefined) {
        const n = Number(patch.position);
        if (patch.position === "" || patch.position === null) {
          delete rec.position;
        } else if (Number.isFinite(n) && n > 0) {
          rec.position = Math.floor(n);
        }
      }
      if (patch.typingSpeed !== undefined) {
        rec.typingSpeed = String(patch.typingSpeed || "").trim() || undefined;
        if (rec.typingSpeed === undefined) delete rec.typingSpeed;
      }
      if (patch.typingAccuracy !== undefined) {
        rec.typingAccuracy = String(patch.typingAccuracy || "").trim() || undefined;
        if (rec.typingAccuracy === undefined) delete rec.typingAccuracy;
      }
      if (patch.scores !== undefined && typeof patch.scores === "object") {
        rec.scores = patch.scores;
      }

      // A phone set here becomes the portal login and keeps its serial.
      if (String(rec.phone || "").trim() || rec.serial) {
        await stampSerial(rec);
      }

      rec.updatedAt = now;
      all[idx] = rec;
      await kv.set("registrations", all);
      await logEvent(
        "students",
        `Updated past-student record ${[rec.firstName, rec.surname].filter(Boolean).join(" ")} (keys: ${Object.keys(patch).join(", ")})`,
        "admin"
      );
      return NextResponse.json({
        ok: true,
        student: {
          id: rec.id,
          serial: rec.serial || "",
          phone: rec.phone || "",
          intake: String(rec.intake || ""),
        },
      });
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
      // Phone-less imports still need a serial — take the next free number;
      // when the admin adds the phone later it keeps this serial.
      if (!rec.serial) rec.serial = await allocateSerial();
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