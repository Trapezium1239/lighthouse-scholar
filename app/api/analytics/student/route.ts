import { NextRequest, NextResponse } from "next/server";
import { kv } from "@/lib/kv";
import { checkStaffAuth, unauthorized } from "@/lib/auth";

export const dynamic = "force-dynamic";

/** GET — student performance analytics (admin only). */
export async function GET(request: NextRequest) {
  if (!(await checkStaffAuth(request))) return unauthorized();
  try {
    const { searchParams } = new URL(request.url);
    const studentId = searchParams.get("studentId") || "";
    const course = searchParams.get("course") || "";
    const intake = searchParams.get("intake") || "";

    const allStudents = (await kv.get<any[]>("registrations")) || [];

    // Find the target student
    let student = allStudents.find((s: any) => s.id === studentId);
    if (!student && studentId) {
      // Try by phone
      student = allStudents.find((s: any) => String(s?.phone || "") === studentId);
    }
    if (!student) {
      return NextResponse.json({ error: "Student not found" }, { status: 404 });
    }

    // Build analytics from available data
    const simpleScores = (await kv.get<Record<string, any>>("simple-scores")) || {};
    const studentKey = student.id || "";
    const studentScoreEntry = simpleScores[studentKey] || {};

    // Attendance from weekly-attendance
    const weeklyAtt = (await kv.get<Record<string, Record<string, Record<string, string>>>>("weekly-attendance")) || {};
    let attendanceRecords: any[] = [];
    for (const week of Object.values(weeklyAtt)) {
      for (const [day, dayEntries] of Object.entries(week)) {
        for (const [studPhone, value] of Object.entries(dayEntries)) {
          if (studPhone === student.phone || studPhone === studentId) {
            attendanceRecords.push({ week, day, present: value === "1" });
          }
        }
      }
    }

    // Calculate attendance percentage
    const totalDays = attendanceRecords.length;
    const presentDays = attendanceRecords.filter((r) => r.present).length;
    const attendancePct = totalDays > 0 ? Math.round((presentDays / totalDays) * 100) : "—";

    // Score summary
    const subjects: any[] = [];
    if (studentScoreEntry.subjects) {
      for (const [subjName, subjData] of Object.entries(studentScoreEntry.subjects)) {
        if (subjData && typeof subjData === "object") {
          const total = subjData.total !== undefined ? subjData.total : 0;
          subjects.push({
            name: subjName,
            earned: total,
            max: 100,
            percentage: Math.round((total / 100) * 100),
          });
        }
      }
    }

    // Payment summary
    const payments = await kv.getStudentPayments(studentId || "");
    const totalPaid = payments.reduce((sum: number, p: any) => sum + p.amount, 0);
    const totalFee = Number(student.totalFee ?? student.fee ?? 0);
    const outstanding = Math.max(0, totalFee - totalPaid);

    // Typing game stats (if available)
    let wpm = "—";
    let accuracy = "—";
    try {
      const typingSpeed = student.typingSpeed;
      const typingAccuracy = student.typingAccuracy;
      if (typingSpeed) wpm = `${typingSpeed} WPM`;
      if (typingAccuracy !== undefined) accuracy = `${typingAccuracy}%`;
    } catch {}

    return NextResponse.json({
      student: {
        id: student.id || "",
        name: `${student.firstName || ""} ${student.surname || ""}`.trim() || student.name || "Student",
        course: student.course || student.track || "",
        intake: student.intake || "",
      },
      analytics: {
        attendance: {
          percentage: attendancePct,
          totalDays,
          presentDays,
        },
        subjects,
        payments: {
          totalPaid,
          totalFee,
          outstanding,
        },
        typing: {
          wpm,
          accuracy,
        },
      },
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

/** GET — class performance summary (admin only). */
export async function GET_CLASS_SUMMARY(request: NextRequest) {
  if (!(await checkStaffAuth(request))) return unauthorized();
  try {
    const { searchParams } = new URL(request.url);
    const course = searchParams.get("course") || "";
    const intake = searchParams.get("intake") || "";

    const allStudents = (await kv.get<any[]>("registrations")) || [];
    const simpleScores = (await kv.get<Record<string, any>>("simple-scores")) || {};
    const weeklyAtt = (await kv.get<Record<string, Record<string, Record<string, string>>>>("weekly-attendance")) || {};

    // Filter students by course/intake
    let filtered = allStudents;
    if (course) {
      filtered = filtered.filter((s: any) => s.course === course || s.track === course);
    }
    if (intake) {
      filtered = filtered.filter((s: any) => s.intake === intake);
    }

    // Calculate class averages
    const studentResults = await Promise.all(
      filtered.map(async (s: any) => {
        const key = s.id || "";
        const scoreEntry = simpleScores[key] || {};
        const attendancePct = calculateStudentAttendance(s.phone || "", weeklyAtt);

        const totalFee = Number(s.totalFee ?? s.fee ?? 0);
        const payments = await kv.getStudentPayments(key);
        const totalPaid = payments.reduce((sum: number, p: any) => sum + p.amount, 0);
        const outstanding = Math.max(0, totalFee - totalPaid);

        let wpm = "—";
        let accuracy = "—";
        if (s.typingSpeed) wpm = `${s.typingSpeed} WPM`;
        if (s.typingAccuracy !== undefined) accuracy = `${s.typingAccuracy}%`;

        return {
          name: `${s.firstName || ""} ${s.surname || ""}`.trim() || s.name || "Student",
          attendancePct,
          totalPaid,
          totalFee,
          outstanding,
          wpm,
          accuracy,
        };
      })
    );

    const totalStudents = filtered.length;

    return NextResponse.json({
      course: course || "All Courses",
      intake: intake || "All Intakes",
      totalStudents,
      students: studentResults,
      summary: {
        avgAttendance:
          studentResults.reduce((s, r) => {
            const p = typeof r.attendancePct === "number" ? r.attendancePct : 0;
            return s + p;
          }, 0) / totalStudents,
        avgOutstanding: studentResults.reduce((s, r) => s + r.outstanding, 0),
        totalCollected: studentResults.reduce((s, r) => s + (r.totalFee - r.outstanding), 0),
      },
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

/** Helper: calculate attendance percentage for a student. */
function calculateStudentAttendance(
  phone: string,
  weeklyAtt: Record<string, Record<string, Record<string, string>>>
): number {
  let total = 0;
  let present = 0;
  for (const week of Object.values(weeklyAtt)) {
    for (const [day, dayEntries] of Object.entries(week)) {
      for (const [studPhone, value] of Object.entries(dayEntries)) {
        if (studPhone === phone) {
          total++;
          if (value === "1") present++;
        }
      }
    }
  }
  return total > 0 ? Math.round((present / total) * 100) : 0;
}