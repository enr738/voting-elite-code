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
    if (!body?.confirm) {
      return NextResponse.json(
        { error: "CONFIRMATION_REQUIRED", message: "Explicit confirmation is required." },
        { status: 400 }
      );
    }

    await dataService.resetAllVotes();
    return NextResponse.json({ success: true, message: "All votes reset successfully." });
  } catch (error) {
    console.error("[API admin/reset] Error:", error);
    return NextResponse.json(
      { error: "SERVER_ERROR", message: "Failed to reset votes." },
      { status: 500 }
    );
  }
}
