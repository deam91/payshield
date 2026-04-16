import { env } from "@/lib/env";
import { sendEmail } from "@/lib/resend";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  checkLeadRateLimit,
  getClientIp,
} from "@/lib/leads/rate-limiter";
import { NextResponse } from "next/server";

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
      <h1 style="font-size:22px;margin-bottom:8px">Here&rsquo;s the late-payment playbook.</h1>
      <p style="margin-top:0">Thanks for dropping your email.</p>
      <p>Over the next few days I&rsquo;ll send you the short version of what I learned chasing &euro;4,200 from a client who ghosted me — including the EU/UK statutes most freelancers don&rsquo;t know exist, and the demand-letter sequence that gets clients to pay before things get legal.</p>
      <p>If you&rsquo;d rather skip the reading and just have PayShield run the chase on every invoice you send:</p>
      <p style="margin-top:16px"><a href="${appUrl}/login?intent=signup" style="display:inline-block;padding:12px 24px;background:#6750A4;color:#fff;border-radius:8px;text-decoration:none;font-weight:600">Start free — no card required</a></p>
      <p style="margin-top:24px">Reply to this email any time. I read every one.</p>
      <p style="margin-top:8px;font-size:13px;color:#79747E">&mdash; Damian, founder of PayShield<br/><a href="${appUrl}" style="color:#6750A4">${appUrl}</a></p>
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

    // 5 submissions per IP per hour. Caps script abuse without affecting any
    // legitimate freelancer flow. Returns 429 with Retry-After when tripped.
    const ip = getClientIp(request);
    const limit = await checkLeadRateLimit(admin, ip);
    if (!limit.allowed) {
      return NextResponse.json(
        { error: "Too many requests. Try again later." },
        {
          status: 429,
          headers: limit.retryAfterSeconds
            ? { "Retry-After": String(limit.retryAfterSeconds) }
            : undefined,
        }
      );
    }

    const { data: existing } = await admin
      .from("leads")
      .select("id")
      .eq("email", email)
      .maybeSingle();

    if (existing) {
      return NextResponse.json({ already_subscribed: true });
    }

    const { error: insertError } = await admin
      .from("leads")
      .insert({ email, source });

    if (insertError) {
      // Unique violation: treat as already-subscribed (race condition safe).
      if (insertError.code === "23505") {
        return NextResponse.json({ already_subscribed: true });
      }
      return NextResponse.json({ error: "Failed to capture email" }, { status: 500 });
    }

    // Fire-and-forget confirmation email - do not fail the request if it errors.
    sendEmail({
      to: email,
      subject: "Your late-payment playbook (and a free PayShield account waiting)",
      html: confirmationEmailHtml(env.NEXT_PUBLIC_APP_URL),
    }).catch(() => {
      // Swallowed intentionally - the lead row is the source of truth.
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Internal server error" },
      { status: 500 }
    );
  }
}
