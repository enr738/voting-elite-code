import Image from "next/image";
import { cn } from "@/lib/utils";

interface LogoProps {
  size?: "sm" | "md" | "lg" | "xl" | "hero";
  className?: string;
  showText?: boolean;
  glow?: boolean;
  priority?: boolean;
}

const sizeMap = {
  sm: { width: 36, height: 36, class: "w-9 h-9" },
  md: { width: 48, height: 48, class: "w-12 h-12" },
  lg: { width: 64, height: 64, class: "w-16 h-16" },
  xl: { width: 96, height: 96, class: "w-24 h-24" },
  hero: { width: 120, height: 120, class: "w-28 h-28 sm:w-32 sm:h-32" },
};

export default function Logo({
  size = "md",
  className,
  showText = false,
  glow = false,
  priority = false,
}: LogoProps) {
  const currentSize = sizeMap[size];
  const clubName = process.env.NEXT_PUBLIC_CLUB_NAME || "Elite Code";

  return (
    <div className={cn("inline-flex items-center gap-3 select-none", className)}>
      <div className="relative group">
        {glow && (
          <div
            className={cn(
              "absolute -inset-1.5 bg-gradient-to-r from-brand-600 to-indigo-600 rounded-2xl blur-md opacity-70 group-hover:opacity-100 transition duration-500",
              size === "hero" ? "blur-xl -inset-2 opacity-80" : ""
            )}
          />
        )}
        <div
          className={cn(
            "relative rounded-2xl overflow-hidden border border-white/20 dark:border-white/10 shadow-lg bg-white dark:bg-dark-card flex items-center justify-center",
            currentSize.class
          )}
        >
          <Image
            src="/logo.png"
            alt={`${clubName} Logo`}
            width={currentSize.width}
            height={currentSize.height}
            className="w-full h-full object-cover"
            priority={priority}
          />
        </div>
      </div>

      {showText && (
        <div className="flex flex-col">
          <span className="font-extrabold tracking-tight text-slate-900 dark:text-white text-base sm:text-lg leading-tight">
            {clubName}
          </span>
          <span className="text-xs text-brand-600 dark:text-brand-400 font-medium">
            Best Workshop
          </span>
        </div>
      )}
    </div>
  );
}
