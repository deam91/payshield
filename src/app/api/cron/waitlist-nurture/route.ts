import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { sendEmail } from "@/lib/resend";
import { NURTURE_SEQUENCE } from "@/lib/emails/waitlist-nurture";
import { env } from "@/lib/env";

/**
 * Cron job: runs daily to send the next waitlist nurture email.
 * Checks `nurture_email_sent` on the waitlist table
 * (integer index of last sent email, null = none sent yet).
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

  for (const email of NURTURE_SEQUENCE) {
    // Find waitlist entries signed up exactly `dayOffset` days ago
    // that haven't received this email yet.
    const targetDate = new Date();
    targetDate.setDate(targetDate.getDate() - email.dayOffset);
    const dateStr = targetDate.toISOString().slice(0, 10);

    const { data: entries } = await supabase
      .from("waitlist")
      .select("id, email, nurture_email_sent")
      .gte("created_at", `${dateStr}T00:00:00Z`)
      .lt("created_at", `${dateStr}T23:59:59Z`)
      .or(
        `nurture_email_sent.is.null,nurture_email_sent.lt.${email.index}`,
      );

    if (!entries?.length) continue;

    for (const entry of entries) {
      try {
        await sendEmail({
          to: entry.email,
          subject: email.subject,
          html: email.html(appUrl),
        });

        await supabase
          .from("waitlist")
          .update({ nurture_email_sent: email.index })
          .eq("id", entry.id);

        sent++;
      } catch {
        console.error(
          `Failed to send nurture email ${email.index} to waitlist entry ${entry.id}`,
        );
      }
    }
  }

  return NextResponse.json({ sent });
}
