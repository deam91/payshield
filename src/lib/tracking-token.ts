import { createHmac } from "crypto";

const SECRET = process.env.TRACKING_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY || "fallback-secret";

export function generateTrackingToken(invoiceId: string): string {
  return createHmac("sha256", SECRET).update(invoiceId).digest("hex").slice(0, 16);
}

export function verifyTrackingToken(invoiceId: string, token: string): boolean {
  const expected = generateTrackingToken(invoiceId);
  return token === expected;
}
