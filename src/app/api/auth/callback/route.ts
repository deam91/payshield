import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";
import { sendEmail } from "@/lib/resend";
import { WELCOME_SEQUENCE } from "@/lib/emails/welcome-sequence";

// Allow-list of internal paths that callers can request via ?next=.
// Prevents open-redirect abuse via attacker-controlled URLs.
const SAFE_NEXT_PATHS = new Set([
  "/reset-password",
  "/onboarding",
  "/dashboard",
]);

function safeNext(raw: string | null): string | null {
  if (!raw) return null;
  if (!raw.startsWith("/")) return null;
  if (raw.startsWith("//")) return null;
  const path = raw.split("?")[0];
  return SAFE_NEXT_PATHS.has(path) ? raw : null;
}

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = safeNext(searchParams.get("next"));
  if (code) {
    const supabase = await createClient();
    const { error, data } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      const user = data.session?.user;

      // Honor an explicit `next` redirect (e.g. password recovery → /reset-password).
      if (next) {
        return NextResponse.redirect(`${origin}${next}`);
      }

      // Check if user already completed onboarding (has tos_accepted_at)
      let alreadyOnboarded = false;
      if (user) {
        const { data: profile } = await supabase
          .from("profiles")
          .select("tos_accepted_at")
          .eq("id", user.id)
          .single();
        alreadyOnboarded = !!profile?.tos_accepted_at;
      }

      // Send day-0 welcome email for new users
      if (user?.email && !alreadyOnboarded) {
        const welcome = WELCOME_SEQUENCE[0];
        sendEmail({
          to: user.email,
          subject: welcome.subject,
          html: welcome.html(user.user_metadata?.full_name ?? "", origin),
        }).then(() =>
          supabase
            .from("profiles")
            .update({ welcome_email_sent: 0 })
            .eq("id", user.id)
        ).catch(() => {});
      }

      return NextResponse.redirect(
        `${origin}/${alreadyOnboarded ? "dashboard" : "onboarding"}`
      );
    }
  }
  return NextResponse.redirect(`${origin}/login?error=auth_failed`);
}
