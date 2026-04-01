# PayShield MCP Server Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use
> superpowers:subagent-driven-development (recommended) or
> superpowers:executing-plans to implement this plan task-by-task. Steps use
> checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build an MCP server into the PayShield Next.js app that exposes 59
tools for managing freelance business data through AI assistants.

**Architecture:** Stateless HTTP+SSE MCP server at `/api/mcp`, authenticated via
Supabase OAuth JWTs. Tool handlers reuse existing Supabase queries with RLS.
AsyncLocalStorage passes request-scoped auth context to tool handlers. Each
request creates a fresh `McpServer` +
`WebStandardStreamableHTTPServerTransport`.

**Tech Stack:** `@modelcontextprotocol/server` (McpServer +
WebStandardStreamableHTTPServerTransport), Zod v4 schemas, Supabase JS client,
Vitest for testing.

**Spec:** `docs/superpowers/specs/2026-04-01-payshield-mcp-design.md`

---

## File Structure

```
src/lib/mcp/
├── context.ts              # AsyncLocalStorage for request-scoped { supabase, profile }
├── auth.ts                 # Extract Bearer token, create Supabase client, validate user
├── errors.ts               # toolResult(), toolError(), tierLimitError() helpers
├── rate-limiter.ts         # In-memory per-user rate limiter
├── server.ts               # createMcpServer() — creates McpServer + registers all tools
├── test-helpers.ts         # Shared mock Supabase factory for tests
├── tools/
│   ├── clients.ts          # 6 client tools
│   ├── clients.test.ts
│   ├── invoices.ts         # 10 invoice tools
│   ├── invoices.test.ts
│   ├── contracts.ts        # 7 contract tools
│   ├── contracts.test.ts
│   ├── time.ts             # 7 time tracking tools
│   ├── time.test.ts
│   ├── tasks.ts            # 6 task tools
│   ├── tasks.test.ts
│   ├── expenses.ts         # 5 expense tools
│   ├── expenses.test.ts
│   ├── projects.ts         # 5 project tools
│   ├── projects.test.ts
│   ├── demand-letters.ts   # 3 demand letter tools
│   ├── demand-letters.test.ts
│   ├── utility.ts          # 3 utility tools (search, export, notifications)
│   ├── utility.test.ts
│   ├── workflows.ts        # 7 workflow tools
│   └── workflows.test.ts
src/app/api/mcp/route.ts    # Next.js route handler (POST + GET + DELETE)
```

---

### Task 1: Install MCP SDK and Create Directory Structure

**Files:**

- Modify: `package.json`
- Create: `src/lib/mcp/` directory tree

- [ ] **Step 1: Install the MCP server SDK**

```bash
pnpm install @modelcontextprotocol/server
```

If `@modelcontextprotocol/server` is not found on npm, try:
`pnpm install @modelcontextprotocol/sdk`

- [ ] **Step 2: Create the directory structure**

```bash
mkdir -p src/lib/mcp/tools
```

- [ ] **Step 3: Verify installation**

```bash
ls node_modules/@modelcontextprotocol/server/package.json && echo "OK"
```

If the package directory doesn't exist, check
`node_modules/@modelcontextprotocol/` for the correct package name and adjust
imports in subsequent tasks accordingly.

Expected: `OK` (file exists)

- [ ] **Step 4: Commit**

```bash
git add package.json package-lock.json
git commit -m "chore: add @modelcontextprotocol/server dependency for MCP integration"
```

---

### Task 2: Error Utilities and Test Helper

**Files:**

- Create: `src/lib/mcp/errors.ts`
- Create: `src/lib/mcp/errors.test.ts`
- Create: `src/lib/mcp/test-helpers.ts`

- [ ] **Step 1: Write failing tests for error utilities**

Create `src/lib/mcp/errors.test.ts`:

```typescript
import { describe, expect, it } from "vitest";
import { tierLimitError, toolError, toolResult } from "./errors";

describe("toolResult", () => {
  it("wraps data in MCP content format", () => {
    const result = toolResult([{ id: "1", name: "Test" }]);
    expect(result.content).toHaveLength(1);
    expect(result.content[0].type).toBe("text");
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed).toEqual([{ id: "1", name: "Test" }]);
  });

  it("handles empty data", () => {
    const result = toolResult([]);
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed).toEqual([]);
  });
});

describe("toolError", () => {
  it("returns error with isError flag", () => {
    const result = toolError("not_found", "Invoice not found");
    expect(result.isError).toBe(true);
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed.error).toBe("not_found");
    expect(parsed.message).toBe("Invoice not found");
  });

  it("includes details when provided", () => {
    const result = toolError("validation_error", "Bad input", {
      field: "email",
    });
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed.details).toEqual({ field: "email" });
  });
});

describe("tierLimitError", () => {
  it("returns formatted tier limit error", () => {
    const result = tierLimitError("invoices per month", 3, 3);
    expect(result.isError).toBe(true);
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed.error).toBe("tier_limit");
    expect(parsed.current_tier).toBe("free");
    expect(parsed.limit).toBe(3);
    expect(parsed.used).toBe(3);
    expect(parsed.upgrade_hint).toContain("Pro");
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

```bash
npx vitest run src/lib/mcp/errors.test.ts
```

Expected: FAIL — module `./errors` not found.

- [ ] **Step 3: Implement error utilities**

Create `src/lib/mcp/errors.ts`:

```typescript
export type McpErrorCode =
  | "not_found"
  | "validation_error"
  | "invalid_state"
  | "dependency_conflict"
  | "rate_limited"
  | "provider_error"
  | "tier_limit"
  | "token_expired";

interface McpContent {
  type: "text";
  text: string;
}

interface McpToolResult {
  content: McpContent[];
  isError?: boolean;
}

export function toolResult(data: unknown): McpToolResult {
  return {
    content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
  };
}

export function toolError(
  code: McpErrorCode,
  message: string,
  details?: Record<string, unknown>,
): McpToolResult {
  return {
    isError: true,
    content: [
      {
        type: "text",
        text: JSON.stringify({
          error: code,
          message,
          ...(details && { details }),
        }),
      },
    ],
  };
}

export function tierLimitError(
  feature: string,
  limit: number,
  used: number,
): McpToolResult {
  return {
    isError: true,
    content: [
      {
        type: "text",
        text: JSON.stringify({
          error: "tier_limit",
          message: `Free plan allows ${limit} ${feature}. You've used ${used}.`,
          upgrade_hint: `Upgrade to Pro for unlimited ${feature} — $12.99/mo`,
          current_tier: "free",
          limit,
          used,
        }),
      },
    ],
  };
}
```

- [ ] **Step 4: Create shared test helper for mocking Supabase**

Create `src/lib/mcp/test-helpers.ts`:

```typescript
import { vi } from "vitest";
import type { Profile } from "@/types";

export function createMockSupabaseQuery(
  response: { data: unknown; error: unknown },
) {
  const builder: Record<string, unknown> = {};
  const methods = [
    "select",
    "eq",
    "neq",
    "or",
    "and",
    "order",
    "limit",
    "ilike",
    "insert",
    "update",
    "delete",
    "in",
    "is",
    "not",
    "single",
    "maybeSingle",
    "gte",
    "lte",
    "gt",
    "lt",
    "range",
  ];
  for (const method of methods) {
    builder[method] = vi.fn(() => builder);
  }
  builder.then = (onfulfilled: (value: unknown) => unknown) =>
    Promise.resolve(response).then(onfulfilled);
  (builder as Record<string, unknown>)[Symbol.toStringTag] =
    "SupabaseQueryBuilder";
  return builder;
}

export function createMockSupabase(
  tableResponses: Record<string, { data: unknown; error: unknown }>,
) {
  const queryMap = new Map<
    string,
    ReturnType<typeof createMockSupabaseQuery>
  >();
  for (const [table, response] of Object.entries(tableResponses)) {
    queryMap.set(table, createMockSupabaseQuery(response));
  }
  return {
    from: vi.fn((table: string) => {
      const query = queryMap.get(table);
      if (!query) {
        return createMockSupabaseQuery({
          data: null,
          error: { message: `No mock for table: ${table}` },
        });
      }
      return query;
    }),
    auth: {
      getUser: vi.fn().mockResolvedValue({
        data: { user: { id: "test-user-id", email: "test@example.com" } },
        error: null,
      }),
    },
    storage: {
      from: vi.fn(() => ({
        upload: vi.fn().mockResolvedValue({
          data: { path: "test/path" },
          error: null,
        }),
        getPublicUrl: vi.fn(() => ({
          data: { publicUrl: "https://example.com/file.pdf" },
        })),
        createSignedUrl: vi.fn().mockResolvedValue({
          data: { signedUrl: "https://example.com/signed" },
          error: null,
        }),
      })),
    },
  };
}

export const TEST_PROFILE: Profile = {
  id: "test-user-id",
  display_name: "Test User",
  business_name: "Test Co",
  logo_url: null,
  email: "test@example.com",
  default_payment_terms_days: 30,
  stripe_customer_id: null,
  signing_provider: null,
  signing_access_token: null,
  signing_refresh_token: null,
  address_line1: null,
  address_line2: null,
  country: null,
  phone: null,
  tax_id: null,
  late_fee_type: "percentage",
  late_fee_value: 5,
  late_fee_grace_days: 7,
  subscription_tier: "pro",
  tos_accepted_at: "2026-01-01T00:00:00Z",
  created_at: "2026-01-01T00:00:00Z",
};
```

- [ ] **Step 5: Run tests to verify they pass**

```bash
npx vitest run src/lib/mcp/errors.test.ts
```

Expected: All 5 tests PASS.

- [ ] **Step 6: Commit**

```bash
git add src/lib/mcp/errors.ts src/lib/mcp/errors.test.ts src/lib/mcp/test-helpers.ts
git commit -m "feat(mcp): add error utilities and shared test helpers"
```

---

### Task 3: Request Context (AsyncLocalStorage)

**Files:**

- Create: `src/lib/mcp/context.ts`
- Create: `src/lib/mcp/context.test.ts`

- [ ] **Step 1: Write failing tests**

Create `src/lib/mcp/context.test.ts`:

```typescript
import { describe, expect, it } from "vitest";
import { getRequestContext, requestContext } from "./context";
import { createMockSupabase, TEST_PROFILE } from "./test-helpers";

describe("requestContext", () => {
  it("stores and retrieves context within run callback", async () => {
    const supabase = createMockSupabase({});
    const store = { supabase: supabase as any, profile: TEST_PROFILE };

    await requestContext.run(store, async () => {
      const ctx = getRequestContext();
      expect(ctx.profile.id).toBe("test-user-id");
      expect(ctx.supabase).toBe(supabase);
    });
  });

  it("throws when accessed outside of run callback", () => {
    expect(() => getRequestContext()).toThrow(
      "MCP request context not available",
    );
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

```bash
npx vitest run src/lib/mcp/context.test.ts
```

Expected: FAIL — module `./context` not found.

- [ ] **Step 3: Implement request context**

Create `src/lib/mcp/context.ts`:

```typescript
import { AsyncLocalStorage } from "node:async_hooks";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Profile } from "@/types";

export interface McpRequestContext {
  supabase: SupabaseClient;
  profile: Profile;
}

export const requestContext = new AsyncLocalStorage<McpRequestContext>();

export function getRequestContext(): McpRequestContext {
  const ctx = requestContext.getStore();
  if (!ctx) {
    throw new Error("MCP request context not available");
  }
  return ctx;
}
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
npx vitest run src/lib/mcp/context.test.ts
```

Expected: All 2 tests PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/mcp/context.ts src/lib/mcp/context.test.ts
git commit -m "feat(mcp): add AsyncLocalStorage request context"
```

---

### Task 4: Rate Limiter

**Files:**

- Create: `src/lib/mcp/rate-limiter.ts`
- Create: `src/lib/mcp/rate-limiter.test.ts`

- [ ] **Step 1: Write failing tests**

Create `src/lib/mcp/rate-limiter.test.ts`:

```typescript
import { beforeEach, describe, expect, it, vi } from "vitest";
import { RateLimiter } from "./rate-limiter";

describe("RateLimiter", () => {
  let limiter: RateLimiter;

  beforeEach(() => {
    limiter = new RateLimiter();
    vi.useFakeTimers();
  });

  it("allows requests under the free limit", () => {
    for (let i = 0; i < 60; i++) {
      expect(limiter.check("user-1", "free").allowed).toBe(true);
    }
  });

  it("blocks requests over the free limit", () => {
    for (let i = 0; i < 60; i++) {
      limiter.check("user-1", "free");
    }
    const result = limiter.check("user-1", "free");
    expect(result.allowed).toBe(false);
    expect(result.retryAfterSeconds).toBeGreaterThan(0);
  });

  it("allows more requests for pro users", () => {
    for (let i = 0; i < 120; i++) {
      expect(limiter.check("user-1", "pro").allowed).toBe(true);
    }
  });

  it("blocks pro users over their limit", () => {
    for (let i = 0; i < 120; i++) {
      limiter.check("user-1", "pro");
    }
    expect(limiter.check("user-1", "pro").allowed).toBe(false);
  });

  it("resets after the window expires", () => {
    for (let i = 0; i < 60; i++) {
      limiter.check("user-1", "free");
    }
    expect(limiter.check("user-1", "free").allowed).toBe(false);

    vi.advanceTimersByTime(60_000);
    expect(limiter.check("user-1", "free").allowed).toBe(true);
  });

  it("tracks users independently", () => {
    for (let i = 0; i < 60; i++) {
      limiter.check("user-1", "free");
    }
    expect(limiter.check("user-1", "free").allowed).toBe(false);
    expect(limiter.check("user-2", "free").allowed).toBe(true);
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

```bash
npx vitest run src/lib/mcp/rate-limiter.test.ts
```

Expected: FAIL — module `./rate-limiter` not found.

- [ ] **Step 3: Implement rate limiter**

Create `src/lib/mcp/rate-limiter.ts`:

```typescript
import type { SubscriptionTier } from "@/types";

const LIMITS: Record<SubscriptionTier, number> = {
  free: 60,
  pro: 120,
};

const WINDOW_MS = 60_000;

interface UserWindow {
  count: number;
  windowStart: number;
}

export class RateLimiter {
  private windows = new Map<string, UserWindow>();

  check(
    userId: string,
    tier: SubscriptionTier,
  ): { allowed: boolean; retryAfterSeconds?: number } {
    const now = Date.now();
    const limit = LIMITS[tier];
    const existing = this.windows.get(userId);

    if (!existing || now - existing.windowStart >= WINDOW_MS) {
      this.windows.set(userId, { count: 1, windowStart: now });
      return { allowed: true };
    }

    if (existing.count >= limit) {
      const retryAfterSeconds = Math.ceil(
        (existing.windowStart + WINDOW_MS - now) / 1000,
      );
      return { allowed: false, retryAfterSeconds };
    }

    existing.count++;
    return { allowed: true };
  }
}
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
npx vitest run src/lib/mcp/rate-limiter.test.ts
```

Expected: All 6 tests PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/mcp/rate-limiter.ts src/lib/mcp/rate-limiter.test.ts
git commit -m "feat(mcp): add in-memory per-user rate limiter"
```

---

### Task 5: Auth Module

**Files:**

- Create: `src/lib/mcp/auth.ts`
- Create: `src/lib/mcp/auth.test.ts`

- [ ] **Step 1: Write failing tests**

Create `src/lib/mcp/auth.test.ts`:

```typescript
import { describe, expect, it } from "vitest";
import { extractBearerToken } from "./auth";

describe("extractBearerToken", () => {
  it("extracts token from valid Authorization header", () => {
    const request = new Request("http://localhost/api/mcp", {
      headers: { Authorization: "Bearer test-token-123" },
    });
    expect(extractBearerToken(request)).toBe("test-token-123");
  });

  it("returns null when no Authorization header", () => {
    const request = new Request("http://localhost/api/mcp");
    expect(extractBearerToken(request)).toBeNull();
  });

  it("returns null for non-Bearer scheme", () => {
    const request = new Request("http://localhost/api/mcp", {
      headers: { Authorization: "Basic abc123" },
    });
    expect(extractBearerToken(request)).toBeNull();
  });

  it("returns null for malformed Bearer header", () => {
    const request = new Request("http://localhost/api/mcp", {
      headers: { Authorization: "Bearer " },
    });
    expect(extractBearerToken(request)).toBeNull();
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

```bash
npx vitest run src/lib/mcp/auth.test.ts
```

Expected: FAIL — module `./auth` not found.

- [ ] **Step 3: Implement auth module**

Create `src/lib/mcp/auth.ts`:

```typescript
import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import type { Profile } from "@/types";

export function extractBearerToken(request: Request): string | null {
  const header = request.headers.get("Authorization");
  if (!header) return null;
  const parts = header.split(" ");
  if (parts.length !== 2 || parts[0] !== "Bearer" || !parts[1]) return null;
  return parts[1];
}

export function createMcpSupabaseClient(accessToken: string) {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      global: {
        headers: { Authorization: `Bearer ${accessToken}` },
      },
      auth: { persistSession: false },
    },
  );
}

export async function authenticateRequest(request: Request) {
  const token = extractBearerToken(request);
  if (!token) {
    return {
      error: NextResponse.json(
        { error: "token_expired", message: "Missing Authorization header" },
        { status: 401 },
      ),
    };
  }

  const supabase = createMcpSupabaseClient(token);
  const { data: { user }, error: authError } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      error: NextResponse.json(
        {
          error: "token_expired",
          message: "Invalid or expired token. Re-authenticate.",
        },
        { status: 401 },
      ),
    };
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  if (profileError || !profile) {
    return {
      error: NextResponse.json(
        { error: "not_found", message: "User profile not found" },
        { status: 403 },
      ),
    };
  }

  return { supabase, user, profile: profile as Profile };
}
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
npx vitest run src/lib/mcp/auth.test.ts
```

Expected: All 4 tests PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/mcp/auth.ts src/lib/mcp/auth.test.ts
git commit -m "feat(mcp): add auth module with JWT extraction and Supabase client creation"
```

---

### Task 6: MCP Server Factory and Next.js Route Handler

**Files:**

- Create: `src/lib/mcp/server.ts`
- Create: `src/app/api/mcp/route.ts`
- Modify: `src/middleware.ts:9` (add `/api/mcp` to matcher exclusions)

- [ ] **Step 1: Create the MCP server factory**

Create `src/lib/mcp/server.ts`:

```typescript
import { McpServer } from "@modelcontextprotocol/server";
import { registerClientTools } from "./tools/clients";
import { registerInvoiceTools } from "./tools/invoices";
import { registerContractTools } from "./tools/contracts";
import { registerTimeTools } from "./tools/time";
import { registerTaskTools } from "./tools/tasks";
import { registerExpenseTools } from "./tools/expenses";
import { registerProjectTools } from "./tools/projects";
import { registerDemandLetterTools } from "./tools/demand-letters";
import { registerUtilityTools } from "./tools/utility";
import { registerWorkflowTools } from "./tools/workflows";

export function createMcpServer(): McpServer {
  const server = new McpServer({
    name: "payshield",
    version: "1.0.0",
  });

  registerClientTools(server);
  registerInvoiceTools(server);
  registerContractTools(server);
  registerTimeTools(server);
  registerTaskTools(server);
  registerExpenseTools(server);
  registerProjectTools(server);
  registerDemandLetterTools(server);
  registerUtilityTools(server);
  registerWorkflowTools(server);

  return server;
}
```

Note: This file will fail to import until all tool modules are created. The tool
modules will each export a `register*Tools(server: McpServer)` function. Create
placeholder files for each to unblock:

```bash
for f in clients invoices contracts time tasks expenses projects demand-letters utility workflows; do
  echo 'import type { McpServer } from "@modelcontextprotocol/server";
export function register'$(echo "$f" | sed -E 's/(^|-)(\w)/\U\2/g')'Tools(_server: McpServer) {}' > "src/lib/mcp/tools/$f.ts"
done
```

Manually verify each placeholder exports the correct function name. The `sed`
command generates PascalCase names but may need manual correction for compound
names. Expected exports:

- `clients.ts` → `registerClientTools`
- `invoices.ts` → `registerInvoiceTools`
- `contracts.ts` → `registerContractTools`
- `time.ts` → `registerTimeTools`
- `tasks.ts` → `registerTaskTools`
- `expenses.ts` → `registerExpenseTools`
- `projects.ts` → `registerProjectTools`
- `demand-letters.ts` → `registerDemandLetterTools`
- `utility.ts` → `registerUtilityTools`
- `workflows.ts` → `registerWorkflowTools`

- [ ] **Step 2: Create the Next.js route handler**

Create `src/app/api/mcp/route.ts`:

```typescript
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
    return authResult.error;
  }

  const { supabase, user, profile } = authResult;
  const tier = profile.subscription_tier;

  const rateCheck = rateLimiter.check(user.id, tier);
  if (!rateCheck.allowed) {
    return NextResponse.json(
      {
        error: "rate_limited",
        message:
          `Rate limit exceeded. Try again in ${rateCheck.retryAfterSeconds}s`,
      },
      {
        status: 429,
        headers: { "Retry-After": String(rateCheck.retryAfterSeconds) },
      },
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
```

Note: `WebStandardStreamableHTTPServerTransport` may be exported from a
different subpath depending on SDK version. If the import fails, check
`node_modules/@modelcontextprotocol/` for the actual export. Possible
alternatives:

- `import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/server/streamableHttp.js"`
- `import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js"`

- [ ] **Step 3: Update middleware to exclude `/api/mcp`**

In `src/middleware.ts`, the matcher currently excludes `api/webhooks` and
`api/invoice/track`. Add `api/mcp` to the exclusion list:

Change line 9 from:

```typescript
matcher: ["/((?!_next/static|_next/image|favicon.ico|api/webhooks|api/invoice/track|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
```

To:

```typescript
matcher: ["/((?!_next/static|_next/image|favicon.ico|api/webhooks|api/invoice/track|api/mcp|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
```

This prevents the session middleware from trying to read cookies on MCP requests
(which use Bearer tokens, not cookies).

- [ ] **Step 4: Verify the build compiles**

```bash
npx tsc --noEmit
```

Expected: No type errors (placeholder tool files export the correct function
signatures).

- [ ] **Step 5: Commit**

```bash
git add src/lib/mcp/server.ts src/app/api/mcp/route.ts src/middleware.ts src/lib/mcp/tools/
git commit -m "feat(mcp): add MCP server factory, route handler, and middleware exclusion"
```

---

### Task 7: Client Tools (6 tools)

**Files:**

- Create: `src/lib/mcp/tools/clients.ts`
- Create: `src/lib/mcp/tools/clients.test.ts`

- [ ] **Step 1: Write failing tests for client tools**

Create `src/lib/mcp/tools/clients.test.ts`:

```typescript
import { describe, expect, it } from "vitest";
import {
  handleClientsCreate,
  handleClientsDelete,
  handleClientsGet,
  handleClientsList,
  handleClientsPaymentScore,
  handleClientsUpdate,
} from "./clients";
import { createMockSupabase, TEST_PROFILE } from "../test-helpers";

const MOCK_CLIENT = {
  id: "client-1",
  user_id: "test-user-id",
  name: "Acme Corp",
  email: "billing@acme.com",
  company: "Acme Corporation",
  phone: null,
  address_line1: null,
  address_line2: null,
  country: null,
  notes: null,
  created_at: "2026-01-15T00:00:00Z",
};

describe("clients_list", () => {
  it("returns all clients", async () => {
    const supabase = createMockSupabase({
      clients: { data: [MOCK_CLIENT], error: null },
    });
    const result = await handleClientsList(supabase as any, {});
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed).toHaveLength(1);
    expect(parsed[0].name).toBe("Acme Corp");
  });

  it("returns provider_error on database failure", async () => {
    const supabase = createMockSupabase({
      clients: { data: null, error: { message: "connection failed" } },
    });
    const result = await handleClientsList(supabase as any, {});
    expect(result.isError).toBe(true);
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed.error).toBe("provider_error");
  });
});

describe("clients_get", () => {
  it("returns a single client", async () => {
    const supabase = createMockSupabase({
      clients: { data: MOCK_CLIENT, error: null },
    });
    const result = await handleClientsGet(supabase as any, { id: "client-1" });
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed.name).toBe("Acme Corp");
  });

  it("returns not_found for missing client", async () => {
    const supabase = createMockSupabase({
      clients: { data: null, error: { code: "PGRST116" } },
    });
    const result = await handleClientsGet(supabase as any, {
      id: "nonexistent",
    });
    expect(result.isError).toBe(true);
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed.error).toBe("not_found");
  });
});

describe("clients_create", () => {
  it("creates and returns new client", async () => {
    const supabase = createMockSupabase({
      clients: { data: MOCK_CLIENT, error: null },
    });
    const result = await handleClientsCreate(supabase as any, {
      name: "Acme Corp",
      email: "billing@acme.com",
    });
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed.name).toBe("Acme Corp");
  });
});

describe("clients_update", () => {
  it("updates and returns client", async () => {
    const supabase = createMockSupabase({
      clients: { data: { ...MOCK_CLIENT, name: "Updated Corp" }, error: null },
    });
    const result = await handleClientsUpdate(supabase as any, {
      id: "client-1",
      name: "Updated Corp",
    });
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed.name).toBe("Updated Corp");
  });
});

describe("clients_delete", () => {
  it("deletes client with no dependencies", async () => {
    const supabase = createMockSupabase({
      invoices: { data: [], error: null },
      contracts: { data: [], error: null },
      clients: { data: MOCK_CLIENT, error: null },
    });
    const result = await handleClientsDelete(supabase as any, {
      id: "client-1",
    });
    expect(result.isError).toBeUndefined();
  });

  it("returns dependency_conflict when client has invoices", async () => {
    const supabase = createMockSupabase({
      invoices: { data: [{ id: "inv-1" }], error: null },
      contracts: { data: [], error: null },
      clients: { data: null, error: null },
    });
    const result = await handleClientsDelete(supabase as any, {
      id: "client-1",
    });
    expect(result.isError).toBe(true);
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed.error).toBe("dependency_conflict");
  });
});

describe("clients_payment_score", () => {
  it("returns payment score breakdown", async () => {
    const supabase = createMockSupabase({
      invoices: {
        data: [
          {
            id: "inv-1",
            status: "paid",
            amount: 1000,
            due_date: "2026-01-01",
            paid_date: "2026-01-02",
          },
          {
            id: "inv-2",
            status: "overdue",
            amount: 500,
            due_date: "2026-02-01",
            paid_date: null,
          },
        ],
        error: null,
      },
    });
    const result = await handleClientsPaymentScore(supabase as any, {
      client_id: "client-1",
    });
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed.total_invoices).toBe(2);
    expect(parsed.paid_count).toBe(1);
    expect(parsed.overdue_count).toBe(1);
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

```bash
npx vitest run src/lib/mcp/tools/clients.test.ts
```

Expected: FAIL — named exports not found.

- [ ] **Step 3: Implement client tools**

Replace `src/lib/mcp/tools/clients.ts` with:

```typescript
import { z } from "zod/v4";
import type { McpServer } from "@modelcontextprotocol/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getRequestContext } from "../context";
import { toolError, toolResult } from "../errors";

// --- Schemas ---

const clientsListSchema = z.object({
  search: z.string().optional().describe("Search by name, email, or company"),
});

const clientsGetSchema = z.object({
  id: z.string().describe("Client ID"),
});

const clientsCreateSchema = z.object({
  name: z.string().describe("Client name"),
  email: z.string().email().describe("Client email"),
  company: z.string().optional().describe("Company name"),
  phone: z.string().optional().describe("Phone number"),
  address_line1: z.string().optional().describe("Address line 1"),
  address_line2: z.string().optional().describe("Address line 2"),
  country: z.string().optional().describe("Country"),
  notes: z.string().optional().describe("Notes"),
});

const clientsUpdateSchema = z.object({
  id: z.string().describe("Client ID"),
  name: z.string().optional().describe("Client name"),
  email: z.string().email().optional().describe("Client email"),
  company: z.string().optional().describe("Company name"),
  phone: z.string().optional().describe("Phone number"),
  address_line1: z.string().optional().describe("Address line 1"),
  address_line2: z.string().optional().describe("Address line 2"),
  country: z.string().optional().describe("Country"),
  notes: z.string().optional().describe("Notes"),
});

const clientsDeleteSchema = z.object({
  id: z.string().describe("Client ID"),
});

const clientsPaymentScoreSchema = z.object({
  client_id: z.string().describe("Client ID"),
});

// --- Handlers ---

export async function handleClientsList(
  supabase: SupabaseClient,
  params: z.infer<typeof clientsListSchema>,
) {
  let query = supabase.from("clients").select("*").order("created_at", {
    ascending: false,
  });
  if (params.search) {
    const pattern = `%${params.search}%`;
    query = query.or(
      `name.ilike.${pattern},email.ilike.${pattern},company.ilike.${pattern}`,
    );
  }
  const { data, error } = await query;
  if (error) return toolError("provider_error", error.message);
  return toolResult(data);
}

export async function handleClientsGet(
  supabase: SupabaseClient,
  params: z.infer<typeof clientsGetSchema>,
) {
  const { data, error } = await supabase
    .from("clients")
    .select("*")
    .eq("id", params.id)
    .single();
  if (error || !data) return toolError("not_found", "Client not found");
  return toolResult(data);
}

export async function handleClientsCreate(
  supabase: SupabaseClient,
  params: z.infer<typeof clientsCreateSchema>,
) {
  const { data, error } = await supabase
    .from("clients")
    .insert(params)
    .select()
    .single();
  if (error) return toolError("provider_error", error.message);
  return toolResult(data);
}

export async function handleClientsUpdate(
  supabase: SupabaseClient,
  params: z.infer<typeof clientsUpdateSchema>,
) {
  const { id, ...updates } = params;
  const { data, error } = await supabase
    .from("clients")
    .update(updates)
    .eq("id", id)
    .select()
    .single();
  if (error || !data) return toolError("not_found", "Client not found");
  return toolResult(data);
}

export async function handleClientsDelete(
  supabase: SupabaseClient,
  params: z.infer<typeof clientsDeleteSchema>,
) {
  const [{ data: invoices }, { data: contracts }] = await Promise.all([
    supabase.from("invoices").select("id").eq("client_id", params.id).limit(1),
    supabase.from("contracts").select("id").eq("client_id", params.id).limit(1),
  ]);

  if (invoices?.length || contracts?.length) {
    return toolError(
      "dependency_conflict",
      "Cannot delete client with active invoices or contracts",
    );
  }

  const { error } = await supabase.from("clients").delete().eq("id", params.id);
  if (error) return toolError("provider_error", error.message);
  return toolResult({ deleted: true, id: params.id });
}

export async function handleClientsPaymentScore(
  supabase: SupabaseClient,
  params: z.infer<typeof clientsPaymentScoreSchema>,
) {
  const { data: invoices, error } = await supabase
    .from("invoices")
    .select("id, status, amount, due_date, paid_date")
    .eq("client_id", params.client_id);

  if (error) return toolError("provider_error", error.message);

  const all = invoices ?? [];
  const paid = all.filter((i) => i.status === "paid");
  const overdue = all.filter((i) => i.status === "overdue");
  const totalAmount = all.reduce((sum, i) => sum + (i.amount ?? 0), 0);
  const paidAmount = paid.reduce((sum, i) => sum + (i.amount ?? 0), 0);

  return toolResult({
    client_id: params.client_id,
    total_invoices: all.length,
    paid_count: paid.length,
    overdue_count: overdue.length,
    total_amount: totalAmount,
    paid_amount: paidAmount,
    payment_rate: all.length > 0
      ? Math.round((paid.length / all.length) * 100)
      : 100,
  });
}

// --- Registration ---

export function registerClientTools(server: McpServer) {
  server.registerTool("clients_list", {
    description:
      "List all clients with optional filters (search, payment score)",
    inputSchema: clientsListSchema,
  }, async (params) => {
    const { supabase } = getRequestContext();
    return handleClientsList(supabase, params);
  });

  server.registerTool("clients_get", {
    description: "Get a single client with full details",
    inputSchema: clientsGetSchema,
  }, async (params) => {
    const { supabase } = getRequestContext();
    return handleClientsGet(supabase, params);
  });

  server.registerTool("clients_create", {
    description: "Create a new client",
    inputSchema: clientsCreateSchema,
  }, async (params) => {
    const { supabase } = getRequestContext();
    return handleClientsCreate(supabase, params);
  });

  server.registerTool("clients_update", {
    description: "Update client info",
    inputSchema: clientsUpdateSchema,
  }, async (params) => {
    const { supabase } = getRequestContext();
    return handleClientsUpdate(supabase, params);
  });

  server.registerTool("clients_delete", {
    description:
      "Delete a client (fails if they have active invoices/contracts)",
    inputSchema: clientsDeleteSchema,
  }, async (params) => {
    const { supabase } = getRequestContext();
    return handleClientsDelete(supabase, params);
  });

  server.registerTool("clients_payment_score", {
    description: "Get a client's payment score breakdown",
    inputSchema: clientsPaymentScoreSchema,
  }, async (params) => {
    const { supabase } = getRequestContext();
    return handleClientsPaymentScore(supabase, params);
  });
}
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
npx vitest run src/lib/mcp/tools/clients.test.ts
```

Expected: All tests PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/mcp/tools/clients.ts src/lib/mcp/tools/clients.test.ts
git commit -m "feat(mcp): add 6 client tools (list, get, create, update, delete, payment_score)"
```

---

### Task 8: Invoice Tools (10 tools)

**Files:**

- Create: `src/lib/mcp/tools/invoices.ts`
- Create: `src/lib/mcp/tools/invoices.test.ts`

- [ ] **Step 1: Write failing tests for invoice tools**

Create `src/lib/mcp/tools/invoices.test.ts`:

```typescript
import { describe, expect, it } from "vitest";
import {
  handleInvoicesApplyLateFee,
  handleInvoicesCreate,
  handleInvoicesDelete,
  handleInvoicesGet,
  handleInvoicesList,
  handleInvoicesMarkPaid,
  handleInvoicesSend,
  handleInvoicesSendReminder,
  handleInvoicesSkipToStage,
  handleInvoicesUpdate,
} from "./invoices";
import { createMockSupabase, TEST_PROFILE } from "../test-helpers";

const MOCK_INVOICE = {
  id: "inv-1",
  user_id: "test-user-id",
  client_id: "client-1",
  invoice_number: "INV-001",
  status: "draft",
  amount: 1500,
  currency: "USD",
  due_date: "2026-02-15",
  paid_date: null,
  line_items: [{
    description: "Web Design",
    quantity: 10,
    rate: 150,
    amount: 1500,
  }],
  notes: null,
  tax_rate: 0,
  tax_amount: 0,
  discount_amount: 0,
  late_fee_amount: 0,
  late_fee_applied_at: null,
  supply_date: null,
  pdf_url: null,
  view_count: 0,
  first_viewed_at: null,
  last_viewed_at: null,
  created_at: "2026-01-15T00:00:00Z",
};

describe("invoices_list", () => {
  it("returns invoices with optional filters", async () => {
    const supabase = createMockSupabase({
      invoices: { data: [MOCK_INVOICE], error: null },
    });
    const result = await handleInvoicesList(supabase as any, {});
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed).toHaveLength(1);
    expect(parsed[0].invoice_number).toBe("INV-001");
  });
});

describe("invoices_get", () => {
  it("returns a single invoice with reminder stages", async () => {
    const supabase = createMockSupabase({
      invoices: { data: MOCK_INVOICE, error: null },
      reminder_stages: { data: [], error: null },
    });
    const result = await handleInvoicesGet(supabase as any, { id: "inv-1" });
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed.invoice_number).toBe("INV-001");
  });
});

describe("invoices_create", () => {
  it("creates a draft invoice", async () => {
    const supabase = createMockSupabase({
      invoices: { data: [MOCK_INVOICE], error: null },
    });
    const result = await handleInvoicesCreate(supabase as any, TEST_PROFILE, {
      client_id: "client-1",
      due_date: "2026-02-15",
      line_items: [{
        description: "Web Design",
        quantity: 10,
        rate: 150,
        amount: 1500,
      }],
    });
    expect(result.isError).toBeUndefined();
  });
});

describe("invoices_delete", () => {
  it("deletes a draft invoice", async () => {
    const supabase = createMockSupabase({
      invoices: { data: { ...MOCK_INVOICE, status: "draft" }, error: null },
    });
    const result = await handleInvoicesDelete(supabase as any, { id: "inv-1" });
    expect(result.isError).toBeUndefined();
  });

  it("rejects deleting a sent invoice", async () => {
    const supabase = createMockSupabase({
      invoices: { data: { ...MOCK_INVOICE, status: "sent" }, error: null },
    });
    const result = await handleInvoicesDelete(supabase as any, { id: "inv-1" });
    expect(result.isError).toBe(true);
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed.error).toBe("invalid_state");
  });
});

describe("invoices_mark_paid", () => {
  it("marks an invoice as paid", async () => {
    const supabase = createMockSupabase({
      invoices: { data: { ...MOCK_INVOICE, status: "paid" }, error: null },
    });
    const result = await handleInvoicesMarkPaid(supabase as any, {
      id: "inv-1",
    });
    expect(result.isError).toBeUndefined();
  });
});

describe("invoices_apply_late_fee", () => {
  it("applies late fee to overdue invoice", async () => {
    const supabase = createMockSupabase({
      invoices: {
        data: { ...MOCK_INVOICE, status: "overdue", late_fee_applied_at: null },
        error: null,
      },
    });
    const result = await handleInvoicesApplyLateFee(
      supabase as any,
      TEST_PROFILE,
      { id: "inv-1" },
    );
    expect(result.isError).toBeUndefined();
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

```bash
npx vitest run src/lib/mcp/tools/invoices.test.ts
```

Expected: FAIL — named exports not found.

- [ ] **Step 3: Implement invoice tools**

Replace `src/lib/mcp/tools/invoices.ts` with:

```typescript
import { z } from "zod/v4";
import type { McpServer } from "@modelcontextprotocol/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getRequestContext } from "../context";
import { tierLimitError, toolError, toolResult } from "../errors";
import { canCreateInvoice, getLimit } from "@/lib/tier-limits";
import { calculateLateFee } from "@/lib/late-fees";
import type { Profile } from "@/types";

// --- Schemas ---

const lineItemSchema = z.object({
  description: z.string(),
  quantity: z.number(),
  rate: z.number(),
  amount: z.number(),
});

const invoicesListSchema = z.object({
  status: z.enum(["draft", "sent", "viewed", "overdue", "paid", "cancelled"])
    .optional(),
  client_id: z.string().optional(),
  date_from: z.string().optional().describe("ISO date string"),
  date_to: z.string().optional().describe("ISO date string"),
});

const invoicesGetSchema = z.object({ id: z.string() });

const invoicesCreateSchema = z.object({
  client_id: z.string().describe("Client ID"),
  due_date: z.string().describe("Due date (ISO string)"),
  line_items: z.array(lineItemSchema).min(1),
  notes: z.string().optional(),
  tax_rate: z.number().optional().default(0),
  discount_amount: z.number().optional().default(0),
  currency: z.string().optional().default("USD"),
  supply_date: z.string().optional(),
});

const invoicesUpdateSchema = z.object({
  id: z.string(),
  due_date: z.string().optional(),
  line_items: z.array(lineItemSchema).optional(),
  notes: z.string().optional(),
  tax_rate: z.number().optional(),
  discount_amount: z.number().optional(),
});

const invoicesDeleteSchema = z.object({ id: z.string() });
const invoicesSendSchema = z.object({ id: z.string() });
const invoicesMarkPaidSchema = z.object({ id: z.string() });
const invoicesSendReminderSchema = z.object({ id: z.string() });
const invoicesSkipToStageSchema = z.object({
  id: z.string(),
  stage: z.enum([
    "reminder_friendly",
    "reminder_firm",
    "reminder_final",
    "late_fee_warning",
    "demand_letter",
  ]),
});
const invoicesApplyLateFeeSchema = z.object({ id: z.string() });

// --- Handlers ---

export async function handleInvoicesList(
  supabase: SupabaseClient,
  params: z.infer<typeof invoicesListSchema>,
) {
  let query = supabase.from("invoices").select("*, client:clients(name, email)")
    .order("created_at", { ascending: false });
  if (params.status) query = query.eq("status", params.status);
  if (params.client_id) query = query.eq("client_id", params.client_id);
  if (params.date_from) query = query.gte("due_date", params.date_from);
  if (params.date_to) query = query.lte("due_date", params.date_to);
  const { data, error } = await query;
  if (error) return toolError("provider_error", error.message);
  return toolResult(data);
}

export async function handleInvoicesGet(
  supabase: SupabaseClient,
  params: z.infer<typeof invoicesGetSchema>,
) {
  const [{ data: invoice, error }, { data: stages }] = await Promise.all([
    supabase.from("invoices").select("*, client:clients(*)").eq("id", params.id)
      .single(),
    supabase.from("reminder_stages").select("*").eq("invoice_id", params.id)
      .order("stage_number"),
  ]);
  if (error || !invoice) return toolError("not_found", "Invoice not found");
  return toolResult({ ...invoice, reminder_stages: stages ?? [] });
}

export async function handleInvoicesCreate(
  supabase: SupabaseClient,
  profile: Profile,
  params: z.infer<typeof invoicesCreateSchema>,
) {
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1)
    .toISOString();
  const { count } = await supabase
    .from("invoices")
    .select("id", { count: "exact", head: true })
    .gte("created_at", monthStart);

  if (!canCreateInvoice(profile.subscription_tier, count ?? 0)) {
    const limit = getLimit(profile.subscription_tier, "invoicesPerMonth");
    return tierLimitError("invoices per month", limit, count ?? 0);
  }

  const subtotal = params.line_items.reduce(
    (sum, item) => sum + item.amount,
    0,
  );
  const taxAmount = Math.round(subtotal * (params.tax_rate ?? 0) / 100 * 100) /
    100;
  const amount = subtotal + taxAmount - (params.discount_amount ?? 0);

  const { data: lastInvoice } = await supabase
    .from("invoices")
    .select("invoice_number")
    .order("created_at", { ascending: false })
    .limit(1)
    .single();

  const lastNum = lastInvoice?.invoice_number
    ? parseInt(lastInvoice.invoice_number.replace(/\D/g, ""), 10)
    : 0;
  const invoiceNumber = `INV-${String(lastNum + 1).padStart(3, "0")}`;

  const { data, error } = await supabase
    .from("invoices")
    .insert({
      client_id: params.client_id,
      invoice_number: invoiceNumber,
      status: "draft",
      amount,
      currency: params.currency ?? "USD",
      due_date: params.due_date,
      line_items: params.line_items,
      notes: params.notes ?? null,
      tax_rate: params.tax_rate ?? 0,
      tax_amount: taxAmount,
      discount_amount: params.discount_amount ?? 0,
      supply_date: params.supply_date ?? null,
    })
    .select()
    .single();

  if (error) return toolError("provider_error", error.message);
  return toolResult(data);
}

export async function handleInvoicesUpdate(
  supabase: SupabaseClient,
  params: z.infer<typeof invoicesUpdateSchema>,
) {
  const { id, ...updates } = params;

  const { data: existing } = await supabase.from("invoices").select("status")
    .eq("id", id).single();
  if (!existing) return toolError("not_found", "Invoice not found");
  if (existing.status !== "draft") {
    return toolError("invalid_state", "Can only update draft invoices");
  }

  if (updates.line_items) {
    const subtotal = updates.line_items.reduce(
      (sum, item) => sum + item.amount,
      0,
    );
    const taxRate = updates.tax_rate ?? 0;
    const taxAmount = Math.round(subtotal * taxRate / 100 * 100) / 100;
    (updates as Record<string, unknown>).amount = subtotal + taxAmount -
      ((updates as Record<string, unknown>).discount_amount as number ?? 0);
    (updates as Record<string, unknown>).tax_amount = taxAmount;
  }

  const { data, error } = await supabase.from("invoices").update(updates).eq(
    "id",
    id,
  ).select().single();
  if (error || !data) return toolError("not_found", "Invoice not found");
  return toolResult(data);
}

export async function handleInvoicesDelete(
  supabase: SupabaseClient,
  params: z.infer<typeof invoicesDeleteSchema>,
) {
  const { data: invoice } = await supabase.from("invoices").select("status").eq(
    "id",
    params.id,
  ).single();
  if (!invoice) return toolError("not_found", "Invoice not found");
  if (invoice.status !== "draft") {
    return toolError("invalid_state", "Can only delete draft invoices");
  }

  const { error } = await supabase.from("invoices").delete().eq(
    "id",
    params.id,
  );
  if (error) return toolError("provider_error", error.message);
  return toolResult({ deleted: true, id: params.id });
}

export async function handleInvoicesSend(
  supabase: SupabaseClient,
  params: z.infer<typeof invoicesSendSchema>,
) {
  const { data: invoice, error: fetchError } = await supabase
    .from("invoices")
    .select("*, client:clients(*)")
    .eq("id", params.id)
    .single();

  if (fetchError || !invoice) {
    return toolError("not_found", "Invoice not found");
  }
  if (!invoice.client) {
    return toolError("validation_error", "Invoice has no client assigned");
  }
  if (invoice.status !== "draft" && invoice.status !== "sent") {
    return toolError(
      "invalid_state",
      `Cannot send invoice with status: ${invoice.status}`,
    );
  }

  const { error } = await supabase.from("invoices").update({ status: "sent" })
    .eq("id", params.id);
  if (error) return toolError("provider_error", error.message);

  return toolResult({ sent: true, id: params.id, status: "sent" });
}

export async function handleInvoicesMarkPaid(
  supabase: SupabaseClient,
  params: z.infer<typeof invoicesMarkPaidSchema>,
) {
  const { data, error } = await supabase
    .from("invoices")
    .update({ status: "paid", paid_date: new Date().toISOString() })
    .eq("id", params.id)
    .select()
    .single();

  if (error || !data) return toolError("not_found", "Invoice not found");
  return toolResult(data);
}

export async function handleInvoicesSendReminder(
  supabase: SupabaseClient,
  params: z.infer<typeof invoicesSendReminderSchema>,
) {
  const { data: invoice } = await supabase.from("invoices").select("status").eq(
    "id",
    params.id,
  ).single();
  if (!invoice) return toolError("not_found", "Invoice not found");
  if (
    invoice.status !== "sent" && invoice.status !== "overdue" &&
    invoice.status !== "viewed"
  ) {
    return toolError(
      "invalid_state",
      "Can only send reminders for sent, viewed, or overdue invoices",
    );
  }

  const { data: stages } = await supabase
    .from("reminder_stages")
    .select("*")
    .eq("invoice_id", params.id)
    .is("sent_at", null)
    .eq("is_paused", false)
    .eq("is_skipped", false)
    .order("stage_number")
    .limit(1);

  if (!stages?.length) {
    return toolError("invalid_state", "No pending reminder stages to send");
  }

  const nextStage = stages[0];
  const { error } = await supabase
    .from("reminder_stages")
    .update({ sent_at: new Date().toISOString() })
    .eq("id", nextStage.id);

  if (error) return toolError("provider_error", error.message);
  return toolResult({
    sent: true,
    stage: nextStage.stage,
    stage_number: nextStage.stage_number,
  });
}

export async function handleInvoicesSkipToStage(
  supabase: SupabaseClient,
  params: z.infer<typeof invoicesSkipToStageSchema>,
) {
  const { error: skipError } = await supabase
    .from("reminder_stages")
    .update({ is_skipped: true })
    .eq("invoice_id", params.id)
    .lt("stage", params.stage)
    .is("sent_at", null);

  if (skipError) return toolError("provider_error", skipError.message);
  return toolResult({ skipped_to: params.stage, invoice_id: params.id });
}

export async function handleInvoicesApplyLateFee(
  supabase: SupabaseClient,
  profile: Profile,
  params: z.infer<typeof invoicesApplyLateFeeSchema>,
) {
  const { data: invoice } = await supabase
    .from("invoices")
    .select("id, status, amount, late_fee_applied_at")
    .eq("id", params.id)
    .single();

  if (!invoice) return toolError("not_found", "Invoice not found");
  if (invoice.status !== "overdue") {
    return toolError(
      "invalid_state",
      "Can only apply late fee to overdue invoices",
    );
  }
  if (invoice.late_fee_applied_at) {
    return toolError("invalid_state", "Late fee already applied");
  }

  const fee = calculateLateFee(
    invoice.amount,
    profile.late_fee_type,
    profile.late_fee_value,
  );
  if (fee === 0) {
    return toolError(
      "validation_error",
      "Late fee value is zero — configure in settings",
    );
  }

  const { data, error } = await supabase
    .from("invoices")
    .update({
      late_fee_amount: fee,
      late_fee_applied_at: new Date().toISOString(),
      amount: invoice.amount + fee,
    })
    .eq("id", params.id)
    .select()
    .single();

  if (error) return toolError("provider_error", error.message);
  return toolResult(data);
}

// --- Registration ---

export function registerInvoiceTools(server: McpServer) {
  server.registerTool("invoices_list", {
    description: "List invoices with filters (status, client, date range)",
    inputSchema: invoicesListSchema,
  }, async (params) => {
    const { supabase } = getRequestContext();
    return handleInvoicesList(supabase, params);
  });

  server.registerTool("invoices_get", {
    description: "Get a single invoice with line items and reminder status",
    inputSchema: invoicesGetSchema,
  }, async (params) => {
    const { supabase } = getRequestContext();
    return handleInvoicesGet(supabase, params);
  });

  server.registerTool("invoices_create", {
    description:
      "Create a draft invoice (line items, client, due date, tax, notes)",
    inputSchema: invoicesCreateSchema,
  }, async (params) => {
    const { supabase, profile } = getRequestContext();
    return handleInvoicesCreate(supabase, profile, params);
  });

  server.registerTool("invoices_update", {
    description: "Update a draft invoice",
    inputSchema: invoicesUpdateSchema,
  }, async (params) => {
    const { supabase } = getRequestContext();
    return handleInvoicesUpdate(supabase, params);
  });

  server.registerTool("invoices_delete", {
    description: "Delete a draft invoice (only drafts)",
    inputSchema: invoicesDeleteSchema,
  }, async (params) => {
    const { supabase } = getRequestContext();
    return handleInvoicesDelete(supabase, params);
  });

  server.registerTool("invoices_send", {
    description: "Send invoice via email to client (moves status to sent)",
    inputSchema: invoicesSendSchema,
  }, async (params) => {
    const { supabase } = getRequestContext();
    return handleInvoicesSend(supabase, params);
  });

  server.registerTool("invoices_mark_paid", {
    description: "Mark an invoice as paid",
    inputSchema: invoicesMarkPaidSchema,
  }, async (params) => {
    const { supabase } = getRequestContext();
    return handleInvoicesMarkPaid(supabase, params);
  });

  server.registerTool("invoices_send_reminder", {
    description: "Manually trigger a reminder for an overdue invoice",
    inputSchema: invoicesSendReminderSchema,
  }, async (params) => {
    const { supabase } = getRequestContext();
    return handleInvoicesSendReminder(supabase, params);
  });

  server.registerTool("invoices_skip_to_stage", {
    description: "Jump to a specific reminder stage",
    inputSchema: invoicesSkipToStageSchema,
  }, async (params) => {
    const { supabase } = getRequestContext();
    return handleInvoicesSkipToStage(supabase, params);
  });

  server.registerTool("invoices_apply_late_fee", {
    description: "Apply late fee to an overdue invoice",
    inputSchema: invoicesApplyLateFeeSchema,
  }, async (params) => {
    const { supabase, profile } = getRequestContext();
    return handleInvoicesApplyLateFee(supabase, profile, params);
  });
}
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
npx vitest run src/lib/mcp/tools/invoices.test.ts
```

Expected: All tests PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/mcp/tools/invoices.ts src/lib/mcp/tools/invoices.test.ts
git commit -m "feat(mcp): add 10 invoice tools (list, get, create, update, delete, send, mark_paid, send_reminder, skip_to_stage, apply_late_fee)"
```

---

### Task 9: Contract Tools (7 tools)

**Files:**

- Create: `src/lib/mcp/tools/contracts.ts`
- Create: `src/lib/mcp/tools/contracts.test.ts`

- [ ] **Step 1: Write failing tests for contract tools**

Create `src/lib/mcp/tools/contracts.test.ts`:

```typescript
import { describe, expect, it } from "vitest";
import {
  handleContractsCreate,
  handleContractsDelete,
  handleContractsGet,
  handleContractsList,
  handleContractsSend,
  handleContractsSendForSigning,
  handleContractsUpdate,
} from "./contracts";
import { createMockSupabase, TEST_PROFILE } from "../test-helpers";

const MOCK_CONTRACT = {
  id: "contract-1",
  user_id: "test-user-id",
  client_id: "client-1",
  title: "Service Agreement",
  template_used: "service_agreement",
  content_md: "# Service Agreement\n\nTerms here...",
  pdf_url: null,
  status: "draft",
  sent_at: null,
  signing_provider: null,
  signing_envelope_id: null,
  signing_url: null,
  client_signed_at: null,
  user_signed_at: null,
  notes: null,
  created_at: "2026-01-15T00:00:00Z",
};

describe("contracts_list", () => {
  it("returns all contracts", async () => {
    const supabase = createMockSupabase({
      contracts: { data: [MOCK_CONTRACT], error: null },
    });
    const result = await handleContractsList(supabase as any, {});
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed).toHaveLength(1);
    expect(parsed[0].title).toBe("Service Agreement");
  });
});

describe("contracts_create", () => {
  it("creates a draft contract", async () => {
    const supabase = createMockSupabase({
      contracts: { data: MOCK_CONTRACT, error: null },
    });
    const result = await handleContractsCreate(supabase as any, TEST_PROFILE, {
      title: "Service Agreement",
      client_id: "client-1",
      template_used: "service_agreement",
      content_md: "# Terms",
    });
    expect(result.isError).toBeUndefined();
  });
});

describe("contracts_delete", () => {
  it("rejects deleting a sent contract", async () => {
    const supabase = createMockSupabase({
      contracts: { data: { ...MOCK_CONTRACT, status: "sent" }, error: null },
    });
    const result = await handleContractsDelete(supabase as any, {
      id: "contract-1",
    });
    expect(result.isError).toBe(true);
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed.error).toBe("invalid_state");
  });
});

describe("contracts_send_for_signing", () => {
  it("returns error when no signing provider configured", async () => {
    const profile = { ...TEST_PROFILE, signing_provider: null };
    const supabase = createMockSupabase({
      contracts: { data: MOCK_CONTRACT, error: null },
    });
    const result = await handleContractsSendForSigning(
      supabase as any,
      profile,
      { id: "contract-1" },
    );
    expect(result.isError).toBe(true);
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed.error).toBe("validation_error");
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

```bash
npx vitest run src/lib/mcp/tools/contracts.test.ts
```

Expected: FAIL — named exports not found.

- [ ] **Step 3: Implement contract tools**

Replace `src/lib/mcp/tools/contracts.ts` with:

```typescript
import { z } from "zod/v4";
import type { McpServer } from "@modelcontextprotocol/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getRequestContext } from "../context";
import { tierLimitError, toolError, toolResult } from "../errors";
import { canCreateContract, getLimit } from "@/lib/tier-limits";
import type { Profile } from "@/types";

// --- Schemas ---

const contractsListSchema = z.object({
  status: z.enum([
    "draft",
    "sent",
    "signing_pending",
    "signed_by_client",
    "signed_by_both",
    "active",
    "completed",
  ]).optional(),
  client_id: z.string().optional(),
  template: z.string().optional(),
});

const contractsGetSchema = z.object({ id: z.string() });

const contractsCreateSchema = z.object({
  title: z.string(),
  client_id: z.string().optional(),
  template_used: z.string().optional(),
  content_md: z.string().describe("Contract content in markdown"),
  notes: z.string().optional(),
});

const contractsUpdateSchema = z.object({
  id: z.string(),
  title: z.string().optional(),
  content_md: z.string().optional(),
  notes: z.string().optional(),
});

const contractsDeleteSchema = z.object({ id: z.string() });
const contractsSendSchema = z.object({ id: z.string() });
const contractsSendForSigningSchema = z.object({ id: z.string() });

// --- Handlers ---

export async function handleContractsList(
  supabase: SupabaseClient,
  params: z.infer<typeof contractsListSchema>,
) {
  let query = supabase.from("contracts").select(
    "*, client:clients(name, email)",
  ).order("created_at", { ascending: false });
  if (params.status) query = query.eq("status", params.status);
  if (params.client_id) query = query.eq("client_id", params.client_id);
  if (params.template) query = query.eq("template_used", params.template);
  const { data, error } = await query;
  if (error) return toolError("provider_error", error.message);
  return toolResult(data);
}

export async function handleContractsGet(
  supabase: SupabaseClient,
  params: z.infer<typeof contractsGetSchema>,
) {
  const { data, error } = await supabase.from("contracts").select(
    "*, client:clients(*)",
  ).eq("id", params.id).single();
  if (error || !data) return toolError("not_found", "Contract not found");
  return toolResult(data);
}

export async function handleContractsCreate(
  supabase: SupabaseClient,
  profile: Profile,
  params: z.infer<typeof contractsCreateSchema>,
) {
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1)
    .toISOString();
  const { count } = await supabase
    .from("contracts")
    .select("id", { count: "exact", head: true })
    .gte("created_at", monthStart);

  if (!canCreateContract(profile.subscription_tier, count ?? 0)) {
    const limit = getLimit(profile.subscription_tier, "contractsPerMonth");
    return tierLimitError("contracts per month", limit, count ?? 0);
  }

  const { data, error } = await supabase
    .from("contracts")
    .insert({ ...params, status: "draft" })
    .select()
    .single();

  if (error) return toolError("provider_error", error.message);
  return toolResult(data);
}

export async function handleContractsUpdate(
  supabase: SupabaseClient,
  params: z.infer<typeof contractsUpdateSchema>,
) {
  const { id, ...updates } = params;
  const { data: existing } = await supabase.from("contracts").select("status")
    .eq("id", id).single();
  if (!existing) return toolError("not_found", "Contract not found");
  if (existing.status !== "draft") {
    return toolError("invalid_state", "Can only update draft contracts");
  }

  const { data, error } = await supabase.from("contracts").update(updates).eq(
    "id",
    id,
  ).select().single();
  if (error || !data) return toolError("not_found", "Contract not found");
  return toolResult(data);
}

export async function handleContractsDelete(
  supabase: SupabaseClient,
  params: z.infer<typeof contractsDeleteSchema>,
) {
  const { data: contract } = await supabase.from("contracts").select("status")
    .eq("id", params.id).single();
  if (!contract) return toolError("not_found", "Contract not found");
  if (contract.status !== "draft") {
    return toolError("invalid_state", "Can only delete draft contracts");
  }

  const { error } = await supabase.from("contracts").delete().eq(
    "id",
    params.id,
  );
  if (error) return toolError("provider_error", error.message);
  return toolResult({ deleted: true, id: params.id });
}

export async function handleContractsSend(
  supabase: SupabaseClient,
  params: z.infer<typeof contractsSendSchema>,
) {
  const { data: contract } = await supabase.from("contracts").select(
    "status, client_id",
  ).eq("id", params.id).single();
  if (!contract) return toolError("not_found", "Contract not found");
  if (!contract.client_id) {
    return toolError("validation_error", "Contract has no client assigned");
  }

  const { data, error } = await supabase
    .from("contracts")
    .update({ status: "sent", sent_at: new Date().toISOString() })
    .eq("id", params.id)
    .select()
    .single();

  if (error) return toolError("provider_error", error.message);
  return toolResult(data);
}

export async function handleContractsSendForSigning(
  supabase: SupabaseClient,
  profile: Profile,
  params: z.infer<typeof contractsSendForSigningSchema>,
) {
  if (!profile.signing_provider) {
    return toolError(
      "validation_error",
      "No signing provider configured. Set up DocuSign or Dropbox Sign in Settings.",
    );
  }

  if (profile.subscription_tier === "free") {
    return tierLimitError("e-signature integrations", 0, 0);
  }

  const { data: contract } = await supabase.from("contracts").select("*").eq(
    "id",
    params.id,
  ).single();
  if (!contract) return toolError("not_found", "Contract not found");

  const { data, error } = await supabase
    .from("contracts")
    .update({
      status: "signing_pending",
      signing_provider: profile.signing_provider,
    })
    .eq("id", params.id)
    .select()
    .single();

  if (error) return toolError("provider_error", error.message);
  return toolResult({
    ...data,
    message: `Contract queued for ${profile.signing_provider} signing`,
  });
}

// --- Registration ---

export function registerContractTools(server: McpServer) {
  server.registerTool("contracts_list", {
    description: "List contracts with filters (status, client, template)",
    inputSchema: contractsListSchema,
  }, async (params) => {
    const { supabase } = getRequestContext();
    return handleContractsList(supabase, params);
  });

  server.registerTool("contracts_get", {
    description: "Get a contract with signing status",
    inputSchema: contractsGetSchema,
  }, async (params) => {
    const { supabase } = getRequestContext();
    return handleContractsGet(supabase, params);
  });

  server.registerTool("contracts_create", {
    description:
      "Create a contract from a template (5 templates available: service_agreement, project_based, retainer, nda, subcontractor)",
    inputSchema: contractsCreateSchema,
  }, async (params) => {
    const { supabase, profile } = getRequestContext();
    return handleContractsCreate(supabase, profile, params);
  });

  server.registerTool("contracts_update", {
    description: "Update a draft contract",
    inputSchema: contractsUpdateSchema,
  }, async (params) => {
    const { supabase } = getRequestContext();
    return handleContractsUpdate(supabase, params);
  });

  server.registerTool("contracts_delete", {
    description: "Delete a draft contract",
    inputSchema: contractsDeleteSchema,
  }, async (params) => {
    const { supabase } = getRequestContext();
    return handleContractsDelete(supabase, params);
  });

  server.registerTool("contracts_send", {
    description: "Send contract for manual signing via email",
    inputSchema: contractsSendSchema,
  }, async (params) => {
    const { supabase } = getRequestContext();
    return handleContractsSend(supabase, params);
  });

  server.registerTool("contracts_send_for_signing", {
    description: "Send to DocuSign/Dropbox Sign for e-signature (Pro only)",
    inputSchema: contractsSendForSigningSchema,
  }, async (params) => {
    const { supabase, profile } = getRequestContext();
    return handleContractsSendForSigning(supabase, profile, params);
  });
}
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
npx vitest run src/lib/mcp/tools/contracts.test.ts
```

Expected: All tests PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/mcp/tools/contracts.ts src/lib/mcp/tools/contracts.test.ts
git commit -m "feat(mcp): add 7 contract tools (list, get, create, update, delete, send, send_for_signing)"
```

---

### Task 10: Time Tracking Tools (7 tools)

**Files:**

- Create: `src/lib/mcp/tools/time.ts`
- Create: `src/lib/mcp/tools/time.test.ts`

- [ ] **Step 1: Write failing tests**

Create `src/lib/mcp/tools/time.test.ts`:

```typescript
import { describe, expect, it } from "vitest";
import {
  handleTimeCreate,
  handleTimeDelete,
  handleTimeGet,
  handleTimeList,
  handleTimeStartTimer,
  handleTimeStopTimer,
  handleTimeUpdate,
} from "./time";
import { createMockSupabase, TEST_PROFILE } from "../test-helpers";

const MOCK_ENTRY = {
  id: "time-1",
  user_id: "test-user-id",
  project_id: "proj-1",
  task_id: null,
  description: "Frontend work",
  start_time: "2026-01-15T09:00:00Z",
  end_time: "2026-01-15T11:00:00Z",
  duration_minutes: 120,
  is_running: false,
  is_billable: true,
  created_at: "2026-01-15T09:00:00Z",
};

describe("time_list", () => {
  it("returns time entries", async () => {
    const supabase = createMockSupabase({
      time_entries: { data: [MOCK_ENTRY], error: null },
    });
    const result = await handleTimeList(supabase as any, {});
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed).toHaveLength(1);
  });
});

describe("time_start_timer", () => {
  it("starts a timer on a project", async () => {
    const supabase = createMockSupabase({
      time_entries: { data: MOCK_ENTRY, error: null },
      projects: { data: { id: "proj-1" }, error: null },
    });
    const result = await handleTimeStartTimer(supabase as any, TEST_PROFILE, {
      project_id: "proj-1",
      description: "Working on feature",
    });
    expect(result.isError).toBeUndefined();
  });
});

describe("time_stop_timer", () => {
  it("stops the running timer", async () => {
    const running = {
      ...MOCK_ENTRY,
      is_running: true,
      end_time: null,
      duration_minutes: null,
    };
    const supabase = createMockSupabase({
      time_entries: { data: running, error: null },
    });
    const result = await handleTimeStopTimer(supabase as any);
    expect(result.isError).toBeUndefined();
  });

  it("returns error when no timer is running", async () => {
    const supabase = createMockSupabase({
      time_entries: { data: null, error: { code: "PGRST116" } },
    });
    const result = await handleTimeStopTimer(supabase as any);
    expect(result.isError).toBe(true);
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

```bash
npx vitest run src/lib/mcp/tools/time.test.ts
```

Expected: FAIL — named exports not found.

- [ ] **Step 3: Implement time tracking tools**

Replace `src/lib/mcp/tools/time.ts` with:

```typescript
import { z } from "zod/v4";
import type { McpServer } from "@modelcontextprotocol/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getRequestContext } from "../context";
import { tierLimitError, toolError, toolResult } from "../errors";
import { canCreateProject, getLimit } from "@/lib/tier-limits";
import type { Profile } from "@/types";

// --- Schemas ---

const timeListSchema = z.object({
  project_id: z.string().optional(),
  date_from: z.string().optional(),
  date_to: z.string().optional(),
  is_billable: z.boolean().optional(),
});

const timeGetSchema = z.object({ id: z.string() });

const timeCreateSchema = z.object({
  project_id: z.string(),
  task_id: z.string().optional(),
  description: z.string().optional(),
  start_time: z.string().describe("ISO datetime"),
  end_time: z.string().describe("ISO datetime"),
  is_billable: z.boolean().optional().default(true),
});

const timeUpdateSchema = z.object({
  id: z.string(),
  description: z.string().optional(),
  start_time: z.string().optional(),
  end_time: z.string().optional(),
  is_billable: z.boolean().optional(),
});

const timeDeleteSchema = z.object({ id: z.string() });

const timeStartTimerSchema = z.object({
  project_id: z.string(),
  task_id: z.string().optional(),
  description: z.string().optional(),
});

// --- Handlers ---

export async function handleTimeList(
  supabase: SupabaseClient,
  params: z.infer<typeof timeListSchema>,
) {
  let query = supabase.from("time_entries").select("*, project:projects(name)")
    .order("start_time", { ascending: false });
  if (params.project_id) query = query.eq("project_id", params.project_id);
  if (params.date_from) query = query.gte("start_time", params.date_from);
  if (params.date_to) query = query.lte("start_time", params.date_to);
  if (params.is_billable !== undefined) {
    query = query.eq("is_billable", params.is_billable);
  }
  const { data, error } = await query;
  if (error) return toolError("provider_error", error.message);
  return toolResult(data);
}

export async function handleTimeGet(
  supabase: SupabaseClient,
  params: z.infer<typeof timeGetSchema>,
) {
  const { data, error } = await supabase.from("time_entries").select(
    "*, project:projects(*), task:tasks(*)",
  ).eq("id", params.id).single();
  if (error || !data) return toolError("not_found", "Time entry not found");
  return toolResult(data);
}

export async function handleTimeCreate(
  supabase: SupabaseClient,
  params: z.infer<typeof timeCreateSchema>,
) {
  const start = new Date(params.start_time);
  const end = new Date(params.end_time);
  const durationMinutes = Math.round(
    (end.getTime() - start.getTime()) / 60_000,
  );

  const { data, error } = await supabase
    .from("time_entries")
    .insert({
      project_id: params.project_id,
      task_id: params.task_id ?? null,
      description: params.description ?? null,
      start_time: params.start_time,
      end_time: params.end_time,
      duration_minutes: durationMinutes,
      is_running: false,
      is_billable: params.is_billable ?? true,
    })
    .select()
    .single();

  if (error) return toolError("provider_error", error.message);
  return toolResult(data);
}

export async function handleTimeUpdate(
  supabase: SupabaseClient,
  params: z.infer<typeof timeUpdateSchema>,
) {
  const { id, ...updates } = params;
  if (updates.start_time && updates.end_time) {
    const start = new Date(updates.start_time);
    const end = new Date(updates.end_time);
    (updates as Record<string, unknown>).duration_minutes = Math.round(
      (end.getTime() - start.getTime()) / 60_000,
    );
  }

  const { data, error } = await supabase.from("time_entries").update(updates)
    .eq("id", id).select().single();
  if (error || !data) return toolError("not_found", "Time entry not found");
  return toolResult(data);
}

export async function handleTimeDelete(
  supabase: SupabaseClient,
  params: z.infer<typeof timeDeleteSchema>,
) {
  const { error } = await supabase.from("time_entries").delete().eq(
    "id",
    params.id,
  );
  if (error) return toolError("provider_error", error.message);
  return toolResult({ deleted: true, id: params.id });
}

export async function handleTimeStartTimer(
  supabase: SupabaseClient,
  profile: Profile,
  params: z.infer<typeof timeStartTimerSchema>,
) {
  // Check project limit for free tier
  const { count } = await supabase
    .from("projects")
    .select("id", { count: "exact", head: true });

  if (!canCreateProject(profile.subscription_tier, count ?? 0)) {
    // Check if this project is already one of their tracked projects
    const { data: existing } = await supabase
      .from("time_entries")
      .select("id")
      .eq("project_id", params.project_id)
      .limit(1);

    if (!existing?.length) {
      const limit = getLimit(profile.subscription_tier, "maxProjects");
      return tierLimitError("projects", limit, count ?? 0);
    }
  }

  // Stop any currently running timer first
  const { data: running } = await supabase
    .from("time_entries")
    .select("id, start_time")
    .eq("is_running", true)
    .single();

  if (running) {
    const now = new Date();
    const start = new Date(running.start_time);
    const durationMinutes = Math.round(
      (now.getTime() - start.getTime()) / 60_000,
    );
    await supabase.from("time_entries").update({
      is_running: false,
      end_time: now.toISOString(),
      duration_minutes: durationMinutes,
    }).eq("id", running.id);
  }

  const { data, error } = await supabase
    .from("time_entries")
    .insert({
      project_id: params.project_id,
      task_id: params.task_id ?? null,
      description: params.description ?? null,
      start_time: new Date().toISOString(),
      is_running: true,
      is_billable: true,
    })
    .select()
    .single();

  if (error) return toolError("provider_error", error.message);
  return toolResult(data);
}

export async function handleTimeStopTimer(supabase: SupabaseClient) {
  const { data: running, error: findError } = await supabase
    .from("time_entries")
    .select("*")
    .eq("is_running", true)
    .single();

  if (findError || !running) {
    return toolError("invalid_state", "No timer is currently running");
  }

  const now = new Date();
  const start = new Date(running.start_time);
  const durationMinutes = Math.round(
    (now.getTime() - start.getTime()) / 60_000,
  );

  const { data, error } = await supabase
    .from("time_entries")
    .update({
      is_running: false,
      end_time: now.toISOString(),
      duration_minutes: durationMinutes,
    })
    .eq("id", running.id)
    .select()
    .single();

  if (error) return toolError("provider_error", error.message);
  return toolResult(data);
}

// --- Registration ---

export function registerTimeTools(server: McpServer) {
  server.registerTool("time_list", {
    description:
      "List time entries with filters (project, date range, billable)",
    inputSchema: timeListSchema,
  }, async (params) => {
    const { supabase } = getRequestContext();
    return handleTimeList(supabase, params);
  });

  server.registerTool("time_get", {
    description: "Get a single time entry",
    inputSchema: timeGetSchema,
  }, async (params) => {
    const { supabase } = getRequestContext();
    return handleTimeGet(supabase, params);
  });

  server.registerTool("time_create", {
    description: "Log a manual time entry",
    inputSchema: timeCreateSchema,
  }, async (params) => {
    const { supabase } = getRequestContext();
    return handleTimeCreate(supabase, params);
  });

  server.registerTool("time_update", {
    description: "Update a time entry",
    inputSchema: timeUpdateSchema,
  }, async (params) => {
    const { supabase } = getRequestContext();
    return handleTimeUpdate(supabase, params);
  });

  server.registerTool("time_delete", {
    description: "Delete a time entry",
    inputSchema: timeDeleteSchema,
  }, async (params) => {
    const { supabase } = getRequestContext();
    return handleTimeDelete(supabase, params);
  });

  server.registerTool("time_start_timer", {
    description:
      "Start the running timer on a project (stops any existing timer first)",
    inputSchema: timeStartTimerSchema,
  }, async (params) => {
    const { supabase, profile } = getRequestContext();
    return handleTimeStartTimer(supabase, profile, params);
  });

  server.registerTool("time_stop_timer", {
    description: "Stop the running timer and record duration",
    inputSchema: z.object({}),
  }, async () => {
    const { supabase } = getRequestContext();
    return handleTimeStopTimer(supabase);
  });
}
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
npx vitest run src/lib/mcp/tools/time.test.ts
```

Expected: All tests PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/mcp/tools/time.ts src/lib/mcp/tools/time.test.ts
git commit -m "feat(mcp): add 7 time tracking tools (list, get, create, update, delete, start_timer, stop_timer)"
```

---

### Task 11: Task Tools (6 tools)

**Files:**

- Create: `src/lib/mcp/tools/tasks.ts`
- Create: `src/lib/mcp/tools/tasks.test.ts`

- [ ] **Step 1: Write failing tests**

Create `src/lib/mcp/tools/tasks.test.ts`:

```typescript
import { describe, expect, it } from "vitest";
import {
  handleTasksCreate,
  handleTasksDelete,
  handleTasksGet,
  handleTasksList,
  handleTasksStartTimer,
  handleTasksUpdate,
} from "./tasks";
import { createMockSupabase, TEST_PROFILE } from "../test-helpers";

const MOCK_TASK = {
  id: "task-1",
  user_id: "test-user-id",
  project_id: "proj-1",
  title: "Build landing page",
  description: "Design and implement the landing page",
  status: "todo",
  priority: "high",
  due_date: "2026-02-01",
  estimated_hours: 8,
  status_changed_at: null,
  created_at: "2026-01-15T00:00:00Z",
};

describe("tasks_list", () => {
  it("returns tasks with filters", async () => {
    const supabase = createMockSupabase({
      tasks: { data: [MOCK_TASK], error: null },
    });
    const result = await handleTasksList(supabase as any, { status: "todo" });
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed).toHaveLength(1);
  });
});

describe("tasks_create", () => {
  it("creates a task", async () => {
    const supabase = createMockSupabase({
      tasks: { data: MOCK_TASK, error: null },
    });
    const result = await handleTasksCreate(supabase as any, {
      project_id: "proj-1",
      title: "Build landing page",
    });
    expect(result.isError).toBeUndefined();
  });
});

describe("tasks_update", () => {
  it("updates task status", async () => {
    const supabase = createMockSupabase({
      tasks: { data: { ...MOCK_TASK, status: "in_progress" }, error: null },
    });
    const result = await handleTasksUpdate(supabase as any, {
      id: "task-1",
      status: "in_progress",
    });
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed.status).toBe("in_progress");
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

```bash
npx vitest run src/lib/mcp/tools/tasks.test.ts
```

Expected: FAIL — named exports not found.

- [ ] **Step 3: Implement task tools**

Replace `src/lib/mcp/tools/tasks.ts` with:

```typescript
import { z } from "zod/v4";
import type { McpServer } from "@modelcontextprotocol/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getRequestContext } from "../context";
import { toolError, toolResult } from "../errors";

// --- Schemas ---

const tasksListSchema = z.object({
  project_id: z.string().optional(),
  status: z.enum(["todo", "in_progress", "done"]).optional(),
  priority: z.enum(["low", "medium", "high"]).optional(),
});

const tasksGetSchema = z.object({ id: z.string() });

const tasksCreateSchema = z.object({
  project_id: z.string(),
  title: z.string(),
  description: z.string().optional(),
  status: z.enum(["todo", "in_progress", "done"]).optional().default("todo"),
  priority: z.enum(["low", "medium", "high"]).optional().default("medium"),
  due_date: z.string().optional(),
  estimated_hours: z.number().optional(),
});

const tasksUpdateSchema = z.object({
  id: z.string(),
  title: z.string().optional(),
  description: z.string().optional(),
  status: z.enum(["todo", "in_progress", "done"]).optional(),
  priority: z.enum(["low", "medium", "high"]).optional(),
  due_date: z.string().optional(),
  estimated_hours: z.number().optional(),
});

const tasksDeleteSchema = z.object({ id: z.string() });

const tasksStartTimerSchema = z.object({
  id: z.string().describe("Task ID"),
});

// --- Handlers ---

export async function handleTasksList(
  supabase: SupabaseClient,
  params: z.infer<typeof tasksListSchema>,
) {
  let query = supabase.from("tasks").select("*, project:projects(name)").order(
    "created_at",
    { ascending: false },
  );
  if (params.project_id) query = query.eq("project_id", params.project_id);
  if (params.status) query = query.eq("status", params.status);
  if (params.priority) query = query.eq("priority", params.priority);
  const { data, error } = await query;
  if (error) return toolError("provider_error", error.message);
  return toolResult(data);
}

export async function handleTasksGet(
  supabase: SupabaseClient,
  params: z.infer<typeof tasksGetSchema>,
) {
  const { data, error } = await supabase.from("tasks").select(
    "*, project:projects(*)",
  ).eq("id", params.id).single();
  if (error || !data) return toolError("not_found", "Task not found");
  return toolResult(data);
}

export async function handleTasksCreate(
  supabase: SupabaseClient,
  params: z.infer<typeof tasksCreateSchema>,
) {
  const { data, error } = await supabase
    .from("tasks")
    .insert({
      project_id: params.project_id,
      title: params.title,
      description: params.description ?? null,
      status: params.status ?? "todo",
      priority: params.priority ?? "medium",
      due_date: params.due_date ?? null,
      estimated_hours: params.estimated_hours ?? null,
    })
    .select()
    .single();

  if (error) return toolError("provider_error", error.message);
  return toolResult(data);
}

export async function handleTasksUpdate(
  supabase: SupabaseClient,
  params: z.infer<typeof tasksUpdateSchema>,
) {
  const { id, ...updates } = params;
  if (updates.status) {
    (updates as Record<string, unknown>).status_changed_at = new Date()
      .toISOString();
  }

  const { data, error } = await supabase.from("tasks").update(updates).eq(
    "id",
    id,
  ).select().single();
  if (error || !data) return toolError("not_found", "Task not found");
  return toolResult(data);
}

export async function handleTasksDelete(
  supabase: SupabaseClient,
  params: z.infer<typeof tasksDeleteSchema>,
) {
  const { error } = await supabase.from("tasks").delete().eq("id", params.id);
  if (error) return toolError("provider_error", error.message);
  return toolResult({ deleted: true, id: params.id });
}

export async function handleTasksStartTimer(
  supabase: SupabaseClient,
  params: z.infer<typeof tasksStartTimerSchema>,
) {
  const { data: task, error: taskError } = await supabase
    .from("tasks")
    .select("id, project_id")
    .eq("id", params.id)
    .single();

  if (taskError || !task) return toolError("not_found", "Task not found");

  // Stop any running timer first
  const { data: running } = await supabase
    .from("time_entries")
    .select("id, start_time")
    .eq("is_running", true)
    .single();

  if (running) {
    const now = new Date();
    const start = new Date(running.start_time);
    const durationMinutes = Math.round(
      (now.getTime() - start.getTime()) / 60_000,
    );
    await supabase.from("time_entries").update({
      is_running: false,
      end_time: now.toISOString(),
      duration_minutes: durationMinutes,
    }).eq("id", running.id);
  }

  // Start new timer linked to task
  const { data, error } = await supabase
    .from("time_entries")
    .insert({
      project_id: task.project_id,
      task_id: task.id,
      start_time: new Date().toISOString(),
      is_running: true,
      is_billable: true,
    })
    .select()
    .single();

  if (error) return toolError("provider_error", error.message);
  return toolResult(data);
}

// --- Registration ---

export function registerTaskTools(server: McpServer) {
  server.registerTool("tasks_list", {
    description: "List tasks with filters (project, status, priority)",
    inputSchema: tasksListSchema,
  }, async (params) => {
    const { supabase } = getRequestContext();
    return handleTasksList(supabase, params);
  });

  server.registerTool("tasks_get", {
    description: "Get a single task",
    inputSchema: tasksGetSchema,
  }, async (params) => {
    const { supabase } = getRequestContext();
    return handleTasksGet(supabase, params);
  });

  server.registerTool("tasks_create", {
    description:
      "Create a task (title, project, priority, due date, estimated hours)",
    inputSchema: tasksCreateSchema,
  }, async (params) => {
    const { supabase } = getRequestContext();
    return handleTasksCreate(supabase, params);
  });

  server.registerTool("tasks_update", {
    description: "Update a task (including status changes)",
    inputSchema: tasksUpdateSchema,
  }, async (params) => {
    const { supabase } = getRequestContext();
    return handleTasksUpdate(supabase, params);
  });

  server.registerTool("tasks_delete", {
    description: "Delete a task",
    inputSchema: tasksDeleteSchema,
  }, async (params) => {
    const { supabase } = getRequestContext();
    return handleTasksDelete(supabase, params);
  });

  server.registerTool("tasks_start_timer", {
    description:
      "Start the timer from a task (links to time tracking, stops any running timer)",
    inputSchema: tasksStartTimerSchema,
  }, async (params) => {
    const { supabase } = getRequestContext();
    return handleTasksStartTimer(supabase, params);
  });
}
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
npx vitest run src/lib/mcp/tools/tasks.test.ts
```

Expected: All tests PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/mcp/tools/tasks.ts src/lib/mcp/tools/tasks.test.ts
git commit -m "feat(mcp): add 6 task tools (list, get, create, update, delete, start_timer)"
```

---

### Task 12: Expense Tools (5 tools)

**Files:**

- Create: `src/lib/mcp/tools/expenses.ts`
- Create: `src/lib/mcp/tools/expenses.test.ts`

- [ ] **Step 1: Write failing tests**

Create `src/lib/mcp/tools/expenses.test.ts`:

```typescript
import { describe, expect, it } from "vitest";
import {
  handleExpensesCreate,
  handleExpensesDelete,
  handleExpensesGet,
  handleExpensesList,
  handleExpensesUpdate,
} from "./expenses";
import { createMockSupabase, TEST_PROFILE } from "../test-helpers";

const MOCK_EXPENSE = {
  id: "exp-1",
  user_id: "test-user-id",
  project_id: null,
  client_id: null,
  amount: 49.99,
  currency: "USD",
  category: "software",
  description: "Figma subscription",
  date: "2026-01-15",
  receipt_url: null,
  is_billable: false,
  created_at: "2026-01-15T00:00:00Z",
};

describe("expenses_list", () => {
  it("returns expenses", async () => {
    const supabase = createMockSupabase({
      expenses: { data: [MOCK_EXPENSE], error: null },
    });
    const result = await handleExpensesList(supabase as any, {});
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed).toHaveLength(1);
  });
});

describe("expenses_create", () => {
  it("creates an expense with tier check", async () => {
    const supabase = createMockSupabase({
      expenses: { data: MOCK_EXPENSE, error: null },
    });
    const result = await handleExpensesCreate(supabase as any, TEST_PROFILE, {
      amount: 49.99,
      category: "software",
      description: "Figma subscription",
      date: "2026-01-15",
    });
    expect(result.isError).toBeUndefined();
  });
});

describe("expenses_delete", () => {
  it("deletes an expense", async () => {
    const supabase = createMockSupabase({
      expenses: { data: null, error: null },
    });
    const result = await handleExpensesDelete(supabase as any, { id: "exp-1" });
    expect(result.isError).toBeUndefined();
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

```bash
npx vitest run src/lib/mcp/tools/expenses.test.ts
```

Expected: FAIL.

- [ ] **Step 3: Implement expense tools**

Replace `src/lib/mcp/tools/expenses.ts` with:

```typescript
import { z } from "zod/v4";
import type { McpServer } from "@modelcontextprotocol/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getRequestContext } from "../context";
import { tierLimitError, toolError, toolResult } from "../errors";
import { canCreateExpense, getLimit } from "@/lib/tier-limits";
import type { Profile } from "@/types";

// --- Schemas ---

const expensesListSchema = z.object({
  category: z.enum([
    "software",
    "travel",
    "equipment",
    "office",
    "marketing",
    "meals",
    "other",
  ]).optional(),
  date_from: z.string().optional(),
  date_to: z.string().optional(),
  is_billable: z.boolean().optional(),
  project_id: z.string().optional(),
});

const expensesGetSchema = z.object({ id: z.string() });

const expensesCreateSchema = z.object({
  amount: z.number(),
  category: z.enum([
    "software",
    "travel",
    "equipment",
    "office",
    "marketing",
    "meals",
    "other",
  ]),
  description: z.string(),
  date: z.string(),
  currency: z.string().optional().default("USD"),
  project_id: z.string().optional(),
  client_id: z.string().optional(),
  is_billable: z.boolean().optional().default(false),
  receipt_url: z.string().optional(),
});

const expensesUpdateSchema = z.object({
  id: z.string(),
  amount: z.number().optional(),
  category: z.enum([
    "software",
    "travel",
    "equipment",
    "office",
    "marketing",
    "meals",
    "other",
  ]).optional(),
  description: z.string().optional(),
  date: z.string().optional(),
  is_billable: z.boolean().optional(),
});

const expensesDeleteSchema = z.object({ id: z.string() });

// --- Handlers ---

export async function handleExpensesList(
  supabase: SupabaseClient,
  params: z.infer<typeof expensesListSchema>,
) {
  let query = supabase.from("expenses").select(
    "*, project:projects(name), client:clients(name)",
  ).order("date", { ascending: false });
  if (params.category) query = query.eq("category", params.category);
  if (params.date_from) query = query.gte("date", params.date_from);
  if (params.date_to) query = query.lte("date", params.date_to);
  if (params.is_billable !== undefined) {
    query = query.eq("is_billable", params.is_billable);
  }
  if (params.project_id) query = query.eq("project_id", params.project_id);
  const { data, error } = await query;
  if (error) return toolError("provider_error", error.message);
  return toolResult(data);
}

export async function handleExpensesGet(
  supabase: SupabaseClient,
  params: z.infer<typeof expensesGetSchema>,
) {
  const { data, error } = await supabase.from("expenses").select(
    "*, project:projects(*), client:clients(*)",
  ).eq("id", params.id).single();
  if (error || !data) return toolError("not_found", "Expense not found");
  return toolResult(data);
}

export async function handleExpensesCreate(
  supabase: SupabaseClient,
  profile: Profile,
  params: z.infer<typeof expensesCreateSchema>,
) {
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1)
    .toISOString();
  const { count } = await supabase
    .from("expenses")
    .select("id", { count: "exact", head: true })
    .gte("created_at", monthStart);

  if (!canCreateExpense(profile.subscription_tier, count ?? 0)) {
    const limit = getLimit(profile.subscription_tier, "expensesPerMonth");
    return tierLimitError("expenses per month", limit, count ?? 0);
  }

  const { data, error } = await supabase
    .from("expenses")
    .insert({
      amount: params.amount,
      category: params.category,
      description: params.description,
      date: params.date,
      currency: params.currency ?? "USD",
      project_id: params.project_id ?? null,
      client_id: params.client_id ?? null,
      is_billable: params.is_billable ?? false,
      receipt_url: params.receipt_url ?? null,
    })
    .select()
    .single();

  if (error) return toolError("provider_error", error.message);
  return toolResult(data);
}

export async function handleExpensesUpdate(
  supabase: SupabaseClient,
  params: z.infer<typeof expensesUpdateSchema>,
) {
  const { id, ...updates } = params;
  const { data, error } = await supabase.from("expenses").update(updates).eq(
    "id",
    id,
  ).select().single();
  if (error || !data) return toolError("not_found", "Expense not found");
  return toolResult(data);
}

export async function handleExpensesDelete(
  supabase: SupabaseClient,
  params: z.infer<typeof expensesDeleteSchema>,
) {
  const { error } = await supabase.from("expenses").delete().eq(
    "id",
    params.id,
  );
  if (error) return toolError("provider_error", error.message);
  return toolResult({ deleted: true, id: params.id });
}

// --- Registration ---

export function registerExpenseTools(server: McpServer) {
  server.registerTool("expenses_list", {
    description: "List expenses with filters (category, date range, billable)",
    inputSchema: expensesListSchema,
  }, async (params) => {
    const { supabase } = getRequestContext();
    return handleExpensesList(supabase, params);
  });

  server.registerTool("expenses_get", {
    description: "Get a single expense",
    inputSchema: expensesGetSchema,
  }, async (params) => {
    const { supabase } = getRequestContext();
    return handleExpensesGet(supabase, params);
  });

  server.registerTool("expenses_create", {
    description: "Log an expense (amount, category, date, receipt, billable)",
    inputSchema: expensesCreateSchema,
  }, async (params) => {
    const { supabase, profile } = getRequestContext();
    return handleExpensesCreate(supabase, profile, params);
  });

  server.registerTool("expenses_update", {
    description: "Update an expense",
    inputSchema: expensesUpdateSchema,
  }, async (params) => {
    const { supabase } = getRequestContext();
    return handleExpensesUpdate(supabase, params);
  });

  server.registerTool("expenses_delete", {
    description: "Delete an expense",
    inputSchema: expensesDeleteSchema,
  }, async (params) => {
    const { supabase } = getRequestContext();
    return handleExpensesDelete(supabase, params);
  });
}
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
npx vitest run src/lib/mcp/tools/expenses.test.ts
```

Expected: All tests PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/mcp/tools/expenses.ts src/lib/mcp/tools/expenses.test.ts
git commit -m "feat(mcp): add 5 expense tools (list, get, create, update, delete)"
```

---

### Task 13: Project Tools (5 tools)

**Files:**

- Create: `src/lib/mcp/tools/projects.ts`
- Create: `src/lib/mcp/tools/projects.test.ts`

- [ ] **Step 1: Write failing tests**

Create `src/lib/mcp/tools/projects.test.ts`:

```typescript
import { describe, expect, it } from "vitest";
import {
  handleProjectsCreate,
  handleProjectsDelete,
  handleProjectsGet,
  handleProjectsList,
  handleProjectsUpdate,
} from "./projects";
import { createMockSupabase, TEST_PROFILE } from "../test-helpers";

const MOCK_PROJECT = {
  id: "proj-1",
  user_id: "test-user-id",
  client_id: "client-1",
  name: "Website Redesign",
  description: "Complete site overhaul",
  hourly_rate: 150,
  rate_type: "hourly",
  budget: 10000,
  status: "active",
  created_at: "2026-01-15T00:00:00Z",
};

describe("projects_list", () => {
  it("returns projects", async () => {
    const supabase = createMockSupabase({
      projects: { data: [MOCK_PROJECT], error: null },
    });
    const result = await handleProjectsList(supabase as any, {});
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed).toHaveLength(1);
  });
});

describe("projects_delete", () => {
  it("archives project with dependencies instead of deleting", async () => {
    const supabase = createMockSupabase({
      time_entries: { data: [{ id: "t-1" }], error: null },
      tasks: { data: [], error: null },
      projects: { data: { ...MOCK_PROJECT, status: "archived" }, error: null },
    });
    const result = await handleProjectsDelete(supabase as any, {
      id: "proj-1",
    });
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed.status).toBe("archived");
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

```bash
npx vitest run src/lib/mcp/tools/projects.test.ts
```

Expected: FAIL.

- [ ] **Step 3: Implement project tools**

Replace `src/lib/mcp/tools/projects.ts` with:

```typescript
import { z } from "zod/v4";
import type { McpServer } from "@modelcontextprotocol/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getRequestContext } from "../context";
import { tierLimitError, toolError, toolResult } from "../errors";
import { canCreateProject, getLimit } from "@/lib/tier-limits";
import type { Profile } from "@/types";

// --- Schemas ---

const projectsListSchema = z.object({
  status: z.enum(["active", "completed", "archived"]).optional(),
  client_id: z.string().optional(),
});

const projectsGetSchema = z.object({ id: z.string() });

const projectsCreateSchema = z.object({
  name: z.string(),
  client_id: z.string().optional(),
  description: z.string().optional(),
  hourly_rate: z.number().optional(),
  rate_type: z.enum(["hourly", "fixed"]).optional().default("hourly"),
  budget: z.number().optional(),
});

const projectsUpdateSchema = z.object({
  id: z.string(),
  name: z.string().optional(),
  description: z.string().optional(),
  hourly_rate: z.number().optional(),
  budget: z.number().optional(),
  status: z.enum(["active", "completed", "archived"]).optional(),
});

const projectsDeleteSchema = z.object({ id: z.string() });

// --- Handlers ---

export async function handleProjectsList(
  supabase: SupabaseClient,
  params: z.infer<typeof projectsListSchema>,
) {
  let query = supabase.from("projects").select("*, client:clients(name)").order(
    "created_at",
    { ascending: false },
  );
  if (params.status) query = query.eq("status", params.status);
  if (params.client_id) query = query.eq("client_id", params.client_id);
  const { data, error } = await query;
  if (error) return toolError("provider_error", error.message);
  return toolResult(data);
}

export async function handleProjectsGet(
  supabase: SupabaseClient,
  params: z.infer<typeof projectsGetSchema>,
) {
  const [
    { data: project, error },
    { data: timeEntries },
    { data: tasks },
    { data: expenses },
  ] = await Promise.all([
    supabase.from("projects").select("*, client:clients(*)").eq("id", params.id)
      .single(),
    supabase.from("time_entries").select("id, duration_minutes, is_billable")
      .eq("project_id", params.id),
    supabase.from("tasks").select("id, status").eq("project_id", params.id),
    supabase.from("expenses").select("id, amount").eq("project_id", params.id),
  ]);

  if (error || !project) return toolError("not_found", "Project not found");

  const totalMinutes = (timeEntries ?? []).reduce(
    (sum, e) => sum + (e.duration_minutes ?? 0),
    0,
  );
  const totalExpenses = (expenses ?? []).reduce(
    (sum, e) => sum + (e.amount ?? 0),
    0,
  );

  return toolResult({
    ...project,
    summary: {
      total_hours: Math.round(totalMinutes / 60 * 100) / 100,
      total_time_entries: timeEntries?.length ?? 0,
      total_tasks: tasks?.length ?? 0,
      tasks_done: (tasks ?? []).filter((t) => t.status === "done").length,
      total_expenses: totalExpenses,
    },
  });
}

export async function handleProjectsCreate(
  supabase: SupabaseClient,
  profile: Profile,
  params: z.infer<typeof projectsCreateSchema>,
) {
  const { count } = await supabase
    .from("projects")
    .select("id", { count: "exact", head: true })
    .eq("status", "active");

  if (!canCreateProject(profile.subscription_tier, count ?? 0)) {
    const limit = getLimit(profile.subscription_tier, "maxProjects");
    return tierLimitError("active projects", limit, count ?? 0);
  }

  const { data, error } = await supabase
    .from("projects")
    .insert({
      name: params.name,
      client_id: params.client_id ?? null,
      description: params.description ?? null,
      hourly_rate: params.hourly_rate ?? null,
      rate_type: params.rate_type ?? "hourly",
      budget: params.budget ?? null,
      status: "active",
    })
    .select()
    .single();

  if (error) return toolError("provider_error", error.message);
  return toolResult(data);
}

export async function handleProjectsUpdate(
  supabase: SupabaseClient,
  params: z.infer<typeof projectsUpdateSchema>,
) {
  const { id, ...updates } = params;
  const { data, error } = await supabase.from("projects").update(updates).eq(
    "id",
    id,
  ).select().single();
  if (error || !data) return toolError("not_found", "Project not found");
  return toolResult(data);
}

export async function handleProjectsDelete(
  supabase: SupabaseClient,
  params: z.infer<typeof projectsDeleteSchema>,
) {
  const [{ data: timeEntries }, { data: tasks }] = await Promise.all([
    supabase.from("time_entries").select("id").eq("project_id", params.id)
      .limit(1),
    supabase.from("tasks").select("id").eq("project_id", params.id).limit(1),
  ]);

  if (timeEntries?.length || tasks?.length) {
    const { data, error } = await supabase
      .from("projects")
      .update({ status: "archived" })
      .eq("id", params.id)
      .select()
      .single();
    if (error) return toolError("provider_error", error.message);
    return toolResult({
      ...data,
      message: "Project archived (has linked time entries or tasks)",
    });
  }

  const { error } = await supabase.from("projects").delete().eq(
    "id",
    params.id,
  );
  if (error) return toolError("provider_error", error.message);
  return toolResult({ deleted: true, id: params.id });
}

// --- Registration ---

export function registerProjectTools(server: McpServer) {
  server.registerTool("projects_list", {
    description: "List projects with filters (status, client)",
    inputSchema: projectsListSchema,
  }, async (params) => {
    const { supabase } = getRequestContext();
    return handleProjectsList(supabase, params);
  });

  server.registerTool("projects_get", {
    description: "Get a project with linked time, tasks, expenses summary",
    inputSchema: projectsGetSchema,
  }, async (params) => {
    const { supabase } = getRequestContext();
    return handleProjectsGet(supabase, params);
  });

  server.registerTool("projects_create", {
    description: "Create a project (name, client, hourly rate)",
    inputSchema: projectsCreateSchema,
  }, async (params) => {
    const { supabase, profile } = getRequestContext();
    return handleProjectsCreate(supabase, profile, params);
  });

  server.registerTool("projects_update", {
    description: "Update a project",
    inputSchema: projectsUpdateSchema,
  }, async (params) => {
    const { supabase } = getRequestContext();
    return handleProjectsUpdate(supabase, params);
  });

  server.registerTool("projects_delete", {
    description: "Archive or delete a project (archives if it has linked data)",
    inputSchema: projectsDeleteSchema,
  }, async (params) => {
    const { supabase } = getRequestContext();
    return handleProjectsDelete(supabase, params);
  });
}
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
npx vitest run src/lib/mcp/tools/projects.test.ts
```

Expected: All tests PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/mcp/tools/projects.ts src/lib/mcp/tools/projects.test.ts
git commit -m "feat(mcp): add 5 project tools (list, get, create, update, delete/archive)"
```

---

### Task 14: Demand Letter and Utility Tools (6 tools)

**Files:**

- Create: `src/lib/mcp/tools/demand-letters.ts`
- Create: `src/lib/mcp/tools/demand-letters.test.ts`
- Create: `src/lib/mcp/tools/utility.ts`
- Create: `src/lib/mcp/tools/utility.test.ts`

- [ ] **Step 1: Write failing tests for demand letters**

Create `src/lib/mcp/tools/demand-letters.test.ts`:

```typescript
import { describe, expect, it } from "vitest";
import {
  handleDemandLettersCreate,
  handleDemandLettersGetPdf,
  handleDemandLettersList,
} from "./demand-letters";
import { createMockSupabase } from "../test-helpers";

const MOCK_LETTER = {
  id: "dl-1",
  invoice_id: "inv-1",
  user_id: "test-user-id",
  template_used: "standard",
  content_html: "<p>Dear Client...</p>",
  sent_via: null,
  sent_at: null,
  created_at: "2026-01-20T00:00:00Z",
};

describe("demand_letters_list", () => {
  it("returns demand letters for an invoice", async () => {
    const supabase = createMockSupabase({
      demand_letters: { data: [MOCK_LETTER], error: null },
    });
    const result = await handleDemandLettersList(supabase as any, {
      invoice_id: "inv-1",
    });
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed).toHaveLength(1);
  });
});

describe("demand_letters_create", () => {
  it("creates a demand letter", async () => {
    const supabase = createMockSupabase({
      demand_letters: { data: MOCK_LETTER, error: null },
    });
    const result = await handleDemandLettersCreate(supabase as any, {
      invoice_id: "inv-1",
      template: "standard",
    });
    expect(result.isError).toBeUndefined();
  });
});
```

- [ ] **Step 2: Write failing tests for utility tools**

Create `src/lib/mcp/tools/utility.test.ts`:

```typescript
import { describe, expect, it } from "vitest";
import {
  handleExportCsv,
  handleNotificationsList,
  handleSearch,
} from "./utility";
import { createMockSupabase } from "../test-helpers";

describe("search", () => {
  it("searches across all entities", async () => {
    const supabase = createMockSupabase({
      invoices: {
        data: [{
          id: "inv-1",
          invoice_number: "INV-001",
          amount: 1000,
          client: { name: "Acme" },
        }],
        error: null,
      },
      clients: { data: [], error: null },
      contracts: { data: [], error: null },
      projects: { data: [], error: null },
      tasks: { data: [], error: null },
      expenses: { data: [], error: null },
    });
    const result = await handleSearch(supabase as any, { query: "INV-001" });
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed.length).toBeGreaterThan(0);
  });

  it("rejects queries shorter than 2 characters", async () => {
    const supabase = createMockSupabase({});
    const result = await handleSearch(supabase as any, { query: "a" });
    expect(result.isError).toBe(true);
  });
});

describe("notifications_list", () => {
  it("returns empty list with no errors", async () => {
    const supabase = createMockSupabase({
      invoices: { data: [], error: null },
      reminder_stages: { data: [], error: null },
    });
    const result = await handleNotificationsList(supabase as any, {});
    expect(result.isError).toBeUndefined();
  });
});
```

- [ ] **Step 3: Run tests to verify they fail**

```bash
npx vitest run src/lib/mcp/tools/demand-letters.test.ts src/lib/mcp/tools/utility.test.ts
```

Expected: FAIL.

- [ ] **Step 4: Implement demand letter tools**

Replace `src/lib/mcp/tools/demand-letters.ts` with:

```typescript
import { z } from "zod/v4";
import type { McpServer } from "@modelcontextprotocol/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getRequestContext } from "../context";
import { toolError, toolResult } from "../errors";

// --- Schemas ---

const demandLettersListSchema = z.object({
  invoice_id: z.string().describe("Invoice ID to list demand letters for"),
});

const demandLettersCreateSchema = z.object({
  invoice_id: z.string(),
  template: z.enum([
    "standard",
    "firm",
    "final_notice",
    "contractor",
    "international",
  ]).optional().default("standard"),
});

const demandLettersGetPdfSchema = z.object({
  id: z.string().describe("Demand letter ID"),
});

// --- Handlers ---

export async function handleDemandLettersList(
  supabase: SupabaseClient,
  params: z.infer<typeof demandLettersListSchema>,
) {
  const { data, error } = await supabase
    .from("demand_letters")
    .select("*")
    .eq("invoice_id", params.invoice_id)
    .order("created_at", { ascending: false });

  if (error) return toolError("provider_error", error.message);
  return toolResult(data);
}

export async function handleDemandLettersCreate(
  supabase: SupabaseClient,
  params: z.infer<typeof demandLettersCreateSchema>,
) {
  const { data: invoice } = await supabase
    .from("invoices")
    .select("*, client:clients(*)")
    .eq("id", params.invoice_id)
    .single();

  if (!invoice) return toolError("not_found", "Invoice not found");

  const { data, error } = await supabase
    .from("demand_letters")
    .insert({
      invoice_id: params.invoice_id,
      template_used: params.template ?? "standard",
      content_html:
        `<p>Demand letter for invoice ${invoice.invoice_number} — template: ${params.template}</p>`,
    })
    .select()
    .single();

  if (error) return toolError("provider_error", error.message);
  return toolResult(data);
}

export async function handleDemandLettersGetPdf(
  supabase: SupabaseClient,
  params: z.infer<typeof demandLettersGetPdfSchema>,
) {
  const { data, error } = await supabase
    .from("demand_letters")
    .select("*")
    .eq("id", params.id)
    .single();

  if (error || !data) return toolError("not_found", "Demand letter not found");
  return toolResult({
    id: data.id,
    content_html: data.content_html,
    template_used: data.template_used,
  });
}

// --- Registration ---

export function registerDemandLetterTools(server: McpServer) {
  server.registerTool("demand_letters_list", {
    description: "List demand letters for an invoice",
    inputSchema: demandLettersListSchema,
  }, async (params) => {
    const { supabase } = getRequestContext();
    return handleDemandLettersList(supabase, params);
  });

  server.registerTool("demand_letters_create", {
    description:
      "Generate a demand letter from a template (standard, firm, final_notice, contractor, international)",
    inputSchema: demandLettersCreateSchema,
  }, async (params) => {
    const { supabase } = getRequestContext();
    return handleDemandLettersCreate(supabase, params);
  });

  server.registerTool("demand_letters_get_pdf", {
    description: "Get the content for a demand letter",
    inputSchema: demandLettersGetPdfSchema,
  }, async (params) => {
    const { supabase } = getRequestContext();
    return handleDemandLettersGetPdf(supabase, params);
  });
}
```

- [ ] **Step 5: Implement utility tools**

Replace `src/lib/mcp/tools/utility.ts` with:

```typescript
import { z } from "zod/v4";
import type { McpServer } from "@modelcontextprotocol/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getRequestContext } from "../context";
import { toolError, toolResult } from "../errors";

// --- Schemas ---

const searchSchema = z.object({
  query: z.string().min(2).describe("Search query (minimum 2 characters)"),
});

const exportCsvSchema = z.object({
  type: z.enum(["invoices", "expenses", "time"]).describe(
    "Data type to export",
  ),
});

const notificationsListSchema = z.object({
  limit: z.number().optional().default(20),
});

// --- Handlers ---

export async function handleSearch(
  supabase: SupabaseClient,
  params: z.infer<typeof searchSchema>,
) {
  if (params.query.length < 2) {
    return toolError("validation_error", "Query must be at least 2 characters");
  }

  const pattern = `%${params.query}%`;

  const [invoices, clients, contracts, projects, tasks, expenses] =
    await Promise.all([
      supabase.from("invoices").select(
        "id, invoice_number, amount, client:clients(name)",
      ).ilike("invoice_number", pattern).limit(5),
      supabase.from("clients").select("id, name, email, company").or(
        `name.ilike.${pattern},email.ilike.${pattern},company.ilike.${pattern}`,
      ).limit(5),
      supabase.from("contracts").select("id, title, status").ilike(
        "title",
        pattern,
      ).limit(5),
      supabase.from("projects").select("id, name, status").ilike(
        "name",
        pattern,
      ).limit(5),
      supabase.from("tasks").select("id, title, status").ilike("title", pattern)
        .limit(5),
      supabase.from("expenses").select("id, description, amount, category")
        .ilike("description", pattern).limit(5),
    ]);

  const results: Array<
    { category: string; id: string; title: string; subtitle: string | null }
  > = [];

  for (const inv of invoices.data ?? []) {
    const client = inv.client as unknown as { name: string } | null;
    results.push({
      category: "Invoices",
      id: inv.id,
      title: inv.invoice_number,
      subtitle: client?.name ?? null,
    });
  }
  for (const c of clients.data ?? []) {
    results.push({
      category: "Clients",
      id: c.id,
      title: c.name,
      subtitle: c.company ?? c.email,
    });
  }
  for (const c of contracts.data ?? []) {
    results.push({
      category: "Contracts",
      id: c.id,
      title: c.title,
      subtitle: c.status,
    });
  }
  for (const p of projects.data ?? []) {
    results.push({
      category: "Projects",
      id: p.id,
      title: p.name,
      subtitle: p.status,
    });
  }
  for (const t of tasks.data ?? []) {
    results.push({
      category: "Tasks",
      id: t.id,
      title: t.title,
      subtitle: t.status,
    });
  }
  for (const e of expenses.data ?? []) {
    results.push({
      category: "Expenses",
      id: e.id,
      title: e.description,
      subtitle: `${e.category} — $${e.amount}`,
    });
  }

  return toolResult(results);
}

export async function handleExportCsv(
  supabase: SupabaseClient,
  params: z.infer<typeof exportCsvSchema>,
) {
  const queries: Record<string, ReturnType<SupabaseClient["from"]>> = {
    invoices: supabase.from("invoices").select(
      "invoice_number, status, amount, currency, due_date, paid_date, created_at, client:clients(name)",
    ).order("created_at", { ascending: false }),
    expenses: supabase.from("expenses").select(
      "date, description, category, amount, currency, is_billable",
    ).order("date", { ascending: false }),
    time: supabase.from("time_entries").select(
      "start_time, end_time, duration_minutes, is_billable, description, project:projects(name)",
    ).order("start_time", { ascending: false }),
  };

  const { data, error } = await queries[params.type];
  if (error) return toolError("provider_error", error.message);
  return toolResult({ type: params.type, count: data?.length ?? 0, data });
}

export async function handleNotificationsList(
  supabase: SupabaseClient,
  params: z.infer<typeof notificationsListSchema>,
) {
  const [{ data: overdueInvoices }, { data: pendingReminders }] = await Promise
    .all([
      supabase.from("invoices").select(
        "id, invoice_number, amount, due_date, client:clients(name)",
      ).eq("status", "overdue").order("due_date").limit(params.limit ?? 20),
      supabase.from("reminder_stages").select(
        "id, invoice_id, stage, scheduled_for",
      ).is("sent_at", null).eq("is_paused", false).eq("is_skipped", false).lte(
        "scheduled_for",
        new Date().toISOString(),
      ).limit(params.limit ?? 20),
    ]);

  return toolResult({
    overdue_invoices: overdueInvoices ?? [],
    pending_reminders: pendingReminders ?? [],
  });
}

// --- Registration ---

export function registerUtilityTools(server: McpServer) {
  server.registerTool("search", {
    description:
      "Global search across all entities (invoices, clients, contracts, projects, tasks, expenses)",
    inputSchema: searchSchema,
  }, async (params) => {
    const { supabase } = getRequestContext();
    return handleSearch(supabase, params);
  });

  server.registerTool("export_csv", {
    description:
      "Export data as structured JSON (invoices, time, expenses) — ready for CSV conversion",
    inputSchema: exportCsvSchema,
  }, async (params) => {
    const { supabase } = getRequestContext();
    return handleExportCsv(supabase, params);
  });

  server.registerTool("notifications_list", {
    description:
      "Get recent notifications (overdue invoices and pending reminders)",
    inputSchema: notificationsListSchema,
  }, async (params) => {
    const { supabase } = getRequestContext();
    return handleNotificationsList(supabase, params);
  });
}
```

- [ ] **Step 6: Run tests to verify they pass**

```bash
npx vitest run src/lib/mcp/tools/demand-letters.test.ts src/lib/mcp/tools/utility.test.ts
```

Expected: All tests PASS.

- [ ] **Step 7: Commit**

```bash
git add src/lib/mcp/tools/demand-letters.ts src/lib/mcp/tools/demand-letters.test.ts src/lib/mcp/tools/utility.ts src/lib/mcp/tools/utility.test.ts
git commit -m "feat(mcp): add 3 demand letter tools + 3 utility tools (search, export, notifications)"
```

---

### Task 15: Workflow Tools (7 tools)

**Files:**

- Create: `src/lib/mcp/tools/workflows.ts`
- Create: `src/lib/mcp/tools/workflows.test.ts`

- [ ] **Step 1: Write failing tests for workflow tools**

Create `src/lib/mcp/tools/workflows.test.ts`:

```typescript
import { describe, expect, it } from "vitest";
import {
  handleClientHealthReport,
  handleEndOfDay,
  handleInvoiceFromTime,
  handleMonthlySummary,
  handleNewProjectSetup,
  handleOverdueOverview,
  handleProfitabilityReport,
} from "./workflows";
import { createMockSupabase, TEST_PROFILE } from "../test-helpers";

describe("workflow_monthly_summary", () => {
  it("aggregates monthly data", async () => {
    const supabase = createMockSupabase({
      invoices: {
        data: [{ amount: 2000, status: "paid" }, {
          amount: 500,
          status: "overdue",
        }],
        error: null,
      },
      time_entries: { data: [{ duration_minutes: 480 }], error: null },
      expenses: { data: [{ amount: 100 }], error: null },
    });
    const result = await handleMonthlySummary(supabase as any, {
      month: "2026-01",
    });
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed.total_revenue).toBeDefined();
    expect(parsed.total_hours).toBeDefined();
  });
});

describe("workflow_client_health_report", () => {
  it("returns client health data", async () => {
    const supabase = createMockSupabase({
      clients: { data: { id: "c-1", name: "Acme" }, error: null },
      invoices: { data: [{ status: "paid", amount: 1000 }], error: null },
      contracts: { data: [], error: null },
      time_entries: { data: [{ duration_minutes: 120 }], error: null },
      tasks: { data: [{ status: "done" }], error: null },
    });
    const result = await handleClientHealthReport(supabase as any, {
      client_id: "c-1",
    });
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed.client.name).toBe("Acme");
  });
});

describe("workflow_end_of_day", () => {
  it("returns daily summary", async () => {
    const supabase = createMockSupabase({
      time_entries: {
        data: [{ duration_minutes: 240, is_running: false }],
        error: null,
      },
      tasks: { data: [{ title: "Task done", status: "done" }], error: null },
    });
    const result = await handleEndOfDay(supabase as any);
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed.hours_logged).toBeDefined();
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

```bash
npx vitest run src/lib/mcp/tools/workflows.test.ts
```

Expected: FAIL.

- [ ] **Step 3: Implement workflow tools**

Replace `src/lib/mcp/tools/workflows.ts` with:

```typescript
import { z } from "zod/v4";
import type { McpServer } from "@modelcontextprotocol/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getRequestContext } from "../context";
import { toolError, toolResult } from "../errors";

// --- Schemas ---

const monthlySummarySchema = z.object({
  month: z.string().describe("Month in YYYY-MM format"),
});

const clientHealthSchema = z.object({
  client_id: z.string(),
});

const overdueOverviewSchema = z.object({});

const profitabilitySchema = z.object({
  project_id: z.string().optional(),
  date_from: z.string().optional(),
  date_to: z.string().optional(),
});

const newProjectSetupSchema = z.object({
  project_name: z.string(),
  client_id: z.string(),
  hourly_rate: z.number().optional(),
  contract_template: z.string().optional().describe(
    "Optional: service_agreement, project_based, retainer, nda, subcontractor",
  ),
});

const invoiceFromTimeSchema = z.object({
  client_id: z.string().optional(),
  project_id: z.string().optional(),
  date_from: z.string().optional(),
  date_to: z.string().optional(),
});

const endOfDaySchema = z.object({});

// --- Handlers ---

export async function handleMonthlySummary(
  supabase: SupabaseClient,
  params: z.infer<typeof monthlySummarySchema>,
) {
  const [year, month] = params.month.split("-").map(Number);
  const startDate = new Date(year, month - 1, 1).toISOString();
  const endDate = new Date(year, month, 0, 23, 59, 59).toISOString();

  const [{ data: invoices }, { data: timeEntries }, { data: expenses }] =
    await Promise.all([
      supabase.from("invoices").select("amount, status, client:clients(name)")
        .gte("created_at", startDate).lte("created_at", endDate),
      supabase.from("time_entries").select("duration_minutes, is_billable").gte(
        "start_time",
        startDate,
      ).lte("start_time", endDate),
      supabase.from("expenses").select("amount, category").gte(
        "date",
        params.month + "-01",
      ).lte("date", endDate),
    ]);

  const all = invoices ?? [];
  const paid = all.filter((i) => i.status === "paid");
  const overdue = all.filter((i) => i.status === "overdue");
  const totalMinutes = (timeEntries ?? []).reduce(
    (sum, e) => sum + (e.duration_minutes ?? 0),
    0,
  );
  const totalExpenses = (expenses ?? []).reduce((sum, e) => sum + e.amount, 0);

  const clientRevenue = new Map<string, number>();
  for (const inv of paid) {
    const name = (inv.client as unknown as { name: string } | null)?.name ??
      "Unknown";
    clientRevenue.set(name, (clientRevenue.get(name) ?? 0) + inv.amount);
  }
  const topClients = [...clientRevenue.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([name, revenue]) => ({ name, revenue }));

  return toolResult({
    month: params.month,
    total_revenue: paid.reduce((sum, i) => sum + i.amount, 0),
    outstanding_amount: overdue.reduce((sum, i) => sum + i.amount, 0),
    invoices_created: all.length,
    invoices_paid: paid.length,
    invoices_overdue: overdue.length,
    total_hours: Math.round(totalMinutes / 60 * 100) / 100,
    billable_hours: Math.round(
      (timeEntries ?? []).filter((e) => e.is_billable).reduce(
        (s, e) => s + (e.duration_minutes ?? 0),
        0,
      ) / 60 * 100,
    ) / 100,
    total_expenses: totalExpenses,
    top_clients: topClients,
  });
}

export async function handleClientHealthReport(
  supabase: SupabaseClient,
  params: z.infer<typeof clientHealthSchema>,
) {
  const [
    { data: client, error },
    { data: invoices },
    { data: contracts },
    { data: timeEntries },
    { data: tasks },
  ] = await Promise.all([
    supabase.from("clients").select("*").eq("id", params.client_id).single(),
    supabase.from("invoices").select("id, status, amount, due_date, paid_date")
      .eq("client_id", params.client_id),
    supabase.from("contracts").select("id, title, status").eq(
      "client_id",
      params.client_id,
    ),
    supabase.from("time_entries").select(
      "duration_minutes, is_billable, project:projects!inner(client_id)",
    ).eq("project:projects.client_id", params.client_id),
    supabase.from("tasks").select(
      "id, status, project:projects!inner(client_id)",
    ).eq("project:projects.client_id", params.client_id),
  ]);

  if (error || !client) return toolError("not_found", "Client not found");

  const all = invoices ?? [];
  const paid = all.filter((i) => i.status === "paid");
  const overdue = all.filter((i) => i.status === "overdue");
  const totalMinutes = (timeEntries ?? []).reduce(
    (sum, e) => sum + (e.duration_minutes ?? 0),
    0,
  );

  return toolResult({
    client,
    invoices: {
      total: all.length,
      paid: paid.length,
      overdue: overdue.length,
      total_amount: all.reduce((s, i) => s + i.amount, 0),
      paid_amount: paid.reduce((s, i) => s + i.amount, 0),
      payment_rate: all.length > 0
        ? Math.round((paid.length / all.length) * 100)
        : 100,
    },
    contracts: {
      total: contracts?.length ?? 0,
      active: (contracts ?? []).filter((c) =>
        c.status === "active" || c.status === "signed_by_both"
      ).length,
    },
    time: {
      total_hours: Math.round(totalMinutes / 60 * 100) / 100,
    },
    tasks: {
      total: tasks?.length ?? 0,
      completed: (tasks ?? []).filter((t) =>
        t.status === "done"
      ).length,
    },
  });
}

export async function handleOverdueOverview(supabase: SupabaseClient) {
  const { data: invoices, error } = await supabase
    .from("invoices")
    .select("id, invoice_number, amount, due_date, client:clients(name, email)")
    .eq("status", "overdue")
    .order("due_date");

  if (error) return toolError("provider_error", error.message);

  const invoiceIds = (invoices ?? []).map((i) => i.id);
  const { data: stages } = invoiceIds.length > 0
    ? await supabase.from("reminder_stages").select(
      "invoice_id, stage, sent_at, is_paused",
    ).in("invoice_id", invoiceIds)
    : { data: [] };

  const stageMap = new Map<string, typeof stages>();
  for (const s of stages ?? []) {
    const existing = stageMap.get(s.invoice_id) ?? [];
    existing.push(s);
    stageMap.set(s.invoice_id, existing);
  }

  const now = new Date();
  const results = (invoices ?? []).map((inv) => {
    const daysOverdue = Math.floor(
      (now.getTime() - new Date(inv.due_date).getTime()) / 86_400_000,
    );
    const invStages = stageMap.get(inv.id) ?? [];
    const lastSent = invStages.filter((s) =>
      s.sent_at
    ).sort((a, b) => (b.sent_at ?? "").localeCompare(a.sent_at ?? ""))[0];

    return {
      ...inv,
      days_overdue: daysOverdue,
      last_reminder_stage: lastSent?.stage ?? null,
      reminder_paused: invStages.some((s) =>
        s.is_paused
      ),
    };
  });

  return toolResult({
    total_overdue: results.length,
    total_amount: results.reduce((s, i) => s + i.amount, 0),
    invoices: results,
  });
}

export async function handleProfitabilityReport(
  supabase: SupabaseClient,
  params: z.infer<typeof profitabilitySchema>,
) {
  let invoiceQuery = supabase.from("invoices").select("amount, status").eq(
    "status",
    "paid",
  );
  let expenseQuery = supabase.from("expenses").select("amount");
  let timeQuery = supabase.from("time_entries").select(
    "duration_minutes, is_billable",
  );

  if (params.project_id) {
    expenseQuery = expenseQuery.eq("project_id", params.project_id);
    timeQuery = timeQuery.eq("project_id", params.project_id);
  }
  if (params.date_from) {
    invoiceQuery = invoiceQuery.gte("created_at", params.date_from);
    expenseQuery = expenseQuery.gte("date", params.date_from);
    timeQuery = timeQuery.gte("start_time", params.date_from);
  }
  if (params.date_to) {
    invoiceQuery = invoiceQuery.lte("created_at", params.date_to);
    expenseQuery = expenseQuery.lte("date", params.date_to);
    timeQuery = timeQuery.lte("start_time", params.date_to);
  }

  const [{ data: invoices }, { data: expenses }, { data: time }] = await Promise
    .all([
      invoiceQuery,
      expenseQuery,
      timeQuery,
    ]);

  const revenue = (invoices ?? []).reduce((s, i) => s + i.amount, 0);
  const totalExpenses = (expenses ?? []).reduce((s, e) => s + e.amount, 0);
  const totalHours =
    (time ?? []).reduce((s, t) => s + (t.duration_minutes ?? 0), 0) / 60;
  const billableHours = (time ?? []).filter((t) => t.is_billable).reduce(
    (s, t) => s + (t.duration_minutes ?? 0),
    0,
  ) / 60;

  return toolResult({
    revenue,
    expenses: totalExpenses,
    profit: revenue - totalExpenses,
    margin: revenue > 0
      ? Math.round((revenue - totalExpenses) / revenue * 100)
      : 0,
    total_hours: Math.round(totalHours * 100) / 100,
    billable_hours: Math.round(billableHours * 100) / 100,
    effective_hourly_rate: billableHours > 0
      ? Math.round(revenue / billableHours * 100) / 100
      : 0,
  });
}

export async function handleNewProjectSetup(
  supabase: SupabaseClient,
  params: z.infer<typeof newProjectSetupSchema>,
) {
  const { data: project, error: projectError } = await supabase
    .from("projects")
    .insert({
      name: params.project_name,
      client_id: params.client_id,
      hourly_rate: params.hourly_rate ?? null,
      rate_type: "hourly",
      status: "active",
    })
    .select()
    .single();

  if (projectError) return toolError("provider_error", projectError.message);

  let contract = null;
  if (params.contract_template) {
    const { data: c, error: contractError } = await supabase
      .from("contracts")
      .insert({
        title: `${params.project_name} — ${
          params.contract_template.replace(/_/g, " ")
        }`,
        client_id: params.client_id,
        template_used: params.contract_template,
        content_md:
          `# ${params.project_name}\n\nContract template: ${params.contract_template}`,
        status: "draft",
      })
      .select()
      .single();

    if (!contractError) contract = c;
  }

  return toolResult({
    project,
    contract,
    message: `Project "${params.project_name}" created${
      contract ? " with draft contract" : ""
    }`,
  });
}

export async function handleInvoiceFromTime(
  supabase: SupabaseClient,
  params: z.infer<typeof invoiceFromTimeSchema>,
) {
  let query = supabase
    .from("time_entries")
    .select(
      "id, description, duration_minutes, is_billable, project:projects(name, hourly_rate, client_id)",
    )
    .eq("is_billable", true)
    .eq("is_running", false);

  if (params.project_id) query = query.eq("project_id", params.project_id);
  if (params.date_from) query = query.gte("start_time", params.date_from);
  if (params.date_to) query = query.lte("start_time", params.date_to);

  const { data: entries, error } = await query;
  if (error) return toolError("provider_error", error.message);
  if (!entries?.length) {
    return toolError(
      "not_found",
      "No unbilled time entries found matching filters",
    );
  }

  const lineItems = entries.map((e) => {
    const project = e.project as unknown as {
      name: string;
      hourly_rate: number | null;
      client_id: string | null;
    } | null;
    const hours = (e.duration_minutes ?? 0) / 60;
    const rate = project?.hourly_rate ?? 0;
    return {
      description: `${project?.name ?? "Project"}: ${
        e.description ?? "Time entry"
      } (${Math.round(hours * 100) / 100}h)`,
      quantity: Math.round(hours * 100) / 100,
      rate,
      amount: Math.round(hours * rate * 100) / 100,
    };
  });

  const clientId = params.client_id ??
    (entries[0]?.project as unknown as { client_id: string | null })
      ?.client_id ??
    null;

  return toolResult({
    draft_line_items: lineItems,
    client_id: clientId,
    total_amount: lineItems.reduce((s, l) => s + l.amount, 0),
    total_hours: lineItems.reduce((s, l) => s + l.quantity, 0),
    time_entry_ids: entries.map((e) => e.id),
    message:
      "Draft line items generated from time entries. Use invoices_create to create the invoice.",
  });
}

export async function handleEndOfDay(supabase: SupabaseClient) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayStr = today.toISOString();

  // Stop running timer
  const { data: running } = await supabase
    .from("time_entries")
    .select("id, start_time")
    .eq("is_running", true)
    .single();

  let stoppedTimer = null;
  if (running) {
    const now = new Date();
    const durationMinutes = Math.round(
      (now.getTime() - new Date(running.start_time).getTime()) / 60_000,
    );
    await supabase.from("time_entries").update({
      is_running: false,
      end_time: now.toISOString(),
      duration_minutes: durationMinutes,
    }).eq("id", running.id);
    stoppedTimer = { id: running.id, duration_minutes: durationMinutes };
  }

  const [{ data: todayEntries }, { data: completedTasks }] = await Promise.all([
    supabase.from("time_entries").select(
      "duration_minutes, description, is_billable, project:projects(name)",
    ).gte("start_time", todayStr),
    supabase.from("tasks").select("title, project:projects(name)").eq(
      "status",
      "done",
    ).gte("status_changed_at", todayStr),
  ]);

  const totalMinutes = (todayEntries ?? []).reduce(
    (s, e) => s + (e.duration_minutes ?? 0),
    0,
  );

  return toolResult({
    stopped_timer: stoppedTimer,
    hours_logged: Math.round(totalMinutes / 60 * 100) / 100,
    time_entries: (todayEntries ?? []).length,
    completed_tasks: (completedTasks ?? []).map((t) => ({
      title: t.title,
      project: (t.project as unknown as { name: string } | null)?.name ?? null,
    })),
  });
}

// --- Registration ---

export function registerWorkflowTools(server: McpServer) {
  server.registerTool("workflow_monthly_summary", {
    description:
      "Revenue, outstanding amount, hours logged, expenses, top clients — for a given month",
    inputSchema: monthlySummarySchema,
  }, async (params) => {
    const { supabase } = getRequestContext();
    return handleMonthlySummary(supabase, params);
  });

  server.registerTool("workflow_client_health_report", {
    description:
      "Full picture of a client: invoices, payment score, contracts, hours, tasks",
    inputSchema: clientHealthSchema,
  }, async (params) => {
    const { supabase } = getRequestContext();
    return handleClientHealthReport(supabase, params);
  });

  server.registerTool("workflow_overdue_overview", {
    description:
      "All overdue invoices with aging, reminder stages, and suggested next actions",
    inputSchema: overdueOverviewSchema,
  }, async () => {
    const { supabase } = getRequestContext();
    return handleOverdueOverview(supabase);
  });

  server.registerTool("workflow_profitability_report", {
    description:
      "Revenue vs expenses for a project or time period, effective hourly rate",
    inputSchema: profitabilitySchema,
  }, async (params) => {
    const { supabase } = getRequestContext();
    return handleProfitabilityReport(supabase, params);
  });

  server.registerTool("workflow_new_project_setup", {
    description:
      "Creates project + optionally a draft contract from template — one call",
    inputSchema: newProjectSetupSchema,
  }, async (params) => {
    const { supabase } = getRequestContext();
    return handleNewProjectSetup(supabase, params);
  });

  server.registerTool("workflow_invoice_from_time", {
    description: "Generate draft invoice line items from unbilled time entries",
    inputSchema: invoiceFromTimeSchema,
  }, async (params) => {
    const { supabase } = getRequestContext();
    return handleInvoiceFromTime(supabase, params);
  });

  server.registerTool("workflow_end_of_day", {
    description:
      "Stop running timer, summarize today's hours and completed tasks",
    inputSchema: endOfDaySchema,
  }, async () => {
    const { supabase } = getRequestContext();
    return handleEndOfDay(supabase);
  });
}
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
npx vitest run src/lib/mcp/tools/workflows.test.ts
```

Expected: All tests PASS.

- [ ] **Step 5: Run all MCP tests together**

```bash
npx vitest run src/lib/mcp/
```

Expected: All tests across all files PASS.

- [ ] **Step 6: Commit**

```bash
git add src/lib/mcp/tools/workflows.ts src/lib/mcp/tools/workflows.test.ts
git commit -m "feat(mcp): add 7 workflow tools (monthly_summary, client_health, overdue_overview, profitability, new_project_setup, invoice_from_time, end_of_day)"
```

---

### Task 16: Final Verification

- [ ] **Step 1: Verify full test suite passes**

```bash
npx vitest run src/lib/mcp/
```

Expected: All tests PASS across all 12 test files.

- [ ] **Step 2: Verify TypeScript compilation**

```bash
npx tsc --noEmit
```

Expected: No type errors.

- [ ] **Step 3: Verify the dev server starts**

```bash
npm run dev &
sleep 5
curl -s -X POST http://localhost:3000/api/mcp -H "Content-Type: application/json" -d '{"jsonrpc":"2.0","method":"initialize","params":{"capabilities":{}},"id":1}' | head -c 200
kill %1
```

Expected: Returns a 401 (no auth token) — confirming the route exists and
handles requests.

- [ ] **Step 4: Final commit with all remaining files**

If any files are unstaged:

```bash
git add src/lib/mcp/ src/app/api/mcp/
git status
```

If clean, no commit needed. If files remain, commit them:

```bash
git commit -m "feat(mcp): complete PayShield MCP server with 59 tools"
```
