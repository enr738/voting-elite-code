import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { ADMIN_COOKIE_NAME, verifyAdminToken } from "@/lib/admin-auth";
import { dataService } from "@/lib/data-service";

export const dynamic = "force-dynamic";

export async function PUT(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const token = cookies().get(ADMIN_COOKIE_NAME)?.value;
    if (!verifyAdminToken(token)) {
      return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
    }

    const body = await req.json().catch(() => null);
    if (!body) {
      return NextResponse.json(
        { error: "BAD_REQUEST", message: "Body is required." },
        { status: 400 }
      );
    }

    const updated = await dataService.updateWorkshop(params.id, body);
    return NextResponse.json({ success: true, workshop: updated });
  } catch (error) {
    console.error("[API admin/workshops/[id] PUT] Error:", error);
    return NextResponse.json(
      { error: "SERVER_ERROR", message: "Failed to update workshop." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const token = cookies().get(ADMIN_COOKIE_NAME)?.value;
    if (!verifyAdminToken(token)) {
      return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
    }

    await dataService.deleteWorkshop(params.id);
    return NextResponse.json({ success: true, message: "Workshop deleted." });
  } catch (error) {
    console.error("[API admin/workshops/[id] DELETE] Error:", error);
    return NextResponse.json(
      { error: "SERVER_ERROR", message: "Failed to delete workshop." },
      { status: 500 }
    );
  }
}
