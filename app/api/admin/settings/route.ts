import { NextRequest, NextResponse } from "next/server";
import { callGateway } from "@/lib/apps-script-client";

export async function POST(req: NextRequest) {
  const { votingOpen } = await req.json().catch(() => ({}));
  try {
    await callGateway("setVotingOpen", { voting_open: !!votingOpen });
    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return NextResponse.json({ error: e?.code || "GATEWAY_UNAVAILABLE" }, { status: 502 });
  }
}
