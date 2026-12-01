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
    if (typeof body?.voting_open !== "boolean") {
      return NextResponse.json(
        { error: "BAD_REQUEST", message: "voting_open boolean is required." },
        { status: 400 }
      );
    }

    const updated = await dataService.setVotingOpen(body.voting_open);
    return NextResponse.json({ success: true, votingOpen: updated });
  } catch (error) {
    console.error("[API admin/settings] Error:", error);
    return NextResponse.json(
      { error: "SERVER_ERROR", message: "Failed to update settings." },
      { status: 500 }
    );
  }
}
