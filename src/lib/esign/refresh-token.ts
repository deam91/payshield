import type { SupabaseClient } from "@supabase/supabase-js";

interface RefreshResult {
  accessToken: string;
  refreshToken: string;
}

export async function refreshDocuSignToken(
  supabase: SupabaseClient,
  userId: string,
  currentRefreshToken: string
): Promise<RefreshResult> {
  const baseUrl = process.env.DOCUSIGN_BASE_URL ?? "https://account-d.docusign.com";
  const tokenUrl = `${baseUrl}/oauth/token`;

  const response = await fetch(tokenUrl, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "refresh_token",
      refresh_token: currentRefreshToken,
      client_id: process.env.DOCUSIGN_CLIENT_ID ?? "",
      client_secret: process.env.DOCUSIGN_CLIENT_SECRET ?? "",
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`DocuSign token refresh failed (${response.status}): ${errorText}`);
  }

  const tokens = await response.json();

  await supabase
    .from("signing_credentials")
    .update({
      signing_access_token: tokens.access_token,
      signing_refresh_token: tokens.refresh_token,
    })
    .eq("user_id", userId);

  return {
    accessToken: tokens.access_token,
    refreshToken: tokens.refresh_token,
  };
}
