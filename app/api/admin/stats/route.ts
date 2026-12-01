import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { ADMIN_COOKIE_NAME, verifyAdminToken } from "@/lib/admin-auth";
import { dataService } from "@/lib/data-service";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const token = cookies().get(ADMIN_COOKIE_NAME)?.value;
    if (!verifyAdminToken(token)) {
      return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
    }

    const stats = await dataService.getAdminStats();
    return NextResponse.json({ stats });
  } catch (error) {
    console.error("[API admin/stats] Error:", error);
    return NextResponse.json(
      { error: "SERVER_ERROR", message: "Failed to load stats." },
      { status: 500 }
    );
  }
}
