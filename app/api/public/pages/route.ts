import { NextResponse } from "next/server";
import { kv } from "@/lib/kv";

export const dynamic = "force-dynamic";

export async function GET() {
  const data = (await kv.get("pages")) as any[] | null;
  const pages = (data || []).filter((p: any) => p.isPublished !== false);
  return NextResponse.json(pages);
}
