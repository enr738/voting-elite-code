import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { ADMIN_COOKIE_NAME, verifyAdminToken } from "@/lib/admin-auth";
import { dataService } from "@/lib/data-service";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const token = cookies().get(ADMIN_COOKIE_NAME)?.value;
    if (!verifyAdminToken(token)) {
      return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
    }

    const body = await req.json().catch(() => null);
    if (!body?.orderedIds || !Array.isArray(body.orderedIds)) {
      return NextResponse.json(
        { error: "BAD_REQUEST", message: "orderedIds array is required." },
        { status: 400 }
      );
    }

    const workshops = await dataService.reorderWorkshops(body.orderedIds);
    return NextResponse.json({ success: true, workshops });
  } catch (error) {
    console.error("[API admin/reorder] Error:", error);
    return NextResponse.json(
      { error: "SERVER_ERROR", message: "Failed to reorder workshops." },
      { status: 500 }
    );
  }
}
