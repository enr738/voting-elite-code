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

    const stats = await dataService.getAdminStats();

    // Generate CSV content with UTF-8 BOM for Microsoft Excel Arabic support
    const bom = "\uFEFF";
    let csv = bom;

    csv += `تقرير تصويت أفضل ورشة عمل - ${stats.eventName}\n`;
    csv += `النادي المنظم: ${stats.clubName}\n`;
    csv += `تاريخ الاستخراج: ${new Date().toLocaleString("ar-SA")}\n`;
    csv += `إجمالي الأصوات: ${stats.totalVotes}\n`;
    csv += `حالة التصويت: ${stats.votingOpen ? "مفتوح" : "مغلق"}\n\n`;

    csv += "الترتيب,اسم الورشة (عربي),اسم الورشة (إنجليزي),المقدم,عدد الأصوات,النسبة المئوية\n";

    stats.workshops.forEach((w) => {
      const cleanTitle = `"${(w.title || "").replace(/"/g, '""')}"`;
      const cleanTitleEn = `"${(w.title_en || "").replace(/"/g, '""')}"`;
      const cleanPresenter = `"${(w.presenter || "").replace(/"/g, '""')}"`;
      csv += `${w.position},${cleanTitle},${cleanTitleEn},${cleanPresenter},${w.vote_count},${w.percentage}%\n`;
    });

    if (stats.suspiciousGroups.length > 0) {
      csv += "\n\nسجل الأصوات المشبوهة (Shared Device Fingerprints)\n";
      csv += "بصمة الجهاز (Hash),عدد الأصوات,أول ظهور,آخر ظهور,الورش المصوت لها\n";
      stats.suspiciousGroups.forEach((g) => {
        const workshopsList = `"${g.workshop_titles.join(" | ").replace(/"/g, '""')}"`;
        csv += `${g.device_hash},${g.vote_count},${g.first_seen},${g.last_seen},${workshopsList}\n`;
      });
    }

    const dateSlug = new Date().toISOString().split("T")[0];
    const filename = `voting-results-${dateSlug}.csv`;

    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  } catch (error) {
    console.error("[API admin/export] Error:", error);
    return NextResponse.json(
      { error: "SERVER_ERROR", message: "Failed to export CSV." },
      { status: 500 }
    );
  }
}
