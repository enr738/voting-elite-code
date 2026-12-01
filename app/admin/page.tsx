"use client";

import { useState, useEffect, useCallback } from "react";
import AdminHeader from "@/components/admin/AdminHeader";
import StatCard from "@/components/admin/StatCard";
import VoteCharts from "@/components/admin/VoteCharts";
import WorkshopTable from "@/components/admin/WorkshopTable";
import SuspiciousVotesPanel from "@/components/admin/SuspiciousVotesPanel";
import ConfirmModal from "@/components/admin/ConfirmModal";
import { AdminStats } from "@/lib/types";
import { toast } from "sonner";
import Link from "next/link";
import {
  Vote,
  Layers,
  Power,
  Trophy,
  Download,
  RotateCcw,
  QrCode,
  Sparkles,
  ExternalLink,
} from "lucide-react";
import { cn } from "@/lib/utils";

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(true);

  // Modals state
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [isTogglingVoting, setIsTogglingVoting] = useState(false);

  // Fetch stats from API
  const fetchStats = useCallback(async (silent = false) => {
    if (!silent) setIsRefreshing(true);
    try {
      const res = await fetch("/api/admin/stats", { cache: "no-store" });
      if (res.status === 401) {
        window.location.href = "/admin/login";
        return;
      }
      if (res.ok) {
        const data = await res.json();
        setStats(data.stats);
      } else {
        if (!silent) toast.error("فشل تحديث البيانات");
      }
    } catch {
      if (!silent) toast.error("حدث خطأ أثناء جلب البيانات");
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  // Initial load
  useEffect(() => {
    fetchStats(false);
  }, [fetchStats]);

  // Auto-refresh interval (10s to respect Apps Script execution quotas)
  useEffect(() => {
    if (!autoRefresh) return;
    const interval = setInterval(() => {
      fetchStats(true);
    }, 10000);
    return () => clearInterval(interval);
  }, [autoRefresh, fetchStats]);

  // Toggle voting open / closed
  const handleToggleVoting = async () => {
    if (!stats) return;
    setIsTogglingVoting(true);
    try {
      const nextState = !stats.votingOpen;
      const res = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ voting_open: nextState }),
      });

      if (!res.ok) {
        toast.error("فشل تغيير حالة التصويت");
        return;
      }

      setStats({ ...stats, votingOpen: nextState });
      toast.success(
        nextState
          ? "تم فتح باب التصويت بنجاح"
          : "تم إغلاق باب التصويت أمام الزوار"
      );
    } catch {
      toast.error("حدث خطأ أثناء تحديث الإعدادات");
    } finally {
      setIsTogglingVoting(false);
    }
  };

  // Reset all votes
  const handleResetVotes = async () => {
    setIsResetting(true);
    try {
      const res = await fetch("/api/admin/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirm: true }),
      });

      if (!res.ok) {
        toast.error("فشل تصفير الأصوات");
        return;
      }

      toast.success("تم مسح وتصفير كافة الأصوات بنجاح");
      setIsResetModalOpen(false);
      fetchStats(false);
    } catch {
      toast.error("حدث خطأ أثناء تصفير الأصوات");
    } finally {
      setIsResetting(false);
    }
  };

  // Export CSV
  const handleExportCSV = () => {
    window.location.href = "/api/admin/export";
  };

  if (isLoading || !stats) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-dark-bg">
        <AdminHeader />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 flex flex-col items-center">
          <div className="w-16 h-16 rounded-2xl bg-slate-200 dark:bg-dark-surface animate-pulse mb-6" />
          <div className="w-64 h-8 rounded-xl bg-slate-200 dark:bg-dark-surface animate-pulse mb-8" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 w-full mb-8">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="h-32 rounded-3xl bg-slate-200 dark:bg-dark-surface animate-pulse"
              />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-dark-bg pb-16">
      <AdminHeader
        autoRefresh={autoRefresh}
        onToggleAutoRefresh={() => setAutoRefresh(!autoRefresh)}
        onRefreshNow={() => fetchStats(false)}
        isRefreshing={isRefreshing}
      />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 space-y-8">
        {/* Top Control & Action Bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-5 rounded-3xl glass-card border border-slate-200 dark:border-dark-border">
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white leading-tight">
              {stats.eventName}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              النادي المنظم: {stats.clubName} • متابعة حية لنتائج التصويت
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Open / Close voting toggle */}
            <button
              onClick={handleToggleVoting}
              disabled={isTogglingVoting}
              className={cn(
                "flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition shadow-sm",
                stats.votingOpen
                  ? "bg-rose-500 text-white hover:bg-rose-600"
                  : "bg-emerald-500 text-white hover:bg-emerald-600"
              )}
            >
              <Power className="w-4 h-4" />
              <span>{stats.votingOpen ? "إغلاق التصويت" : "فتح التصويت"}</span>
            </button>

            {/* Export CSV */}
            <button
              onClick={handleExportCSV}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-white dark:bg-dark-surface hover:bg-slate-100 dark:hover:bg-dark-border text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-dark-border transition shadow-sm"
            >
              <Download className="w-4 h-4" />
              <span>تصدير Excel / CSV</span>
            </button>

            {/* QR Code Page link */}
            <Link
              href="/admin/qr"
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-brand-500/10 text-brand-600 dark:text-brand-400 border border-brand-500/20 hover:bg-brand-500/20 transition shadow-sm"
            >
              <QrCode className="w-4 h-4" />
              <span>رمز الـ QR</span>
            </Link>

            {/* Reset Votes button */}
            <button
              onClick={() => setIsResetModalOpen(true)}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 border border-rose-200 dark:border-rose-900/40 transition"
              title="تصفير كافة الأصوات"
            >
              <RotateCcw className="w-4 h-4" />
              <span>تصفير الأصوات</span>
            </button>
          </div>
        </div>

        {/* 4 Analytics Stat Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            title="إجمالي الأصوات المسجلة"
            value={stats.totalVotes}
            subtitle="أصوات حقيقية ومحققة"
            icon={Vote}
            color="from-brand-600 to-indigo-700"
          />

          <StatCard
            title="حالة باب التصويت"
            value={stats.votingOpen ? "مفتوح الآن" : "مغلق"}
            subtitle={stats.votingOpen ? "يستقبل أصوات الزوار" : "لا يمكن التصويت"}
            icon={Power}
            color={stats.votingOpen ? "from-emerald-500 to-teal-700" : "from-rose-500 to-red-700"}
            badge={{
              text: stats.votingOpen ? "نشط" : "متوقف",
              variant: stats.votingOpen ? "success" : "danger",
            }}
          />

          <StatCard
            title="الورش المشاركة"
            value={stats.workshops.length}
            subtitle="ورش مؤهلة للتصويت"
            icon={Layers}
            color="from-cyan-500 to-blue-700"
          />

          <StatCard
            title="الورشة المتصدرة حالياً"
            value={stats.winner ? stats.winner.title : "لا يوجد بعد"}
            subtitle={
              stats.winner
                ? `${stats.winner.vote_count} صوت (${stats.winner.percentage}%)`
                : "في انتظار أول تصويت"
            }
            icon={Trophy}
            color="from-amber-500 to-orange-600"
            badge={
              stats.winner
                ? {
                    text: `${stats.winner.percentage}%`,
                    variant: "warning",
                  }
                : undefined
            }
          />
        </div>

        {/* Highlighted Leading Winner Card (if any votes exist) */}
        {stats.winner && (
          <div className="relative p-6 sm:p-8 rounded-3xl glass-card border border-amber-500/30 overflow-hidden shadow-lg bg-gradient-to-r from-amber-500/5 via-brand-500/5 to-transparent">
            <div className="absolute top-0 end-0 p-8 opacity-10 pointer-events-none">
              <Trophy className="w-48 h-48 text-amber-500" />
            </div>

            <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-2xl bg-amber-500/20 text-amber-500 border border-amber-500/30 flex items-center justify-center flex-shrink-0 shadow-md">
                  <Trophy className="w-9 h-9" />
                </div>
                <div>
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black bg-amber-500/20 text-amber-600 dark:text-amber-400 border border-amber-500/30 mb-2">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>الورشة المتصدرة في المعرض حالياً</span>
                  </div>
                  <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
                    {stats.winner.title}
                  </h2>
                  {stats.winner.presenter && (
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                      المقدم: {stats.winner.presenter}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex sm:flex-col items-center sm:items-end justify-between border-t sm:border-t-0 pt-3 sm:pt-0 border-slate-200 dark:border-dark-border">
                <div className="text-2xl sm:text-3xl font-black text-brand-600 dark:text-brand-400">
                  {stats.winner.vote_count}{" "}
                  <span className="text-sm text-slate-400 font-bold">صوت</span>
                </div>
                <div className="text-xs sm:text-sm font-extrabold text-amber-500">
                  {stats.winner.percentage}% من إجمالي الأصوات
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Charts & Standings Table */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <VoteCharts workshops={stats.workshops} totalVotes={stats.totalVotes} />
          <WorkshopTable workshops={stats.workshops} totalVotes={stats.totalVotes} />
        </div>

        {/* Suspicious Votes Audit Panel */}
        <SuspiciousVotesPanel
          groups={stats.suspiciousGroups}
          onVotesDeleted={() => fetchStats(false)}
        />
      </main>

      {/* Reset Confirmation Modal */}
      <ConfirmModal
        isOpen={isResetModalOpen}
        title="هل أنت متأكد تماماً من تصفير الأصوات؟"
        description="هذا الإجراء سيقوم بحذف كافة الأصوات المسجلة في قاعدة البيانات نهائياً. لن تتمكن من استرجاع الأصوات بعد تصفيرها."
        confirmText="نعم، قم بتصفير الأصوات"
        cancelText="إلغاء التراجع"
        variant="danger"
        isLoading={isResetting}
        onConfirm={handleResetVotes}
        onClose={() => setIsResetModalOpen(false)}
      />
    </div>
  );
}
