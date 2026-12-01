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
    if (!body?.device_hash) {
      return NextResponse.json(
        { error: "BAD_REQUEST", message: "device_hash is required." },
        { status: 400 }
      );
    }

    const count = await dataService.deleteVotesByDeviceHash(body.device_hash);
    return NextResponse.json({ success: true, deletedCount: count });
  } catch (error) {
    console.error("[API admin/suspicious/delete] Error:", error);
    return NextResponse.json(
      { error: "SERVER_ERROR", message: "Failed to delete votes." },
      { status: 500 }
    );
  }
}
