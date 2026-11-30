import { callGateway } from "@/lib/apps-script-client";

export const dynamic = "force-dynamic";

const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;

export async function GET() {
  try {
    const data = await callGateway("stats");
    const rows = [["الترتيب", "الورشة", "Workshop", "المقدم", "الأصوات"]];
    (data.results || []).forEach((r: any, i: number) => rows.push([i + 1, r.title_ar, r.title_en, r.presenter, r.votes]));
    const csv = "﻿" + rows.map((r) => r.map(esc).join(",")).join("\r\n");
    return new Response(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="voting-results.csv"',
      },
    });
  } catch {
    return new Response("Gateway unavailable", { status: 502 });
  }
}
