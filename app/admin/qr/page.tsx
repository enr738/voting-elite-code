"use client";

import { useState, useRef, useEffect } from "react";
import AdminHeader from "@/components/admin/AdminHeader";
import Logo from "@/components/brand/Logo";
import { QRCodeCanvas } from "qrcode.react";
import {
  Download,
  Printer,
  Maximize2,
  Minimize2,
  Copy,
  Check,
  ExternalLink,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";

export default function AdminQRPage() {
  const [appUrl, setAppUrl] = useState("http://localhost:3000");
  const [copied, setCopied] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const qrRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      setAppUrl(window.location.origin);
    }
  }, []);

  const clubName = process.env.NEXT_PUBLIC_CLUB_NAME || "Elite Code";
  const eventName =
    process.env.NEXT_PUBLIC_EVENT_NAME || "معرض الورش التقنية - تصويت أفضل ورشة";

  // Copy voting URL
  const handleCopy = () => {
    navigator.clipboard.writeText(appUrl);
    setCopied(true);
    toast.success("تم نسخ رابط التصويت للحافظة");
    setTimeout(() => setCopied(false), 2000);
  };

  // Download high-resolution PNG
  const handleDownload = () => {
    const canvas = qrRef.current?.querySelector("canvas");
    if (!canvas) {
      toast.error("لم يتم العثور على رمز QR");
      return;
    }

    // Create a high-res printable poster canvas
    const exportCanvas = document.createElement("canvas");
    const ctx = exportCanvas.getContext("2d");
    if (!ctx) return;

    const width = 1200;
    const height = 1500;
    exportCanvas.width = width;
    exportCanvas.height = height;

    // Background
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, width, height);

    // Decorative top border
    const gradient = ctx.createLinearGradient(0, 0, width, 0);
    gradient.addColorStop(0, "#6a01fc");
    gradient.addColorStop(1, "#4f46e5");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, 24);

    // Title & Event Name
    ctx.fillStyle = "#0f172a";
    ctx.font = "bold 56px Cairo, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(clubName, width / 2, 140);

    ctx.fillStyle = "#6a01fc";
    ctx.font = "bold 38px Cairo, sans-serif";
    ctx.fillText(eventName, width / 2, 210);

    ctx.fillStyle = "#475569";
    ctx.font = "28px Cairo, sans-serif";
    ctx.fillText("امسح الرمز بكاميرا هاتفك وصوّت لورشتك المفضلة", width / 2, 270);

    // Draw the QR canvas scaled up
    const qrSize = 750;
    const qrX = (width - qrSize) / 2;
    const qrY = 340;

    // Soft border around QR
    ctx.strokeStyle = "#e2e8f0";
    ctx.lineWidth = 4;
    ctx.strokeRect(qrX - 20, qrY - 20, qrSize + 40, qrSize + 40);

    ctx.drawImage(canvas, qrX, qrY, qrSize, qrSize);

    // Bottom URL text
    ctx.fillStyle = "#0f172a";
    ctx.font = "bold 30px monospace";
    ctx.fillText(appUrl, width / 2, 1220);

    ctx.fillStyle = "#94a3b8";
    ctx.font = "24px Cairo, sans-serif";
    ctx.fillText("لا يتطلب تسجيل الدخول • صوت واحد لكل زائر", width / 2, 1290);

    // Download file
    const url = exportCanvas.toDataURL("image/png");
    const link = document.createElement("a");
    link.download = `voting-qr-poster-${clubName.toLowerCase().replace(/\s+/g, "-")}.png`;
    link.href = url;
    link.click();

    toast.success("تم تنزيل الرمز بدقة فائقة جاهز للطباعة والبروجكتر!");
  };

  // Fullscreen projector toggle
  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().then(() => setIsFullscreen(true));
    } else {
      document.exitFullscreen().then(() => setIsFullscreen(false));
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-dark-bg pb-16 print:bg-white print:p-0">
      <div className="print:hidden">
        <AdminHeader />
      </div>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 pt-8 space-y-6">
        {/* Controls bar (Hidden during print) */}
        <div className="print:hidden flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-3xl glass-card border border-slate-200 dark:border-dark-border">
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white leading-tight">
              رمز الـ QR المخصص للتصويت
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              مزود بشعار النادي في المنتصف، مهيأ للعرض على شاشات البروجكتر والطباعة كملصق
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleDownload}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-white bg-brand-600 hover:bg-brand-700 shadow-glow transition"
            >
              <Download className="w-4 h-4" />
              <span>تحميل PNG عالي الدقة</span>
            </button>

            <button
              onClick={() => window.print()}
              className="flex items-center gap-1.5 px-3 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-white dark:bg-dark-surface hover:bg-slate-100 dark:hover:bg-dark-border text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-dark-border transition"
            >
              <Printer className="w-4 h-4" />
              <span>طباعة</span>
            </button>

            <button
              onClick={toggleFullscreen}
              className="p-2.5 rounded-xl text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-dark-surface border border-slate-200 dark:border-dark-border transition"
              title="وضع ملء الشاشة للبروجكتر"
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Printable / Display Branded Poster Card */}
        <div
          ref={qrRef}
          className="p-8 sm:p-12 rounded-3xl glass-card border border-slate-200 dark:border-dark-border text-center shadow-xl relative overflow-hidden print:border-none print:shadow-none print:p-0"
        >
          {/* Subtle glow background */}
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-96 h-96 bg-brand-600/10 rounded-full blur-3xl pointer-events-none print:hidden" />

          {/* Club Logo */}
          <div className="mb-4 flex justify-center">
            <Logo size="lg" glow={true} priority={true} />
          </div>

          <span className="text-xs font-bold text-brand-600 dark:text-brand-400 uppercase tracking-widest block mb-1">
            {clubName}
          </span>

          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white leading-tight mb-2">
            {eventName}
          </h2>

          <div className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs sm:text-sm font-extrabold bg-brand-500/10 text-brand-600 dark:text-brand-400 border border-brand-500/20 mb-8">
            <Sparkles className="w-4 h-4" />
            <span>امسح الرمز بكاميرا هاتفك وصوّت لأفضل ورشة</span>
          </div>

          {/* QR Code Container */}
          <div className="inline-block p-6 rounded-3xl bg-white shadow-2xl border-4 border-slate-100 dark:border-dark-border mb-8">
            <QRCodeCanvas
              value={appUrl}
              size={280}
              level="H"
              includeMargin={true}
              imageSettings={{
                src: "/logo.png",
                height: 58,
                width: 58,
                excavate: true,
              }}
            />
          </div>

          {/* URL & Scanning hint */}
          <div className="max-w-md mx-auto space-y-3">
            <div className="flex items-center justify-between gap-2 p-3 rounded-2xl bg-slate-100 dark:bg-dark-surface border border-slate-200 dark:border-dark-border">
              <span className="font-mono text-xs sm:text-sm text-slate-700 dark:text-slate-300 truncate">
                {appUrl}
              </span>
              <button
                onClick={handleCopy}
                className="flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold bg-white dark:bg-dark-card text-brand-600 dark:text-brand-400 shadow-sm border border-slate-200 dark:border-dark-border transition hover:scale-105 print:hidden"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? "تم النسخ" : "نسخ"}</span>
              </button>
            </div>

            <p className="text-xs text-slate-400 dark:text-slate-400">
              بدون أي تسجيل دخول أو بريد إلكتروني • صوت واحد فوري لكل زائر
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
