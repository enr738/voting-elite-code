import { createHmac, timingSafeEqual } from "crypto";

export const ADMIN_COOKIE_NAME = "admin_session";
const SECRET =
  process.env.SESSION_SECRET ||
  process.env.ADMIN_JWT_SECRET ||
  "elite-code-super-admin-secret-key-32-chars!";

const sign = (payload: string) => createHmac("sha256", SECRET).update(payload).digest("base64url");

export function createAdminToken(hours = 12): string {
  const payload = Buffer.from(JSON.stringify({ role: "admin", exp: Date.now() + hours * 3600_000 })).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

export function verifyAdminToken(token?: string): boolean {
  if (!token) return false;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return false;
  const expected = sign(payload);
  if (expected.length !== sig.length || !timingSafeEqual(Buffer.from(expected), Buffer.from(sig))) return false;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString());
    return data.role === "admin" && Date.now() < data.exp;
  } catch {
    return false;
  }
}

export function checkPassword(input: string): boolean {
  const pw = process.env.ADMIN_PASSWORD;
  if (!pw) return false;
  const a = Buffer.from(input), b = Buffer.from(pw);
  return a.length === b.length && timingSafeEqual(a, b);
}
