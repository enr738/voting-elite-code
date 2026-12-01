import type { Metadata, Viewport } from "next";
import { Cairo } from "next/font/google";
import { Toaster } from "sonner";
import "./globals.css";

const cairo = Cairo({
  subsets: ["arabic", "latin"],
  weight: ["300", "400", "500", "600", "700", "800", "900"],
  variable: "--font-cairo",
  display: "swap",
});

const clubName = process.env.NEXT_PUBLIC_CLUB_NAME || "Elite Code";
const eventName =
  process.env.NEXT_PUBLIC_EVENT_NAME || "معرض الورش التقنية - تصويت أفضل ورشة";
const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: `${eventName} | ${clubName}`,
  description: `صوّت الآن لأفضل ورشة تفاعلية في فعالية ${clubName}. شارك برأيك وادعم ورشتك المفضلة!`,
  icons: {
    icon: "/logo.png",
    shortcut: "/logo.png",
    apple: "/logo.png",
  },
  openGraph: {
    title: `${eventName} | ${clubName}`,
    description: `صوّت الآن لأفضل ورشة تفاعلية في فعالية ${clubName}.`,
    images: [
      {
        url: "/logo.png",
        width: 640,
        height: 640,
        alt: `${clubName} Official Logo`,
      },
    ],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: `${eventName} | ${clubName}`,
    description: `صوّت الآن لأفضل ورشة تفاعلية في فعالية ${clubName}.`,
    images: ["/logo.png"],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  themeColor: "#09090b",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ar" dir="rtl" className="dark">
      <body
        className={`${cairo.variable} font-cairo bg-slate-50 text-slate-900 dark:bg-dark-bg dark:text-slate-100 min-h-screen selection:bg-brand-600 selection:text-white antialiased transition-colors duration-200`}
      >
        {children}
        <Toaster
          position="top-center"
          richColors
          closeButton
          toastOptions={{
            style: {
              fontFamily: "var(--font-cairo)",
            },
          }}
        />
      </body>
    </html>
  );
}
