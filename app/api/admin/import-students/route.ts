import { NextRequest, NextResponse } from "next/server";
import * as XLSX from "xlsx";
import { kv } from "@/lib/kv";
import { checkAuth, unauthorized } from "@/lib/auth";
import { logEvent } from "@/lib/log";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

// Flexible header aliases we recognise. Lower-cased and stripped of spaces.
const ALIASES: Record<string, string> = {
  name: "name",
  "fullname": "name",
  "studentname": "name",
  "full name": "name",
  "student name": "name",
  "names": "name",
  "surname": "surname",
  "firstname": "firstName",
  "first name": "firstName",
  "phone": "phone",
  "phonenumber": "phone",
  "mobile": "phone",
  "number": "phone",
  "contact": "phone",
  "whatsapp": "phone",
  "phone number": "phone",
  "course": "course",
  "track": "course",
  "class": "course",
  "program": "course",
  "programme": "course",
  "level": "course",
  "email": "email",
  "emailaddress": "email",
  "regid": "regId",
  "reg id": "regId",
  "registrationid": "regId",
  "id": "regId",
  "studentid": "regId",
  "gender": "gender",
  "sex": "gender",
  "fee": "fee",
  "totalfee": "fee",
  "amountpaid": "paidAmount",
  "amount paid": "paidAmount",
  "paid": "paidAmount",
  "paidamount": "paidAmount",
  "amount": "paidAmount",
  "intake": "intake",
  "session": "intake",
  "year": "intake",
  "cohort": "intake",
};

function normalizeHeader(h: string): string {
  return String(h || "").trim().toLowerCase().replace(/\s+/g, " ");
}

interface ImportOptions {
  course?: string;
  intake?: string;
  rollback?: boolean;
}

/** Map a raw row object (headers → values) to a student record using flexible aliases. */
function mapRow(
  row: Record<string, unknown>,
  headerMap: Record<string, string>,
  opts: ImportOptions,
  index: number
): { rec: any; warnings: string[] } {
  const warnings: string[] = [];
  const get = (field: string): string => {
    for (const [header, mapped] of Object.entries(headerMap)) {
      if (mapped === field) {
        const v = row[header];
        return v === undefined || v === null ? "" : String(v).trim();
      }
    }
    return "";
  };

  let name = get("name");
  let surname = get("surname");
  let firstName = get("firstName");

  // If no separate surname/firstName but we have a full name, try to split.
  if (!firstName && !surname && name) {
    const parts = name.replace(/\s+/g, " ").trim().split(" ");
    surname = parts[0] || "";
    firstName = parts.slice(1).join(" ") || "";
  }

  // Fall back: if only surname given (row #0 counted as header skipped), keep as is.
  if (!name && surname && !firstName) {
    firstName = surname;
    surname = "";
  }

  let phone = get("phone");
  phone = phone.replace(/[\s\-\(\)]/g, "").replace(/^\+234/, "0");
  if (phone.startsWith("234")) phone = "0" + phone.slice(3);
  if (!/^\d{11}$/.test(phone)) {
    warnings.push(`Row ${index}: phone "${get("phone")}" is not a valid 11-digit number`);
  }

  let course = get("course") || opts.course || "Basic Class";
  // Normalise course names to known labels.
  const norm = course.toLowerCase();
  if (norm.includes("master") || norm.includes("pro")) course = "Master Class";
  else if (norm.includes("professional") || norm.includes("advanc")) course = "Professional Class";
  else course = "Basic Class";

  const intake = get("intake") || opts.intake || "Imported";

  const fee = Number(get("fee")) || 0;
  let totalFee = fee;
  if (!totalFee) totalFee = 2500; // default registration fee

  let paidAmount = Number(get("paidAmount")) || 0;
  if (!get("paidAmount") && Number.isFinite(Number(phone))) {
    // no explicit paid column
  }
  const payments = Array.isArray((row as any)._payments) ? (row as any)._payments : [];
  if (payments.length) {
    paidAmount = payments.reduce((s: number, p: any) => s + Number(p.amount || 0), 0);
  }

  const now = new Date().toISOString();
  const rec: any = {
    id: `import-${Date.now().toString(36)}-${index}-${Math.random().toString(36).slice(2, 7)}`,
    regId: get("regId") || `LIA-IMP-${index + 1}`,
    surname,
    firstName,
    phone,
    email: get("email"),
    gender: get("gender"),
    course,
    track: course,
    intake,
    totalFee,
    paidAmount,
    payments,
    scores: {},
    attendance: [],
    registrationDate: now,
    submittedAt: now,
    locked: true,
    updatedAt: now,
  };
  return { rec, warnings };
}

export async function POST(request: NextRequest) {
  if (!checkAuth(request)) return unauthorized();
  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const optionsRaw = (formData.get("options") as string) || "{}";
    let opts: ImportOptions = {};
    try { opts = JSON.parse(optionsRaw); } catch {}

    if (!file || !(file instanceof File)) {
      return NextResponse.json({ error: "No file uploaded." }, { status: 400 });
    }

    const buf = Buffer.from(await file.arrayBuffer());
    const workbook = XLSX.read(buf, { type: "buffer" });
    const sheetName = workbook.SheetNames[0];
    if (!sheetName) {
      return NextResponse.json({ error: "The file does not contain any sheets." }, { status: 400 });
    }
    const sheet = workbook.Sheets[sheetName];
    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: "" });

    if (rows.length === 0) {
      return NextResponse.json({ error: "The sheet is empty." }, { status: 400 });
    }

    // Build header map from the first row's keys.
    const headerMap: Record<string, string> = {};
    const firstRow = rows[0];
    const unknownHeaders: string[] = [];
    for (const header of Object.keys(firstRow)) {
      const mapped = ALIASES[normalizeHeader(header)];
      if (mapped) headerMap[header] = mapped;
      else unknownHeaders.push(header);
    }

    if (Object.keys(headerMap).length === 0) {
      return NextResponse.json({
        error: "Could not recognise any columns. Expected headers like Name, Phone, Course. Found: " + (unknownHeaders.join(", ") || "none"),
      }, { status: 400 });
    }

    const mapped: { rec: any; warnings: string[] }[] = [];
    rows.forEach((row, i) => {
      const { rec, warnings } = mapRow(row, headerMap, opts, i + 2);
      mapped.push({ rec, warnings });
    });

    const valid = mapped.filter((m) => /^\d{11}$/.test(m.rec.phone));
    const invalid = mapped.filter((m) => !/^\d{11}$/.test(m.rec.phone));

    // If the caller only wants a preview (dry run), return without saving.
    const dryRun = String(formData.get("dryRun") || "0") === "1";
    if (dryRun) {
      return NextResponse.json({
        dryRun: true,
        headerMap,
        unknownHeaders,
        totalRows: rows.length,
        validCount: valid.length,
        invalidCount: invalid.length,
        preview: valid.slice(0, 20).map((m) => ({
          name: `${m.rec.firstName} ${m.rec.surname}`.trim(),
          phone: m.rec.phone,
          course: m.rec.course,
          intake: m.rec.intake,
          fee: m.rec.totalFee,
          paid: m.rec.paidAmount,
        })),
        invalid: invalid.slice(0, 10).map((m) => ({ name: `${m.rec.firstName} ${m.rec.surname}`.trim(), phone: m.rec.phone, warning: m.warnings[0] })),
      });
    }

    // Upsert into registrations.
    const all = (await kv.get<any[]>("registrations")) || [];
    const byPhone = new Map(all.map((r) => [String(r.phone || ""), r]));
    let added = 0, updated = 0;
    for (const { rec } of valid) {
      const existing = byPhone.get(rec.phone);
      if (existing) {
        // Update phone-present record's known fields but preserve id & scores.
        existing.surname = rec.surname;
        existing.firstName = rec.firstName;
        existing.course = rec.course;
        existing.track = rec.track;
        existing.intake = rec.intake;
        existing.email = rec.email || existing.email;
        existing.gender = rec.gender || existing.gender;
        if (!existing.totalFee) existing.totalFee = rec.totalFee;
        if (!existing.paidAmount) existing.paidAmount = rec.paidAmount;
        existing.updatedAt = rec.updatedAt;
        updated++;
      } else {
        all.push(rec);
        byPhone.set(rec.phone, rec);
        added++;
      }
    }

    await kv.set("registrations", all);
    await logEvent("students", `Imported ${added} new / ${updated} updated student(s) from spreadsheet ("${file.name}")`, "admin");

    return NextResponse.json({ ok: true, added, updated, invalid: invalid.length });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
