import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "";

  if (!code) {
    return NextResponse.redirect(`${appUrl}/settings?error=missing_code`);
  }

  try {
    const supabase = await createClient();

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.redirect(`${appUrl}/login`);
    }

    // Exchange authorization code for tokens
    const tokenResponse = await fetch(
      "https://account-d.docusign.com/oauth/token",
      {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          grant_type: "authorization_code",
          code,
          client_id: process.env.DOCUSIGN_CLIENT_ID ?? "",
          client_secret: process.env.DOCUSIGN_CLIENT_SECRET ?? "",
          redirect_uri: `${appUrl}/api/auth/docusign/callback`,
        }),
      }
    );

    if (!tokenResponse.ok) {
      console.error(
        "DocuSign token exchange failed:",
        await tokenResponse.text()
      );
      return NextResponse.redirect(
        `${appUrl}/settings?error=docusign_auth_failed`
      );
    }

    const tokens = await tokenResponse.json();

    // Save tokens in signing_credentials
    const { error: upsertError } = await supabase
      .from("signing_credentials")
      .upsert({
        user_id: user.id,
        signing_provider: "docusign",
        signing_access_token: tokens.access_token,
        signing_refresh_token: tokens.refresh_token,
      }, { onConflict: "user_id" });

    if (upsertError) {
      console.error("DocuSign credential upsert failed:", upsertError);
      return NextResponse.redirect(
        `${appUrl}/settings?error=docusign_save_failed`
      );
    }

    return NextResponse.redirect(`${appUrl}/settings?signing=connected`);
  } catch (err) {
    console.error("DocuSign callback error:", err);
    return NextResponse.redirect(
      `${appUrl}/settings?error=docusign_auth_failed`
    );
  }
}
