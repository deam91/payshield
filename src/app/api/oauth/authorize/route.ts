import { storePendingAuth } from "@/lib/mcp/oauth-store";
import { redirect } from "next/navigation";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const redirectUri = url.searchParams.get("redirect_uri");
  const codeChallenge = url.searchParams.get("code_challenge");
  const codeChallengeMethod = url.searchParams.get("code_challenge_method") || "S256";
  const state = url.searchParams.get("state") || "";
  const clientId = url.searchParams.get("client_id") || "anonymous";
  const responseType = url.searchParams.get("response_type");

  if (responseType !== "code") {
    return new Response(
      JSON.stringify({ error: "unsupported_response_type", message: "Only response_type=code is supported" }),
      { status: 400, headers: { "Content-Type": "application/json" } }
    );
  }

  if (!redirectUri) {
    return new Response(
      JSON.stringify({ error: "invalid_request", message: "redirect_uri is required" }),
      { status: 400, headers: { "Content-Type": "application/json" } }
    );
  }

  if (!codeChallenge) {
    return new Response(
      JSON.stringify({ error: "invalid_request", message: "code_challenge is required (PKCE)" }),
      { status: 400, headers: { "Content-Type": "application/json" } }
    );
  }

  // Store the pending auth request and get an ID
  const authorizationId = await storePendingAuth({
    redirectUri,
    codeChallenge,
    codeChallengeMethod,
    state,
    clientId,
  });

  // Redirect to the consent page - if user isn't logged in,
  // Next.js middleware will redirect to /login first, then back here
  redirect(`/oauth/consent?authorization_id=${authorizationId}`);
}
