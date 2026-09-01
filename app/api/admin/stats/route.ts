import { NextRequest, NextResponse } from "next/server";
import { kv } from "@/lib/kv";
import { checkAuth, unauthorized } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  if (!checkAuth(request)) return unauthorized();
  try {
    // Get counts from various sources
    const [registrations, codes, tutorMaterials, alerts] = await Promise.all([
      kv.get<any[]>("registrations").catch(() => []),
      kv.get<any[]>("unlock_codes").catch(() => []),
      kv.get<any[]>("tutor_materials").catch(() => []),
      kv.get<any>("global_alert").catch(() => null),
    ]);

    const now = Date.now();
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
    const monthAgo = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000);

    const regs = (registrations || []) as any[];
    const todayCount = regs.filter((r: any) => new Date(r.submittedAt || r.timestamp).getTime() >= today.getTime()).length;
    const weekCount = regs.filter((r: any) => new Date(r.submittedAt || r.timestamp).getTime() >= weekAgo.getTime()).length;
    const monthCount = regs.filter((r: any) => new Date(r.submittedAt || r.timestamp).getTime() >= monthAgo.getTime()).length;

    const codeList = (codes || []) as any[];
    const unusedCodes = codeList.filter((c: any) => !c.Used && (!c.ExpiresAt || new Date(c.ExpiresAt).getTime() > Date.now())).length;

    const tutorList = (tutorMaterials || []) as any[];
    const pendingTutors = tutorList.filter((t: any) => t.Status === "Pending").length;

    const alert = await kv.get<any>("global_alert").catch(() => ({ active: false }));

    return Response.json({
      stats: {
        today: todayCount,
        week: weekCount,
        month: monthCount,
        unusedCodes,
        pendingTutors,
        activeAlert: true, // simplified
      },
      recent: [], // would come from a recent activity log
    });
  } catch (e: any) {
    return Response.json({ error: e.message }, { status: 500 });
  }
}