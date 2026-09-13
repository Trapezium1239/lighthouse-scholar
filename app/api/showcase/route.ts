import { NextResponse } from "next/server";
import { kv } from "@/lib/kv";
import type { ShowcaseItem } from "@/types";

export const dynamic = "force-dynamic";

/** Public list of showcase items (student work gallery). */
export async function GET() {
  try {
    const items = (await kv.get<ShowcaseItem[]>("showcase_items")) || [];
    return NextResponse.json({ items });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
