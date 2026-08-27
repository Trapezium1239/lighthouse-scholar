import { NextResponse } from "next/server";
import { kv } from "@/lib/kv";
import { PageContent } from "@/types";

export const dynamic = "force-dynamic";

export async function GET() {
  const data = await kv.get<PageContent[]>("pages");
  const pages = (data || []).filter((p: PageContent) => p.isPublished !== false);
  return NextResponse.json(pages);
}
