import { NextRequest, NextResponse } from "next/server";
import { kv } from "@/lib/kv";
import { checkAuth, unauthorized } from "@/lib/auth";

export const dynamic = "force-dynamic";

const DAY = 24 * 60 * 60 * 1000;

export async function GET(request: NextRequest) {
  if (!checkAuth(request)) return unauthorized();
  try {
    const [registrations, codes, tutorMaterials, tutorWhitelist, alert] = await Promise.all([
      kv.get<any[]>("registrations").catch(() => []),
      kv.get<any[]>("unlock_codes").catch(() => []),
      kv.get<any[]>("tutor_materials").catch(() => []),
      kv.get<any[]>("tutors_whitelist").catch(() => []),
      kv.get<any>("global_alert").catch(() => null),
    ]);

    const now = Date.now();
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const weekAgo = new Date(today.getTime() - 7 * DAY);
    const monthAgo = new Date(today.getTime() - 30 * DAY);

    const regs = (registrations || []) as any[];
    const ts = (r: any) => new Date(r?.submittedAt || r?.timestamp).getTime() || 0;

    const todayCount = regs.filter((r: any) => ts(r) >= today.getTime()).length;
    const weekCount = regs.filter((r: any) => ts(r) >= weekAgo.getTime()).length;
    const monthCount = regs.filter((r: any) => ts(r) >= monthAgo.getTime()).length;

    const codeList = (codes || []) as any[];
    const unusedCodes = codeList.filter((c: any) => !c.Used && (!c.ExpiresAt || new Date(c.ExpiresAt).getTime() > now)).length;

    const tutorList = (tutorMaterials || []) as any[];
    const pendingTutors = tutorList.filter((t: any) => t.Status === "Pending").length;

    // Real active alert (was previously hardcoded to true)
    const hasAlert = !!(alert && alert.expiresAt && new Date(alert.expiresAt).getTime() > now && alert.message);

    // ---- Charts for AnalyticsTab (real data, no mocks) ----
    const dayBuckets = (days: number) => {
      const labels: string[] = [];
      const data: number[] = [];
      for (let i = days - 1; i >= 0; i--) {
        const d = new Date(now);
        d.setHours(0, 0, 0, 0);
        d.setDate(d.getDate() - i);
        const next = d.getTime() + DAY;
        const count = regs.filter((r: any) => { const t = ts(r); return t >= d.getTime() && t < next; }).length;
        labels.push(d.toLocaleDateString("en-US", { month: "short", day: "numeric" }));
        data.push(count);
      }
      return { labels, data };
    };

    // 90d view compressed into 13 weekly buckets
    const ninetyDayChart = { labels: [] as string[], data: [] as number[] };
    {
      const start = new Date(now);
      start.setHours(0, 0, 0, 0);
      start.setDate(start.getDate() - 83);
      for (let w = 0; w < 13; w++) {
        const ws = start.getTime() + w * 7 * DAY;
        const count = regs.filter((r: any) => { const t = ts(r); return t >= ws && t < ws + 7 * DAY; }).length;
        ninetyDayChart.labels.push(new Date(ws).toLocaleDateString("en-US", { month: "short", day: "numeric" }));
        ninetyDayChart.data.push(count);
      }
    }

    const used = codeList.filter((c: any) => c.Used).length;
    const expired = codeList.filter((c: any) => !c.Used && c.ExpiresAt && new Date(c.ExpiresAt).getTime() <= now).length;

    const whitelist = (tutorWhitelist || []) as any[];
    const approvedTutors = whitelist.filter((t: any) => t.role === "admin").length;
    const registeredTutors = whitelist.filter((t: any) => t.role !== "admin").length;
    const rejectedTutors = tutorList.filter((t: any) => t.Status === "Rejected").length;

    // Estimated revenue from tracked course fees by track (no payments are stored)
    const priceFor = (r: any): number => {
      const t = `${r?.track || ""} ${r?.course || ""}`.toLowerCase();
      if (t.includes("professional") || t.includes("prof")) return 30000;
      if (t.includes("master")) return 20000;
      return 15000;
    };
    const revenueWeeks: number[] = [];
    for (let w = 0; w < 4; w++) {
      const end = new Date(now - w * 7 * DAY);
      const start = end.getTime() - 6 * DAY;
      const sum = regs.filter((r: any) => { const t = ts(r); return t >= start && t <= end.getTime(); })
        .reduce((acc: number, r: any) => acc + priceFor(r), 0);
      revenueWeeks.push(sum);
    }

    const charts = {
      registrations: {
        "7d": dayBuckets(7),
        "30d": dayBuckets(30),
        "90d": ninetyDayChart,
      },
      revenue: { labels: ["Week 1", "Week 2", "Week 3", "Week 4"], data: revenueWeeks.reverse() },
      codeUsage: { labels: ["Unused", "Used", "Expired"], data: [Math.max(0, codeList.length - used - expired), used, expired] },
      tutors: { labels: ["Approved", "Registered", "Rejected"], data: [approvedTutors, registeredTutors, rejectedTutors] },
    };

    // ---- Recent activity: most recent registrations + active alert ----
    const recent = regs
      .slice()
      .sort((a: any, b: any) => ts(b) - ts(a))
      .slice(0, 10)
      .map((r: any) => ({
        time: r?.submittedAt ? new Date(r.submittedAt).toLocaleString() : "—",
        type: "registration",
        details: `New student ${[r?.firstName, r?.surname].filter(Boolean).join(" ").trim() || r?.regId || r?.id || "?"} registered${r?.course ? ` for ${r.course}` : ""}`,
      }));
    if (hasAlert && alert?.message) {
      recent.unshift({
        time: alert.createdAt ? new Date(alert.createdAt).toLocaleString() : "—",
        type: "alert",
        details: `Alert posted: ${alert.message.slice(0, 80)}${alert.message.length > 80 ? "…" : ""}`,
      });
    }

    return Response.json({
      stats: {
        today: todayCount,
        week: weekCount,
        month: monthCount,
        unusedCodes,
        pendingTutors,
        activeAlert: hasAlert,
      },
      recent: recent.slice(0, 10),
      charts,
    });
  } catch (e: any) {
    return Response.json({ error: e.message }, { status: 500 });
  }
}