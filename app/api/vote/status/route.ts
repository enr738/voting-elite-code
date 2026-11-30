import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { callGateway } from "@/lib/apps-script-client";

export const dynamic = "force-dynamic";

const UUID_RE = /^[0-9a-f-]{36}$/i;

export async function GET(req: NextRequest) {
  let voterId = req.cookies.get("voter_id")?.value;
  const backup = req.nextUrl.searchParams.get("backup");
  if (!voterId && backup && UUID_RE.test(backup)) voterId = backup;
  if (!voterId) voterId = randomUUID();

  const cookieVoted = req.cookies.get("voted_workshop")?.value || null;

  let body: any;
  try {
    const data = await callGateway("status", { voter_id: voterId });
    body = {
      workshops: data.workshops || [],
      votingOpen: !!data.voting_open,
      votedWorkshop: data.voted_workshop || cookieVoted,
      voterId,
    };
  } catch {
    body = { workshops: [], votingOpen: false, votedWorkshop: cookieVoted, voterId, error: "GATEWAY_UNAVAILABLE" };
  }

  const res = NextResponse.json(body);
  res.cookies.set("voter_id", voterId, { httpOnly: true, secure: true, sameSite: "lax", maxAge: 31536000, path: "/" });
  return res;
}
