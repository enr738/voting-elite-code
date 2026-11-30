import { NextRequest, NextResponse } from "next/server";
import { callGateway } from "@/lib/apps-script-client";
import { rateLimit, getIp, deviceHash } from "@/lib/security";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  if (!rateLimit(getIp(req))) return NextResponse.json({ error: "RATE_LIMITED" }, { status: 429 });

  const voterId = req.cookies.get("voter_id")?.value;
  if (!voterId) return NextResponse.json({ error: "NO_VOTER_ID" }, { status: 400 });

  const already = req.cookies.get("voted_workshop")?.value;
  if (already) return NextResponse.json({ error: "ALREADY_VOTED", workshopId: already }, { status: 409 });

  const { workshopId } = await req.json().catch(() => ({}));
  if (!workshopId || typeof workshopId !== "string") return NextResponse.json({ error: "INVALID_WORKSHOP" }, { status: 400 });

  try {
    await callGateway("vote", { voter_id: voterId, workshop_id: workshopId, device_hash: deviceHash(req) });
  } catch (e: any) {
    const code = e?.code || "GATEWAY_ERROR";
    const status = code === "ALREADY_VOTED" ? 409 : code === "VOTING_CLOSED" ? 403 : 502;
    return NextResponse.json({ error: code }, { status });
  }

  const res = NextResponse.json({ ok: true });
  res.cookies.set("voted_workshop", workshopId, { secure: true, sameSite: "lax", maxAge: 31536000, path: "/" });
  return res;
}
