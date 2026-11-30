import type { Metadata } from "next";
import { Cairo } from "next/font/google";
import { Toaster } from "sonner";
import "./globals.css";

const cairo = Cairo({ subsets: ["arabic", "latin"], variable: "--font-cairo" });

const club = process.env.NEXT_PUBLIC_CLUB_NAME || "Elite Code";
const event = process.env.NEXT_PUBLIC_EVENT_NAME || "معرض الورش التقنية - تصويت أفضل ورشة";

export const metadata: Metadata = {
  title: `${event} | ${club}`,
  description: `صوّت لأفضل ورشة عمل في ${club}`,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl" className="dark">
      <body className={`${cairo.variable} font-sans`}>
        {children}
        <Toaster position="top-center" richColors theme="dark" />
      </body>
    </html>
  );
}
