import { NextResponse } from "next/server";
import { generateId } from "@/lib/mcp/oauth-store";

/**
 * Dynamic Client Registration (RFC 7591)
 * 
 * MCP clients like Claude Code call this to register themselves
 * before starting the OAuth flow. Since PayShield controls auth
 * via user login + consent, we can safely accept any registration
 * and issue a client_id.
 */
export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "invalid_client_metadata" },
      { status: 400 }
    );
  }

  const clientId = generateId();
  const clientName = (body.client_name as string) || "MCP Client";
  const redirectUris = (body.redirect_uris as string[]) || [];

  return NextResponse.json(
    {
      client_id: clientId,
      client_name: clientName,
      redirect_uris: redirectUris,
      grant_types: ["authorization_code"],
      response_types: ["code"],
      token_endpoint_auth_method: "none",
    },
    { status: 201 }
  );
}
