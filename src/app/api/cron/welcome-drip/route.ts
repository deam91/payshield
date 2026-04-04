import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { sendEmail } from "@/lib/resend";
import { WELCOME_SEQUENCE } from "@/lib/emails/welcome-sequence";
import { env } from "@/lib/env";

/**
 * Cron job: runs daily to send the next welcome email for each user
 * in the drip sequence. Checks `welcome_email_sent` on profiles
 * (integer: index of last sent email, null = none sent yet).
 *
 * Protected by CRON_SECRET header.
 */
export async function GET(request: Request) {
  const authHeader = request.headers.get("authorization");
  if (authHeader !== `Bearer ${env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = createClient(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.SUPABASE_SERVICE_ROLE_KEY,
  );

  const appUrl = env.NEXT_PUBLIC_APP_URL;
  let sent = 0;

  for (const email of WELCOME_SEQUENCE) {
    // Find users who signed up exactly `dayOffset` days ago
    // and haven't received this email yet
    const targetDate = new Date();
    targetDate.setDate(targetDate.getDate() - email.dayOffset);
    const dateStr = targetDate.toISOString().slice(0, 10);

    const { data: users } = await supabase
      .from("profiles")
      .select("id, display_name, welcome_email_sent")
      .gte("created_at", `${dateStr}T00:00:00Z`)
      .lt("created_at", `${dateStr}T23:59:59Z`)
      .or(`welcome_email_sent.is.null,welcome_email_sent.lt.${email.dayOffset}`);

    if (!users?.length) continue;

    for (const user of users) {
      // Get user email from auth
      const { data: authUser } = await supabase.auth.admin.getUserById(user.id);
      if (!authUser?.user?.email) continue;

      try {
        await sendEmail({
          to: authUser.user.email,
          subject: email.subject,
          html: email.html(user.display_name ?? "", appUrl),
        });

        await supabase
          .from("profiles")
          .update({ welcome_email_sent: email.dayOffset })
          .eq("id", user.id);

        sent++;
      } catch {
        console.error(`Failed to send welcome email to ${user.id}`);
      }
    }
  }

  return NextResponse.json({ sent });
}
