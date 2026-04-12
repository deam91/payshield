import { createHmac, timingSafeEqual } from "crypto";

function getSecret(): string {
  const secret = process.env.TRACKING_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!secret) {
    throw new Error("TRACKING_SECRET or SUPABASE_SERVICE_ROLE_KEY must be set");
  }
  return secret;
}

export function generateTrackingToken(invoiceId: string): string {
  return createHmac("sha256", getSecret()).update(invoiceId).digest("hex").slice(0, 16);
}

export function verifyTrackingToken(invoiceId: string, token: string): boolean {
  const expected = generateTrackingToken(invoiceId);
  if (expected.length !== token.length) return false;
  try {
    return timingSafeEqual(Buffer.from(expected), Buffer.from(token));
  } catch {
    return false;
  }
}
