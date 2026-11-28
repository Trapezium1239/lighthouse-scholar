import { NextRequest, NextResponse } from "next/server";
import { kv, getStudent, setStudent, deleteStudent, getStudentsByIntake, getStudentsByPhone, setAllStudentsLegacy, getAllStudentsLegacy } from "@/lib/kv";
import { checkAuth, checkStaffAuth, unauthorized } from "@/lib/auth";
import { logEvent } from "@/lib/log";
import { stampSerial } from "@/lib/serial";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  if (!(await checkStaffAuth(request))) return unauthorized();
  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search") || "";
    const status = searchParams.get("status") || "";
    const course = searchParams.get("course") || "";
    const intake = searchParams.get("intake") || "";
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "20");

    const pageNum = Math.max(1, page);
    const pageSize = Math.max(1, limit);
    const skip = (pageNum - 1) * pageSize;

    let studentIds: string[] = [];

    if (intake) {
      studentIds = await getStudentsByIntake(intake);
    } else {
      studentIds = await getAllStudentsLegacy().then((records) =>
        records.map((r: any) => String(r.id || "")).filter(Boolean)
      );
    }

    let filteredIds = studentIds;
    if (course) {
      filteredIds = [];
      for (const id of studentIds) {
        const rec = await getStudent(id);
        if (rec && rec.course === course) {
          filteredIds.push(id);
        }
      }
    } else {
      filteredIds = studentIds;
    }

    if (search) {
      const s = search.toLowerCase();
      filteredIds = filteredIds.filter((id: string) => {
        const rec = getStudent(id);
        return rec &&
          (rec.surname?.toLowerCase().includes(s) ||
            rec.firstName?.toLowerCase().includes(s) ||
            rec.regId?.toLowerCase().includes(s) ||
            (rec.phone && rec.phone.includes(s)) ||
            (rec.email && rec.email.toLowerCase().includes(s)));
      });
    }

    const total = filteredIds.length;
    const start = skip;
    const end = skip + pageSize - 1;
    const pageIds = filteredIds.slice(start, end + 1);

    const students = await Promise.all(pageIds.map((id: string) => getStudent(id)));

    return NextResponse.json({ students, total });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  if (!(await checkStaffAuth(request))) return unauthorized();
  try {
    const body = await request.json();
    const now = new Date().toISOString();
    const record: any = {
      id: body.id || Date.now().toString(36) + Math.random().toString(36).slice(2, 9),
      regId: body.regId || "",
      surname: body.surname || "",
      firstName: body.firstName || "",
      name: [body.firstName, body.surname].filter(Boolean).join(" ").trim(),
      track: body.track || "",
      course: body.course || "Basic Class",
      intake: String(body.intake || ""),
      phone: body.phone || "",
      email: body.email || "",
      locked: false,
      submittedAt: now,
      totalFee: Number(body.totalFee) || 0,
      paidAmount: Number(body.paidAmount) || 0,
      payments: [],
      scores: {},
      updatedAt: now,
    };

    if (body.serial) record.serial = String(body.serial).trim();

    await setStudent(record.id, record);

    // Also maintain legacy array for backward compatibility
    const legacyAll = await getAllStudentsLegacy() || [];
    const alreadyExists = legacyAll.some((r: any) => String(r.id || "") === String(record.id));
    if (!alreadyExists) legacyAll.push(record);
    await setAllStudentsLegacy(legacyAll);

    await logEvent("students", `Added student ${record.firstName} ${record.surname}`.trim(), "staff");
    return NextResponse.json({ ok: true, student: record, sharedPhone: false });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  if (!(await checkStaffAuth(request))) return unauthorized();
  const id = request.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });
  try {
    await deleteStudent(id);
    await logEvent("students", `Deleted student record ${id}`, "staff");
    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  if (!(await checkStaffAuth(request))) return unauthorized();
  const isAdmin = checkAuth(request);
  try {
    const body = await request.json();
    const { id, ...updates } = body;
    if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

    let student = await getStudent(id);
    if (!student) {
      return NextResponse.json({ error: "Student not found" }, { status: 404 });
    }

    const allowedFields = [
      "surname", "firstName", "track", "course", "intake", "email",
      "address", "gender", "dob", "guardiansName", "guardiansPhone",
      "locked", "totalFee", "paidAmount", "fee", "serial"
    ];
    if (isAdmin) allowedFields.push("phone");

    for (const field of allowedFields) {
      if (updates[field] !== undefined) {
        student[field] = updates[field];
      }
    }

    if (updates.firstName !== undefined || updates.surname !== undefined) {
      student.name = [student.firstName, student.surname].filter(Boolean).join(" ").trim();
    }

    if (String(student.phone || "").trim() || student.serial) {
      await stampSerial(student);
    }

    student.updatedAt = new Date().toISOString();

    await setStudent(id, student);

    // Also update legacy array
    const legacyAll = await getAllStudentsLegacy() || [];
    const legacyIdx = legacyAll.findIndex((r: any) => String(r.id || "") === String(id));
    if (legacyIdx >= 0) {
      if (updates.scores !== undefined) legacyAll[legacyIdx].scores = updates.scores;
      if (updates.paidAmount !== undefined) legacyAll[legacyIdx].paidAmount = Number(updates.paidAmount);
      if (updates.totalFee !== undefined) legacyAll[legacyIdx].totalFee = Number(updates.totalFee);
    }

    await setAllStudentsLegacy(legacyAll);

    await logEvent("students", `Edited student ${student.firstName} ${student.surname || ""}`.trim(), "staff");
    return NextResponse.json({ ok: true, student, canEditPhone: isAdmin });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}