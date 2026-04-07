import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendEmail } from "@/lib/resend";
import { env } from "@/lib/env";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const VALID_SOURCES = [
  "hero",
  "cta-band",
  "footer",
  "demand_letter",
  "late_fee_calculator",
  "unknown",
] as const;

function confirmationEmailHtml(appUrl: string): string {
  return `
    <div style="font-family:system-ui,sans-serif;max-width:560px;margin:0 auto;color:#1C1B1F">
      <h1 style="font-size:22px;margin-bottom:8px">You're on the list.</h1>
      <p style="margin-top:0">Thanks for joining the PayShield waitlist.</p>
      <p>PayShield is the business platform freelancers actually want — invoicing, contracts, proposals, AI matching, and client portals, all in one place. Zero platform fees.</p>
      <p>We'll email you as soon as your spot in the closed beta is ready. In the meantime, reply to this email if you have questions or want to share what you're hoping to get out of it.</p>
      <p style="margin-top:24px;font-size:13px;color:#79747E">— The PayShield team<br/><a href="${appUrl}" style="color:#6750A4">${appUrl}</a></p>
    </div>`;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      email?: unknown;
      source?: unknown;
    };

    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    if (!email || !EMAIL_REGEX.test(email) || email.length > 320) {
      return NextResponse.json({ error: "Invalid email address" }, { status: 400 });
    }

    const rawSource = typeof body.source === "string" ? body.source : "unknown";
    const source = (VALID_SOURCES as readonly string[]).includes(rawSource) ? rawSource : "unknown";

    const admin = createAdminClient();

    const { data: existing } = await admin
      .from("waitlist")
      .select("id")
      .eq("email", email)
      .maybeSingle();

    if (existing) {
      return NextResponse.json({ already_subscribed: true });
    }

    const { error: insertError } = await admin
      .from("waitlist")
      .insert({ email, source });

    if (insertError) {
      // Unique violation: treat as already-subscribed (race condition safe).
      if (insertError.code === "23505") {
        return NextResponse.json({ already_subscribed: true });
      }
      return NextResponse.json({ error: "Failed to join waitlist" }, { status: 500 });
    }

    // Fire-and-forget confirmation email — do not fail the request if it errors.
    sendEmail({
      to: email,
      subject: "You're on the PayShield waitlist",
      html: confirmationEmailHtml(env.NEXT_PUBLIC_APP_URL),
    }).catch(() => {
      // Swallowed intentionally — waitlist entry is the source of truth.
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Internal server error" },
      { status: 500 }
    );
  }
}
