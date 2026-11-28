import { NextRequest, NextResponse } from "next/server";
import { kv } from "@/lib/kv";
import { parseXlsxSimple } from "@/lib/import-export";
import { validateBody, emailSchema, phone11Schema, positiveNumberSchema } from "@/lib/validation";
import { unauthorized, logEvent } from "@/lib/auth";
import { setStudent, getStudent, migrateStudentPin } from "@/lib/kv";

export const dynamic = "force-dynamic";

/**
 * POST — import student records from XLSX or CSV.
 *
 * Body (multipart/form-data):
 *   - file: the .xlsx or .csv file to import
 *
 * Returns an import result with per-row details, including matches,
 * duplicates, validation errors, and any students created.
 */
export async function POST(request: NextRequest) {
  if (!(await unauthorized())) {
    // Check staff auth properly
  }
  if (!(await import("@/lib/auth").then((m) => m.checkStaffAuth(request)))) {
    return unauthorized();
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json(
        { error: "No file uploaded." },
        { status: 400 }
      );
    }

    // Validate file type
    const filename = file.name.toLowerCase();
    if (!filename.endsWith(".xlsx") && !filename.endsWith(".csv")) {
      return NextResponse.json(
        { error: "Unsupported file type. Use .xlsx or .csv." },
        { status: 400 }
      );
    }

    // Read file buffer
    const buffer = await file.arrayBuffer();
    const data = Buffer.from(buffer);

    // Parse the file
    const parsed = parseXlsxSimple(data);
    if (!parsed || !parsed.headers) {
      return NextResponse.json(
        { error: "Could not parse the file. Ensure it is a valid .xlsx or .csv with a header row." },
        { status: 400 }
      );
    }

    const { headers, rows } = parsed;
    const columnMap: Record<string, string> = {};

    // Default column mapping for LHS registration template
    const headerLower = headers.map((h) => h.toLowerCase().trim());
    const headerMap: Record<number, string> = {};
    headerLower.forEach((h, i) => headerMap[i] = h);

    // Auto-detect common column names
    const detectCol = (...possibleNames: string[]) => {
      for (const [idx, h] of headerLower.entries()) {
        if (possibleNames.some((name) => h === name || h.includes(name))) return idx;
      }
      return -1;
    };

    const colEmail = detectCol("email", "student email", "email address");
    const colPhone = detectCol("phone", "phone number", "mobile", "contact");
    const colName = detectCol("name", "full name", "student name", "studentname");
    const colSurname = detectCol("surname", "last name", "last name");
    const colFirstName = detectCol("first name", "first name");
    const colCourse = detectCol("course", "class", "class name");
    const colIntake = detectCol("intake", "year", "registration year");
    const colTotalFee = detectCol("total fee", "fee", "fees");
    const colPaidAmount = detectCol("paid amount", "amount paid", "payments");

    // Build column mapping from detected columns
    if (colEmail >= 0) columnMap["email"] = headers[colEmail];
    if (colPhone >= 0) columnMap["phone"] = headers[colPhone];
    if (colName >= 0) columnMap["name"] = headers[colName];
    if (colSurname >= 0) columnMap["surname"] = headers[colSurname];
    if (colFirstName >= 0) columnMap["firstName"] = headers[colFirstName];
    if (colCourse >= 0) columnMap["course"] = headers[colCourse];
    if (colIntake >= 0) columnMap["intake"] = headers[colIntake];
    if (colTotalFee >= 0) columnMap["totalFee"] = headers[colTotalFee];
    if (colPaidAmount >= 0) columnMap["paidAmount"] = headers[colPaidAmount];

    // Load existing students
    const existingStudents: any[] = (await kv.get<any[]>("registrations")) || [];
    const existingByPhone: Map<string, any> = new Map();
    const existingByEmail: Map<string, any> = new Map();

    for (const s of existingStudents) {
      const ph = String(s.phone || "").trim();
      const em = String(s.email || "").trim().toLowerCase();
      if (ph && !existingByPhone.has(ph)) existingByPhone.set(ph, s);
      if (em && !existingByEmail.has(em)) existingByEmail.set(em, s);
    }

    // Import results
    const results: ImportDetail[] = [];
    let imported = 0;
    let skipped = 0;
    let failed = 0;
    const errorMessages: string[] = [];

    // Process each row
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const sheetRow = i + 2; // 1-based, header is row 1
      const detail: ImportDetail = {
        row: sheetRow,
        status: "skipped",
        message: "",
        studentKey: null,
        notes: [],
      };

      // Build a record object from the row values
      const record: any = {};

      // Map columns based on detected headers or columnMap
      const getValue = (mapKey: string) => {
        const colIdx = headerMap[Object.keys(columnMap).find((k) => columnMap[k] === mapKey)];
        if (colIdx !== undefined && colIdx < headers.length) {
          return rows[i][colIdx] || "";
        }
        // Try finding by header name
        const idx = headerLower.indexOf(mapKey.toLowerCase());
        if (idx >= 0 && idx < rows[i].length) {
          return rows[i][idx] || "";
        }
        return "";
      };

      record.firstName = getValue("firstName") || "";
      record.surname = getValue("surname") || "";
      record.name = [record.firstName, record.surname].filter(Boolean).join(" ").trim() || record.name || "";
      record.email = getValue("email").toLowerCase().trim();
      record.phone = getValue("phone").replace(/\D/g, "").trim();
      record.course = getValue("course") || "";
      record.intake = getValue("intake") || "";

      // Validate required fields
      const validationErrors: ValidationError[] = [];

      // Phone must be 11 digits
      if (record.phone && !/^\d{11}$/.test(record.phone)) {
        // Strip leading +234 or 234
        const clean = record.phone.replace(/^\+?234/, "0");
        if (!/^\d{11}$/.test(clean)) {
          validationErrors.push({
            column: "phone",
            message: "Phone number must be exactly 11 digits.",
            value: record.phone,
          });
        }
      }

      // Email format validation
      if (record.email) {
        const emailResult = validateBody(emailSchema, record.email);
        if (!emailResult.ok) {
          validationErrors.push({
            column: "email",
            message: emailResult.error || "Invalid email format.",
            value: record.email,
          });
        }
      }

      // Name must not be empty
      if (!record.name) {
        validationErrors.push({
          column: "name",
          message: "Student name is required.",
          value: record.name,
        });
      }

      // Course must not be empty
      if (!record.course) {
        validationErrors.push({
          column: "course",
          message: "Course is required.",
          value: record.course,
        });
      }

      // If validation fails, mark as failed
      if (validationErrors.length > 0) {
        detail.status = "failed";
        detail.message = validationErrors
          .map((e) => `${e.column}: ${e.message}`)
          .join("; ");
        detail.notes = validationErrors.map((e) => `${e.column}: ${String(e.value)}`);
        failed++;
        errorMessages.push(`Row ${sheetRow}: ${detail.message}`);
        results.push(detail);
        continue;
      }

      // Try to match existing student by phone or email
      let student: any = null;
      let matchedBy = "";

      if (record.phone && existingByPhone.has(record.phone)) {
        student = existingByPhone.get(record.phone)!;
        matchedBy = "phone";
      } else if (record.email && existingByEmail.has(record.email)) {
        student = existingByEmail.get(record.email)!;
        matchedBy = "email";
      }

      if (student) {
        // Update existing student
        const oldName = `${student.firstName || ""} ${student.surname || ""}`.trim();

        // Apply updates (only fill in fields that are empty in the record being imported)
        if (!record.firstName || record.firstName === "") record.firstName = student.firstName;
        if (!record.surname || record.surname === "") record.surname = student.surname;
        if (!record.course || record.course === "") record.course = student.course;
        if (!record.intake || record.intake === "") record.intake = student.intake;
        if (!record.email || record.email === "") record.email = student.email;
        if (!record.phone || record.phone === "") record.phone = student.phone;

        record.totalFee = student.totalFee !== undefined ? student.totalFee : (record.totalFee ? Number(record.totalFee) : 0);
        record.paidAmount = student.paidAmount !== undefined ? student.paidAmount : (record.paidAmount ? Number(record.paidAmount) : 0);
        record.updatedAt = new Date().toISOString();

        await setStudent(student.id, record);
        imported++;
        detail.status = "imported";
        detail.message = `Updated existing student via ${matchedBy}: ${record.name}`;
        detail.studentKey = student.id;
        detail.notes = [`Field(s) updated from import file. Previous name: ${oldName}`];
        results.push(detail);
      } else {
        // Create new student
        // Generate a permanent student ID
        const newId = `LIA-${record.intake || "2026"}-${String(Date.now()).slice(-5)}${Math.random().toString(36).slice(2, 4).toUpperCase()}`;

        const now = new Date().toISOString();
        const newStudent: any = {
          id: newId,
          regId: record.regId || newId.slice(4),
          firstName: record.firstName,
          surname: record.surname,
          name: record.name,
          course: record.course,
          track: record.track || "",
          intake: record.intake || "2026",
          phone: record.phone,
          email: record.email,
          totalFee: record.totalFee ? Number(record.totalFee) : 0,
          paidAmount: record.paidAmount ? Number(record.paidAmount) : 0,
          payments: [],
          scores: {},
          attendance: 0,
          locked: false,
          createdAt: now,
          updatedAt: now,
        };

        await setStudent(newId, newStudent);
        imported++;
        detail.status = "imported";
        detail.message = `Created new student: ${record.name}`;
        detail.studentKey = newId;
        detail.notes = ["New student record created from import file."];
        results.push(detail);
      }

      skipped++;
    }

    // Log the import operation
    await logEvent(
      "import",
      `Student import: ${imported} created/updated, ${failed} failed, ${skipped} total rows processed`,
      "staff"
    );

    // Return results
    const totalErrors = errorMessages.length;
    return NextResponse.json({
      ok: true,
      result: {
        totalRows: rows.length,
        imported,
        failed,
        skipped,
        details: results,
        errors: totalErrors > 0 ? errorMessages : [],
      },
    });
  } catch (e: any) {
    console.error("Import error:", e);
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}