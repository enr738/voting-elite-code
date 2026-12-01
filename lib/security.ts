import crypto from "crypto";

// Salt for hashing device fingerprint
const SALT = process.env.DEVICE_HASH_SALT || "elite-code-event-salt-2026";

/**
 * Computes a salted SHA-256 hash of IP + User-Agent
 * Used ONLY for admin audit and detecting suspicious mass voting from the same client
 */
export function computeDeviceHash(ip: string, userAgent: string): string {
  const normalizedIp = (ip || "unknown-ip").trim();
  const normalizedUA = (userAgent || "unknown-ua").trim();
  return crypto
    .createHash("sha256")
    .update(`${normalizedIp}::${normalizedUA}::${SALT}`)
    .digest("hex");
}

/**
 * Extracts client IP safely from Next.js request headers
 */
export function extractClientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    const ips = forwarded.split(",").map((s) => s.trim());
    if (ips[0]) return ips[0];
  }
  const realIp = headers.get("x-real-ip");
  if (realIp) return realIp.trim();

  const cfIp = headers.get("cf-connecting-ip");
  if (cfIp) return cfIp.trim();

  return "127.0.0.1";
}

/**
 * Generous In-Memory Rate Limiter (Token Bucket / Sliding Window)
 * Designed for event venue Wi-Fi: allows up to 30 requests per minute per IP
 * to accommodate many attendees behind NAT without tripping false alarms,
 * while preventing scripted brute-force floods.
 */
interface RateLimitEntry {
  count: number;
  resetAt: number;
}

const rateLimitMap = new Map<string, RateLimitEntry>();

// Clean up stale entries every 5 minutes
if (typeof setInterval !== "undefined") {
  setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of rateLimitMap.entries()) {
      if (entry.resetAt <= now) {
        rateLimitMap.delete(key);
      }
    }
  }, 5 * 60 * 1000);
}

export function checkRateLimit(
  ip: string,
  limit: number = 30,
  windowMs: number = 60 * 1000
): { allowed: boolean; remaining: number; retryAfter?: number } {
  const now = Date.now();
  const entry = rateLimitMap.get(ip);

  if (!entry || entry.resetAt <= now) {
    rateLimitMap.set(ip, {
      count: 1,
      resetAt: now + windowMs,
    });
    return { allowed: true, remaining: limit - 1 };
  }

  if (entry.count >= limit) {
    const retryAfter = Math.ceil((entry.resetAt - now) / 1000);
    return { allowed: false, remaining: 0, retryAfter };
  }

  entry.count += 1;
  return { allowed: true, remaining: limit - entry.count };
}

/**
 * Validate UUID string format
 */
export function isValidUuid(str: string): boolean {
  if (!str || typeof str !== "string") return false;
  const uuidRegex =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  return uuidRegex.test(str);
}
