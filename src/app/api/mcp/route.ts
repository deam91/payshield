import { NextResponse } from "next/server";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/server";
import { createMcpServer } from "@/lib/mcp/server";
import { authenticateRequest } from "@/lib/mcp/auth";
import { requestContext } from "@/lib/mcp/context";
import { RateLimiter } from "@/lib/mcp/rate-limiter";

const rateLimiter = new RateLimiter();

async function handleMcpRequest(request: Request): Promise<Response> {
  const authResult = await authenticateRequest(request);
  if ("error" in authResult) {
    return authResult.error as Response;
  }

  const { supabase, user, profile } = authResult;
  const tier = profile.subscription_tier;

  const rateCheck = rateLimiter.check(user.id, tier);
  if (!rateCheck.allowed) {
    return NextResponse.json(
      {
        error: "rate_limited",
        message: `Rate limit exceeded. Try again in ${rateCheck.retryAfterSeconds}s`,
      },
      {
        status: 429,
        headers: { "Retry-After": String(rateCheck.retryAfterSeconds) },
      }
    );
  }

  const server = createMcpServer();
  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
  });
  await server.connect(transport);

  const body = request.method === "POST" ? await request.json() : undefined;

  return requestContext.run({ supabase, profile }, () => {
    return transport.handleRequest(request, { parsedBody: body });
  });
}

export async function POST(request: Request) {
  return handleMcpRequest(request);
}

export async function GET(request: Request) {
  return handleMcpRequest(request);
}

export async function DELETE() {
  return new Response(null, { status: 405 });
}
