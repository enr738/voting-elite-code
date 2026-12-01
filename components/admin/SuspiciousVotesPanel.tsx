"use client";

import { useState } from "react";
import { SuspiciousVoteGroup } from "@/lib/types";
import { formatDateTime } from "@/lib/utils";
import { ShieldAlert, Trash2, CheckCircle2, Loader2 } from "lucide-react";
import { toast } from "sonner";

interface SuspiciousVotesPanelProps {
  groups: SuspiciousVoteGroup[];
  onVotesDeleted: () => void;
}

export default function SuspiciousVotesPanel({
  groups,
  onVotesDeleted,
}: SuspiciousVotesPanelProps) {
  const [deletingHash, setDeletingHash] = useState<string | null>(null);

  const handleDelete = async (group: SuspiciousVoteGroup) => {
    if (
      !confirm(
        `هل أنت متأكد من حذف ${group.vote_count} أصوات مرتبطة بالبصمة التقنية (${group.device_hash.substring(0, 8)}...)؟`
      )
    ) {
      return;
    }

    setDeletingHash(group.device_hash);
    try {
      const res = await fetch("/api/admin/suspicious/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ device_hash: group.device_hash }),
      });

      if (!res.ok) {
        toast.error("فشل حذف الأصوات المشبوهة");
        return;
      }

      const data = await res.json();
      toast.success(`تم حذف ${data.deletedCount} أصوات بنجاح`);
      onVotesDeleted();
    } catch {
      toast.error("حدث خطأ أثناء تنفيذ الحذف");
    } finally {
      setDeletingHash(null);
    }
  };

  return (
    <div className="rounded-3xl glass-card border border-rose-500/20 overflow-hidden shadow-sm">
      <div className="p-5 sm:p-6 border-b border-slate-200 dark:border-dark-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-rose-500/10 text-rose-500 border border-rose-500/20 flex items-center justify-center flex-shrink-0">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
              <span>تدقيق الأصوات المشبوهة</span>
              <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-rose-500/10 text-rose-500 border border-rose-500/20">
                {groups.length} بصمات مكررة
              </span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              تجميع الأصوات التي تشترك في نفس البصمة التقنية (IP + المتصفح) للتدقيق والحذف عند الحاجة
            </p>
          </div>
        </div>
      </div>

      {groups.length === 0 ? (
        <div className="p-8 text-center">
          <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 text-emerald-500 mx-auto flex items-center justify-center mb-3">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <h4 className="text-sm font-bold text-slate-800 dark:text-slate-200">
            المنظومة نظيفة تماماً
          </h4>
          <p className="text-xs text-slate-400 mt-1">
            لم يتم رصد أي تكرار أو نشاط تصويت مشبوه من نفس الجهاز حتى الآن.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-start text-xs sm:text-sm">
            <thead>
              <tr className="bg-slate-50 dark:bg-dark-surface/50 border-b border-slate-200 dark:border-dark-border text-slate-500 dark:text-slate-400">
                <th className="py-3 px-4 font-bold text-start">بصمة الجهاز</th>
                <th className="py-3 px-4 font-bold text-start">عدد الأصوات</th>
                <th className="py-3 px-4 font-bold text-start">الورش المصوّت لها</th>
                <th className="py-3 px-4 font-bold text-start">الفترة الزمنية</th>
                <th className="py-3 px-4 font-bold text-start w-28">إجراء</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-dark-border">
              {groups.map((group) => {
                const isDeleting = deletingHash === group.device_hash;
                return (
                  <tr
                    key={group.device_hash}
                    className="hover:bg-rose-500/5 transition"
                  >
                    <td className="py-3 px-4 font-mono text-xs text-slate-600 dark:text-slate-300">
                      {group.device_hash.substring(0, 10)}...{group.device_hash.substring(group.device_hash.length - 6)}
                    </td>
                    <td className="py-3 px-4">
                      <span className="font-extrabold text-rose-500 bg-rose-500/10 px-2.5 py-1 rounded-full border border-rose-500/20 text-xs">
                        {group.vote_count} أصوات
                      </span>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-700 dark:text-slate-300 max-w-xs truncate">
                      {group.workshop_titles.join(" ، ")}
                    </td>
                    <td className="py-3 px-4 text-[11px] text-slate-400">
                      <div>أول: {formatDateTime(group.first_seen, "ar")}</div>
                      <div>آخر: {formatDateTime(group.last_seen, "ar")}</div>
                    </td>
                    <td className="py-3 px-4">
                      <button
                        disabled={isDeleting}
                        onClick={() => handleDelete(group)}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-900/50 transition border border-rose-300 dark:border-rose-900/50"
                      >
                        {isDeleting ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Trash2 className="w-3.5 h-3.5" />
                        )}
                        <span>حذف</span>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
