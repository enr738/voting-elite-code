export type Workshop = {
  id: string;
  title_ar: string;
  title_en: string;
  description: string;
  presenter: string;
  icon: string;
  order: number;
};

export class GatewayNotConfiguredError extends Error {}

export async function callGateway<T = any>(action: string, payload: Record<string, unknown> = {}): Promise<T> {
  const url = process.env.APPS_SCRIPT_URL;
  const secret = process.env.APPS_SCRIPT_SECRET;
  if (!url || !secret) throw new GatewayNotConfiguredError("APPS_SCRIPT_URL / APPS_SCRIPT_SECRET not configured");

  let lastErr: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 12000);
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({ secret, action, ...payload }),
        redirect: "follow",
        cache: "no-store",
        signal: ctrl.signal,
      });
      const data = await res.json();
      if (data && data.ok === false) throw Object.assign(new Error(data.error || "GATEWAY_ERROR"), { code: data.error });
      return data as T;
    } catch (e: any) {
      lastErr = e;
      if (e?.code) throw e; // logical error from the gateway, don't retry
    } finally {
      clearTimeout(t);
    }
  }
  throw lastErr;
}
