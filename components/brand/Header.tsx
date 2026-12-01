"use client";

import { useState, useEffect } from "react";
import Logo from "./Logo";
import { Language } from "@/lib/types";
import { Languages, Moon, Sun, Shield } from "lucide-react";
import Link from "next/link";

interface HeaderProps {
  lang: Language;
  onLanguageChange: (lang: Language) => void;
  showAdminLink?: boolean;
}

export default function Header({
  lang,
  onLanguageChange,
  showAdminLink = true,
}: HeaderProps) {
  const [isDark, setIsDark] = useState(true);

  useEffect(() => {
    // Check initial html class
    const isDarkClass = document.documentElement.classList.contains("dark");
    setIsDark(isDarkClass);
  }, []);

  const toggleTheme = () => {
    const nextDark = !isDark;
    setIsDark(nextDark);
    if (nextDark) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  };

  const toggleLang = () => {
    onLanguageChange(lang === "ar" ? "en" : "ar");
  };

  return (
    <header className="sticky top-0 z-40 w-full glass-panel border-b border-slate-200/80 dark:border-dark-border/80 transition-colors">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        {/* Brand Logo & Club Name */}
        <Link href="/" className="flex items-center gap-2 group">
          <Logo size="sm" showText={true} />
        </Link>

        {/* Action Controls */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Language Switcher */}
          <button
            onClick={toggleLang}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs sm:text-sm font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-dark-surface dark:hover:bg-dark-border text-slate-700 dark:text-slate-200 transition"
            aria-label="Switch Language"
          >
            <Languages className="w-4 h-4 text-brand-600 dark:text-brand-400" />
            <span>{lang === "ar" ? "English" : "العربية"}</span>
          </button>

          {/* Theme Switcher */}
          <button
            onClick={toggleTheme}
            className="p-2 rounded-xl text-slate-600 hover:bg-slate-200 dark:text-slate-300 dark:hover:bg-dark-surface transition"
            aria-label="Toggle Theme"
          >
            {isDark ? (
              <Sun className="w-4 h-4 text-amber-400" />
            ) : (
              <Moon className="w-4 h-4 text-slate-700" />
            )}
          </button>

          {/* Admin Dashboard shortcut */}
          {showAdminLink && (
            <Link
              href="/admin"
              className="p-2 rounded-xl text-slate-500 hover:text-brand-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-brand-400 dark:hover:bg-dark-surface transition"
              title="Admin Portal"
            >
              <Shield className="w-4 h-4" />
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
