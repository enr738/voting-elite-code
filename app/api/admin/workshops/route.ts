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

    const workshops = await dataService.getWorkshops();
    return NextResponse.json({ workshops });
  } catch (error) {
    console.error("[API admin/workshops GET] Error:", error);
    return NextResponse.json(
      { error: "SERVER_ERROR", message: "Failed to fetch workshops." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const token = cookies().get(ADMIN_COOKIE_NAME)?.value;
    if (!verifyAdminToken(token)) {
      return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
    }

    const body = await req.json().catch(() => null);
    if (!body?.title) {
      return NextResponse.json(
        { error: "BAD_REQUEST", message: "Workshop title is required." },
        { status: 400 }
      );
    }

    const currentWorkshops = await dataService.getWorkshops();
    const nextPosition = currentWorkshops.length + 1;

    const newWorkshop = await dataService.addWorkshop({
      title: body.title,
      title_en: body.title_en || null,
      description: body.description || null,
      presenter: body.presenter || null,
      image_url: body.image_url || null,
      icon: body.icon || "Sparkles",
      color: body.color || "from-purple-500 to-indigo-600",
      position: body.position || nextPosition,
    });

    return NextResponse.json({ success: true, workshop: newWorkshop });
  } catch (error) {
    console.error("[API admin/workshops POST] Error:", error);
    return NextResponse.json(
      { error: "SERVER_ERROR", message: "Failed to add workshop." },
      { status: 500 }
    );
  }
}
