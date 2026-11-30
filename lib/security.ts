import { createHash } from "crypto";

const hits = new Map<string, { count: number; reset: number }>();

export function rateLimit(ip: string, limit = 30, windowMs = 60_000): boolean {
  const now = Date.now();
  const entry = hits.get(ip);
  if (!entry || entry.reset < now) {
    hits.set(ip, { count: 1, reset: now + windowMs });
    return true;
  }
  entry.count++;
  return entry.count <= limit;
}

export function getIp(req: Request): string {
  return (
    req.headers.get("x-nf-client-connection-ip") ||
    req.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
    "unknown"
  );
}

export function deviceHash(req: Request): string {
  const salt = process.env.DEVICE_HASH_SALT || "elite-code";
  return createHash("sha256").update(`${salt}|${getIp(req)}|${req.headers.get("user-agent") || ""}`).digest("hex");
}
