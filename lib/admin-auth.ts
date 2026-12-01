import crypto from "crypto";

const ADMIN_SECRET =
  process.env.SESSION_SECRET ||
  process.env.ADMIN_JWT_SECRET ||
  "elite-code-super-admin-secret-key-32-chars!";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "admin123";

export const ADMIN_COOKIE_NAME = "admin_session";

/**
 * Validates the submitted admin password using constant-time comparison
 */
export function verifyAdminPassword(password: string): boolean {
  if (!password || typeof password !== "string") return false;
  try {
    const a = Buffer.from(password.trim());
    const b = Buffer.from(ADMIN_PASSWORD.trim());
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

/**
 * Creates a signed admin token (Payload + HMAC signature)
 */
export function createAdminToken(expiresInHours: number = 72): string {
  const payload = {
    role: "admin",
    exp: Date.now() + expiresInHours * 60 * 60 * 1000,
  };
  const payloadStr = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const signature = crypto
    .createHmac("sha256", ADMIN_SECRET)
    .update(payloadStr)
    .digest("base64url");

  return `${payloadStr}.${signature}`;
}

/**
 * Verifies the admin signed session token
 */
export function verifyAdminToken(token?: string | null): boolean {
  if (!token || typeof token !== "string") return false;

  const parts = token.split(".");
  if (parts.length !== 2) return false;

  const [payloadStr, signature] = parts;

  // Verify HMAC signature
  const expectedSignature = crypto
    .createHmac("sha256", ADMIN_SECRET)
    .update(payloadStr)
    .digest("base64url");

  try {
    const sigA = Buffer.from(signature);
    const sigB = Buffer.from(expectedSignature);
    if (sigA.length !== sigB.length || !crypto.timingSafeEqual(sigA, sigB)) {
      return false;
    }

    const payload = JSON.parse(
      Buffer.from(payloadStr, "base64url").toString("utf8")
    );

    if (payload.role !== "admin" || !payload.exp || Date.now() > payload.exp) {
      return false;
    }

    return true;
  } catch {
    return false;
  }
}
