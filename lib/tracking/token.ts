import { createHmac, timingSafeEqual } from "crypto";

/**
 * Short-lived token that lets the driver app post locations for ONE transfer
 * without depending on the Supabase session (which can expire while the app
 * is in the background during a long drive).
 *
 * Format: <transferId>.<driverId>.<expiresAtMs>.<signature>
 */

const VALID_FOR_MS = 12 * 60 * 60 * 1000;

function secret() {
  const base =
    process.env.TRACKING_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!base) throw new Error("No secret configured for tracking tokens.");
  // Derive a separate key so the service key itself is never used directly.
  return createHmac("sha256", base).update("nautilus-tracking-v1").digest();
}

function sign(payload: string) {
  return createHmac("sha256", secret()).update(payload).digest("base64url");
}

export function createTrackingToken(transferId: string, driverId: string) {
  const payload = `${transferId}.${driverId}.${Date.now() + VALID_FOR_MS}`;
  return `${payload}.${sign(payload)}`;
}

export function verifyTrackingToken(token: string) {
  const parts = token.split(".");
  if (parts.length !== 4) return null;

  const [transferId, driverId, expires, signature] = parts;
  const expected = sign(`${transferId}.${driverId}.${expires}`);

  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  if (Number(expires) < Date.now()) return null;

  return { transferId, driverId };
}
