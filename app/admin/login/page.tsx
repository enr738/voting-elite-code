"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2, ShieldCheck } from "lucide-react";
import { toast } from "sonner";

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const res = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    setLoading(false);
    if (res.ok) {
      const from = params.get("from");
      router.replace(from && from.startsWith("/admin") ? from : "/admin");
      router.refresh();
    } else {
      toast.error(res.status === 429 ? "محاولات كثيرة، انتظر دقيقة" : "كلمة المرور غير صحيحة");
    }
  }

  return (
    <form onSubmit={onSubmit} className="glass w-full max-w-sm p-8">
      <ShieldCheck className="mx-auto h-12 w-12 text-brand-400" />
      <h1 className="mt-4 text-center text-2xl font-bold">دخول المشرف</h1>
      <input
        type="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        placeholder="كلمة المرور"
        className="mt-6 w-full rounded-xl border border-dark-border bg-dark-surface px-4 py-3 outline-none focus:border-brand-500"
        required
      />
      <button className="btn-primary mt-4 w-full" disabled={loading}>
        {loading && <Loader2 className="h-5 w-5 animate-spin" />} دخول
      </button>
    </form>
  );
}

export default function AdminLogin() {
  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <Suspense>
        <LoginForm />
      </Suspense>
    </main>
  );
}
