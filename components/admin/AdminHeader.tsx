"use client";

import Logo from "@/components/brand/Logo";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  QrCode,
  Layers,
  LogOut,
  ExternalLink,
  RefreshCw,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

interface AdminHeaderProps {
  autoRefresh?: boolean;
  onToggleAutoRefresh?: () => void;
  onRefreshNow?: () => void;
  isRefreshing?: boolean;
}

export default function AdminHeader({
  autoRefresh = false,
  onToggleAutoRefresh,
  onRefreshNow,
  isRefreshing = false,
}: AdminHeaderProps) {
  const pathname = usePathname();
  const router = useRouter();

  const handleLogout = async () => {
    try {
      await fetch("/api/admin/logout", { method: "POST" });
      toast.success("تم تسجيل الخروج بنجاح");
      router.push("/admin/login");
      router.refresh();
    } catch {
      router.push("/admin/login");
    }
  };

  const navLinks = [
    { href: "/admin", label: "النتائج والإحصائيات", icon: BarChart3 },
    { href: "/admin/workshops", label: "إدارة الورش", icon: Layers },
    { href: "/admin/qr", label: "رمز الـ QR", icon: QrCode },
  ];

  return (
    <header className="sticky top-0 z-40 w-full glass-panel border-b border-slate-200 dark:border-dark-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        {/* Brand Logo & Portal Title */}
        <div className="flex items-center gap-4">
          <Link href="/admin" className="flex items-center gap-2.5">
            <Logo size="sm" showText={false} />
            <div className="flex flex-col">
              <span className="font-extrabold text-sm sm:text-base leading-tight text-slate-900 dark:text-white">
                {process.env.NEXT_PUBLIC_CLUB_NAME || "Elite Code"}
              </span>
              <span className="text-[11px] text-brand-600 dark:text-brand-400 font-semibold">
                لوحة تحكم الإدارة
              </span>
            </div>
          </Link>

          {/* Navigation Links */}
          <nav className="hidden md:flex items-center gap-1 ms-6 border-s border-slate-200 dark:border-dark-border ps-6">
            {navLinks.map((link) => {
              const Icon = link.icon;
              const isActive = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={cn(
                    "flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs sm:text-sm font-semibold transition-colors",
                    isActive
                      ? "bg-brand-500/10 text-brand-600 dark:text-brand-400 border border-brand-500/20"
                      : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-dark-surface"
                  )}
                >
                  <Icon className="w-4 h-4" />
                  <span>{link.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-2 sm:gap-3">
          {onRefreshNow && (
            <button
              onClick={onRefreshNow}
              disabled={isRefreshing}
              className="p-2 rounded-xl text-slate-600 hover:text-brand-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:text-brand-400 dark:hover:bg-dark-surface transition"
              title="تحديث البيانات الآن"
            >
              <RefreshCw className={cn("w-4 h-4", isRefreshing && "animate-spin text-brand-600")} />
            </button>
          )}

          {onToggleAutoRefresh && (
            <button
              onClick={onToggleAutoRefresh}
              className={cn(
                "hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold border transition",
                autoRefresh
                  ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/30"
                  : "bg-slate-100 text-slate-500 border-slate-200 dark:bg-dark-surface dark:border-dark-border"
              )}
            >
              <span className={cn("w-2 h-2 rounded-full", autoRefresh ? "bg-emerald-500 animate-pulse" : "bg-slate-400")} />
              <span>تحديث تلقائي (10ث)</span>
            </button>
          )}

          <Link
            href="/"
            target="_blank"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-dark-surface dark:hover:bg-dark-border text-slate-700 dark:text-slate-300 transition"
            title="معاينة صفحة التصويت للزوار"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">معاينة صفحة التصويت</span>
          </Link>

          <button
            onClick={handleLogout}
            className="p-2 rounded-xl text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition"
            title="تسجيل الخروج"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Mobile nav bar */}
      <div className="flex md:hidden items-center justify-around border-t border-slate-200 dark:border-dark-border py-2 px-2 bg-slate-50/50 dark:bg-dark-surface/50">
        {navLinks.map((link) => {
          const Icon = link.icon;
          const isActive = pathname === link.href;
          return (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                "flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-semibold transition",
                isActive
                  ? "bg-brand-500/15 text-brand-600 dark:text-brand-400"
                  : "text-slate-500 dark:text-slate-400"
              )}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{link.label}</span>
            </Link>
          );
        })}
      </div>
    </header>
  );
}
