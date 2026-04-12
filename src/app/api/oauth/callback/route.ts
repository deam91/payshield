import { consumePendingAuth, issueCode } from "@/lib/mcp/oauth-store";
import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const authorizationId = url.searchParams.get("authorization_id");
  const consent = url.searchParams.get("consent");

  if (!authorizationId) {
    return NextResponse.json(
      { error: "invalid_request", message: "authorization_id is required" },
      { status: 400 }
    );
  }

  if (consent !== "approve") {
    // User denied - consume the pending auth and redirect with error
    const pending = await consumePendingAuth(authorizationId);
    if (pending?.redirectUri) {
      const redirectUrl = new URL(pending.redirectUri);
      redirectUrl.searchParams.set("error", "access_denied");
      if (pending.state) redirectUrl.searchParams.set("state", pending.state);
      return NextResponse.redirect(redirectUrl.toString());
    }
    return NextResponse.json(
      { error: "access_denied", message: "Authorization denied" },
      { status: 403 }
    );
  }

  // User approved - get the Supabase session
  const supabase = await createClient();
  const { data: { session } } = await supabase.auth.getSession();

  if (!session?.access_token) {
    return NextResponse.json(
      { error: "unauthorized", message: "No active session. Please log in." },
      { status: 401 }
    );
  }

  // Consume the pending auth
  const pending = await consumePendingAuth(authorizationId);
  if (!pending) {
    return NextResponse.json(
      { error: "invalid_request", message: "Authorization request expired or not found" },
      { status: 400 }
    );
  }

  // Issue an authorization code mapped to the Supabase token
  const code = await issueCode({
    accessToken: session.access_token,
    refreshToken: session.refresh_token,
    redirectUri: pending.redirectUri,
    codeChallenge: pending.codeChallenge,
    codeChallengeMethod: pending.codeChallengeMethod,
  });

  // Redirect back to the MCP client with the code
  const redirectUrl = new URL(pending.redirectUri);
  redirectUrl.searchParams.set("code", code);
  if (pending.state) redirectUrl.searchParams.set("state", pending.state);

  return NextResponse.redirect(redirectUrl.toString());
}
