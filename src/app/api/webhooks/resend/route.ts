import { NextResponse } from "next/server";
import { Resend } from "resend";
import { env } from "@/lib/env";
import { captureServer } from "@/lib/posthog-server";

const resend = new Resend(env.RESEND_API_KEY);

const FORWARD_TO =
  process.env.FORWARD_EMAIL ?? "deam.diaz.developer@gmail.com";
const FORWARD_FROM =
  env.RESEND_FROM_EMAIL ?? "PayShield <noreply@payshield.app>";

const PAYSHIELD_DOMAIN = "@payshield.app";

function extractPayshieldRecipient(to: unknown): string | null {
  const candidates = Array.isArray(to)
    ? to
    : typeof to === "string"
      ? [to]
      : [];
  const match = candidates.find(
    (addr): addr is string =>
      typeof addr === "string" &&
      addr.toLowerCase().endsWith(PAYSHIELD_DOMAIN),
  );
  return match ?? null;
}

export async function POST(request: Request) {
  const body = await request.text();

  // Verify webhook signature (svix headers set by Resend).
  const svixId = request.headers.get("svix-id");
  const svixTimestamp = request.headers.get("svix-timestamp");
  const svixSignature = request.headers.get("svix-signature");

  if (!svixId || !svixTimestamp || !svixSignature) {
    return NextResponse.json(
      { error: "Missing webhook signature headers" },
      { status: 400 }
    );
  }

  const webhookSecret = process.env.RESEND_WEBHOOK_SECRET;
  if (webhookSecret) {
    try {
      resend.webhooks.verify({
        payload: body,
        headers: {
          id: svixId,
          timestamp: svixTimestamp,
          signature: svixSignature,
        },
        webhookSecret,
      });
    } catch {
      return NextResponse.json(
        { error: "Invalid webhook signature" },
        { status: 401 }
      );
    }
  }

  const event = JSON.parse(body);

  if (event.type === "email.received") {
    try {
      const recipient = extractPayshieldRecipient(event.data.to);
      const fromAddress = recipient ?? FORWARD_FROM;

      const { error } = await resend.emails.receiving.forward({
        emailId: event.data.email_id,
        to: FORWARD_TO,
        from: fromAddress,
      });

      if (error) {
        console.error("Resend forward error:", error);
        return NextResponse.json(
          { error: error.message },
          { status: 500 }
        );
      }

      captureServer("email_reply_received", event.data.from ?? "unknown", {
        to: event.data.to,
        subject: event.data.subject,
      }).catch(() => {});

      return NextResponse.json({ forwarded: true });
    } catch (err) {
      console.error("Forward failed:", err);
      return NextResponse.json(
        { error: "Forward failed" },
        { status: 500 }
      );
    }
  }

  return NextResponse.json({ ignored: true });
}
