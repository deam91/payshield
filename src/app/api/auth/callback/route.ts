import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";
import { sendEmail } from "@/lib/resend";
import { WELCOME_SEQUENCE } from "@/lib/emails/welcome-sequence";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  if (code) {
    const supabase = await createClient();
    const { error, data } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      // Send day-0 welcome email in background
      const user = data.session?.user;
      if (user?.email) {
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
      return NextResponse.redirect(`${origin}/onboarding`);
    }
  }
  return NextResponse.redirect(`${origin}/login?error=auth_failed`);
}
