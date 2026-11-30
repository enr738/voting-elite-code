import { NextResponse } from "next/server";
import { callGateway } from "@/lib/apps-script-client";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const data = await callGateway("stats");
    return NextResponse.json(data);
  } catch (e: any) {
    return NextResponse.json({ error: e?.code || "GATEWAY_UNAVAILABLE" }, { status: 502 });
  }
}
