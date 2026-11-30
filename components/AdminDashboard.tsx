"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Crown, Download, LogOut, Power, QrCode, RefreshCw, Users } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { toast } from "sonner";

type Result = { id: string; title_ar: string; title_en: string; presenter: string; icon: string; votes: number };
type Stats = { results: Result[]; total_votes: number; voting_open: boolean };

export default function AdminDashboard() {
  const router = useRouter();
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState(false);
  const [showQr, setShowQr] = useState(false);
  const [appUrl, setAppUrl] = useState(process.env.NEXT_PUBLIC_APP_URL || "");

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/stats", { cache: "no-store" });
    if (res.status === 401) return router.replace("/admin/login");
    if (!res.ok) return setError(true);
    setError(false);
    setStats(await res.json());
  }, [router]);

  useEffect(() => {
    if (!appUrl) setAppUrl(window.location.origin);
    load();
    const t = setInterval(load, 10_000);
    return () => clearInterval(t);
  }, [load, appUrl]);

  async function toggleVoting() {
    if (!stats) return;
    const res = await fetch("/api/admin/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ votingOpen: !stats.voting_open }),
    });
    if (res.ok) {
      toast.success(stats.voting_open ? "تم إغلاق التصويت" : "تم فتح التصويت");
      load();
    } else toast.error("تعذر تحديث الإعداد");
  }

  async function logout() {
    await fetch("/api/admin/logout", { method: "POST" });
    router.replace("/admin/login");
  }

  const sorted = [...(stats?.results || [])].sort((a, b) => b.votes - a.votes);
  const leader = sorted[0];

  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold">لوحة تحكم التصويت</h1>
        <div className="flex flex-wrap gap-2">
          <button onClick={load} className="rounded-xl border border-dark-border px-4 py-2"><RefreshCw className="h-4 w-4" /></button>
          <button onClick={() => setShowQr(true)} className="flex items-center gap-2 rounded-xl border border-dark-border px-4 py-2"><QrCode className="h-4 w-4" /> QR</button>
          <a href="/api/admin/export" className="flex items-center gap-2 rounded-xl border border-dark-border px-4 py-2"><Download className="h-4 w-4" /> CSV</a>
          <button onClick={logout} className="flex items-center gap-2 rounded-xl border border-dark-border px-4 py-2"><LogOut className="h-4 w-4" /> خروج</button>
        </div>
      </div>

      {error && <div className="glass mb-6 border-amber-500/50 p-4 text-amber-300">تعذر الاتصال ببوابة Google Apps Script. تحقق من متغيرات البيئة APPS_SCRIPT_URL و APPS_SCRIPT_SECRET.</div>}

      {stats && (
        <>
          <div className="grid gap-4 md:grid-cols-3">
            <div className="glass p-5">
              <p className="flex items-center gap-2 text-dark-muted"><Users className="h-4 w-4" /> إجمالي الأصوات</p>
              <p className="mt-2 text-4xl font-extrabold">{stats.total_votes}</p>
            </div>
            <div className="glass border-amber-400/40 p-5">
              <p className="flex items-center gap-2 text-amber-300"><Crown className="h-4 w-4" /> الورشة المتصدرة</p>
              <p className="mt-2 text-xl font-bold">{leader && leader.votes > 0 ? `${leader.icon} ${leader.title_ar}` : "—"}</p>
              {leader && leader.votes > 0 && <p className="text-sm text-dark-muted">{leader.votes} صوت</p>}
            </div>
            <div className="glass p-5">
              <p className="text-dark-muted">حالة التصويت</p>
              <p className={`mt-2 text-xl font-bold ${stats.voting_open ? "text-emerald-400" : "text-red-400"}`}>{stats.voting_open ? "مفتوح" : "مغلق"}</p>
              <button onClick={toggleVoting} className="btn-primary mt-3 py-2 text-sm"><Power className="h-4 w-4" /> {stats.voting_open ? "إغلاق التصويت" : "فتح التصويت"}</button>
            </div>
          </div>

          <div className="glass mt-6 h-80 p-4" dir="ltr">
            <ResponsiveContainer>
              <BarChart data={sorted}>
                <CartesianGrid strokeDasharray="3 3" stroke="#272733" />
                <XAxis dataKey="title_ar" stroke="#71717a" fontSize={12} />
                <YAxis allowDecimals={false} stroke="#71717a" />
                <Tooltip contentStyle={{ background: "#181822", border: "1px solid #272733" }} />
                <Bar dataKey="votes" fill="#6a01fc" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="glass mt-6 overflow-hidden">
            <table className="w-full text-right">
              <thead className="bg-dark-surface text-dark-muted"><tr><th className="p-3">#</th><th className="p-3">الورشة</th><th className="p-3">المقدم</th><th className="p-3">الأصوات</th><th className="p-3">النسبة</th></tr></thead>
              <tbody>
                {sorted.map((r, i) => (
                  <tr key={r.id} className="border-t border-dark-border">
                    <td className="p-3">{i + 1}</td>
                    <td className="p-3">{r.icon} {r.title_ar}</td>
                    <td className="p-3 text-dark-muted">{r.presenter}</td>
                    <td className="p-3 font-bold">{r.votes}</td>
                    <td className="p-3">{stats.total_votes ? Math.round((r.votes / stats.total_votes) * 100) : 0}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {showQr && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4" onClick={() => setShowQr(false)}>
          <div className="rounded-3xl bg-white p-8 text-center text-zinc-900" onClick={(e) => e.stopPropagation()}>
            <QRCodeSVG value={appUrl} size={320} fgColor="#220054" level="H" />
            <p className="mt-4 text-2xl font-extrabold">امسح الرمز وصوّت!</p>
            <p className="text-sm text-zinc-500" dir="ltr">{appUrl}</p>
          </div>
        </div>
      )}
    </main>
  );
}
