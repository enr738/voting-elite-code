import { NextRequest, NextResponse } from "next/server";
import { ADMIN_COOKIE_NAME, checkPassword, createAdminToken } from "@/lib/admin-auth";
import { rateLimit, getIp } from "@/lib/security";

export async function POST(req: NextRequest) {
  if (!rateLimit(`login:${getIp(req)}`, 10)) return NextResponse.json({ error: "RATE_LIMITED" }, { status: 429 });
  const { password } = await req.json().catch(() => ({}));
  if (typeof password !== "string" || !checkPassword(password)) {
    return NextResponse.json({ error: "INVALID_PASSWORD" }, { status: 401 });
  }
  const res = NextResponse.json({ ok: true });
  res.cookies.set(ADMIN_COOKIE_NAME, createAdminToken(), { httpOnly: true, secure: true, sameSite: "lax", maxAge: 43200, path: "/" });
  return res;
}
