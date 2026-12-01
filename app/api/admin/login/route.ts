import { NextRequest, NextResponse } from "next/server";
import {
  verifyAdminPassword,
  createAdminToken,
  ADMIN_COOKIE_NAME,
} from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    const password = body?.password;

    if (!password || !verifyAdminPassword(password)) {
      return NextResponse.json(
        { error: "INVALID_PASSWORD", message: "Incorrect password." },
        { status: 401 }
      );
    }

    const token = createAdminToken(72); // 72 hours
    const response = NextResponse.json({ success: true });

    response.cookies.set({
      name: ADMIN_COOKIE_NAME,
      value: token,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 72 * 60 * 60,
      path: "/",
    });

    return response;
  } catch (error) {
    console.error("[API admin/login] Error:", error);
    return NextResponse.json(
      { error: "SERVER_ERROR", message: "Failed to sign in." },
      { status: 500 }
    );
  }
}
