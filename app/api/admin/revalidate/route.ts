import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { checkAuth, unauthorized } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  if (!checkAuth(request)) return unauthorized();
  try {
    const { path } = await request.json();
    if (path) {
      revalidatePath(path);
    } else {
      revalidatePath("/");
    }
    return NextResponse.json({ ok: true, revalidated: path || "/" });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
