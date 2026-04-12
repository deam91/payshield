import { NextResponse } from "next/server";
import { createHash } from "crypto";
import { consumeCode } from "@/lib/mcp/oauth-store";

function verifyPkce(
  codeVerifier: string,
  codeChallenge: string,
  method: string
): boolean {
  if (method !== "S256") return false;
  const hash = createHash("sha256").update(codeVerifier).digest("base64url");
  return hash === codeChallenge;
}

export async function POST(request: Request) {
  let body: Record<string, string>;
  const contentType = request.headers.get("content-type") || "";

  if (contentType.includes("application/x-www-form-urlencoded")) {
    const text = await request.text();
    body = Object.fromEntries(new URLSearchParams(text));
  } else {
    body = await request.json();
  }

  const { grant_type, code, code_verifier, redirect_uri } = body;

  if (grant_type !== "authorization_code") {
    return NextResponse.json(
      { error: "unsupported_grant_type" },
      { status: 400 }
    );
  }

  if (!code || !code_verifier) {
    return NextResponse.json(
      { error: "invalid_request", message: "code and code_verifier are required" },
      { status: 400 }
    );
  }

  // Look up and consume the authorization code
  const issued = await consumeCode(code);
  if (!issued) {
    return NextResponse.json(
      { error: "invalid_grant", message: "Invalid or expired authorization code" },
      { status: 400 }
    );
  }

  // Verify redirect_uri matches
  if (redirect_uri && redirect_uri !== issued.redirectUri) {
    return NextResponse.json(
      { error: "invalid_grant", message: "redirect_uri mismatch" },
      { status: 400 }
    );
  }

  // Verify PKCE
  if (!verifyPkce(code_verifier, issued.codeChallenge, issued.codeChallengeMethod)) {
    return NextResponse.json(
      { error: "invalid_grant", message: "PKCE verification failed" },
      { status: 400 }
    );
  }

  // Return the Supabase JWT as the access token
  return NextResponse.json({
    access_token: issued.accessToken,
    token_type: "Bearer",
    ...(issued.refreshToken && { refresh_token: issued.refreshToken }),
  });
}
