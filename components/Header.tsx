import { Trophy } from "lucide-react";

export default function Header({ subtitle }: { subtitle?: string }) {
  const club = process.env.NEXT_PUBLIC_CLUB_NAME || "Elite Code";
  const event = process.env.NEXT_PUBLIC_EVENT_NAME || "معرض الورش التقنية - تصويت أفضل ورشة";
  return (
    <header className="text-center py-10 px-4">
      <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-600 shadow-glow-lg animate-float">
        <Trophy className="h-8 w-8 text-white" />
      </div>
      <p className="text-brand-300 font-bold tracking-wide">{club}</p>
      <h1 className="mt-2 text-3xl md:text-4xl font-extrabold">{event}</h1>
      {subtitle && <p className="mt-3 text-dark-muted">{subtitle}</p>}
    </header>
  );
}
