# PayShield MCP Server Design

## Overview

An MCP (Model Context Protocol) server that lets freelancers manage their
PayShield business through AI assistants (Claude Code, Cursor, etc.). Built into
the existing Next.js app, using Supabase OAuth for authentication.

**Dual-purpose:** Interfaces are designed so PayShield's own future AI flows can
reuse the same tools without rework.

## Decisions

| Decision         | Choice                                       | Rationale                                                                                  |
| ---------------- | -------------------------------------------- | ------------------------------------------------------------------------------------------ |
| Audience         | User-facing (freelancers via AI assistants)  | Primary use case; platform AI flows reuse same interfaces later                            |
| Action scope     | Full control except subscription management  | Subscription stays in Stripe portal                                                        |
| Tool granularity | Granular tools + workflow tools              | One tool per operation for clarity; workflow tools for common multi-step flows             |
| Auth             | OAuth via Supabase (Authorization Code flow) | Supabase supports acting as OAuth provider; reuses existing auth infra                     |
| Hosting          | Built into Next.js app (API routes)          | No extra infra; shares codebase, Supabase client, service logic                            |
| Tier enforcement | Mirrors dashboard (Free/Pro)                 | MCP is just another interface, same rules apply                                            |
| Interface design | Dual-purpose from the start                  | Clean input/output shapes usable by both external AI clients and future internal AI agents |
| V1 scope         | All entities                                 | Marginal effort per entity is low once transport + auth are in place                       |

## Architecture & Transport

The MCP server lives inside the existing Next.js app as API routes under
`/api/mcp/`. It uses HTTP+SSE transport - a single endpoint that handles both
the initial HTTP request and streams responses via Server-Sent Events.

```
Client (Claude Code, Cursor, etc.)
  |
  +-- HTTP POST --> /api/mcp  (MCP message endpoint)
  |                    |
  |                    +-- Validates OAuth token (Supabase JWT)
  |                    +-- Resolves user_id + subscription tier
  |                    +-- Routes to tool handler
  |                    |     +-- Reuses existing service logic
  |                    |           (same Supabase queries the dashboard uses)
  |                    +-- Returns MCP response (JSON-RPC)
  |
  +-- SSE stream <-- /api/mcp  (server-initiated messages)
```

**Key decisions:**

- **Single route**: `/api/mcp` handles all MCP traffic via JSON-RPC message
  routing
- **Reuses existing logic**: Tool handlers call the same Supabase queries and
  service functions the dashboard already uses
- **Stateless**: Each request authenticates independently, no session state on
  the server
- **Rate limiting**: Per-user rate limits (60/min Free, 120/min Pro)

## Authentication & Authorization

### OAuth Flow via Supabase as OAuth Provider

1. Register the MCP server as an OAuth client in Supabase (gets `client_id` +
   `client_secret`)
2. User goes to PayShield Settings -> "Connect AI Assistant"
3. Redirects to Supabase's authorize endpoint - user logs in and consents
4. Supabase redirects back with an authorization code
5. PayShield exchanges the code for an access token + refresh token
6. PayShield displays the access token (and a pre-filled MCP config JSON
   snippet) for the user to copy into their AI client's MCP config file
7. Every MCP request includes the token - server validates the JWT against
   Supabase's signing key

### Why This Works

- Standard OAuth2 Authorization Code flow - no custom auth to build
- Supabase JWTs contain `user_id` and can be validated without a database call
- Refresh tokens handle expiry automatically
- Revocation from Settings kills MCP access immediately
- RLS still works - the JWT carries the user context Supabase expects

### Authorization Model

- All Supabase queries use the user's JWT context -> same RLS as dashboard
- Subscription management tools are absent from the tool catalog (not gated,
  just excluded)
- Tier enforcement: handlers check `subscription_tier` from the user's profile
  before executing gated operations, return clear error + upgrade context
- V1 ships with single `full_access` scope; interface supports granular scopes
  later (e.g., `invoices:read`, `invoices:write`)

## Tool Catalog

### Naming Convention

All tools follow `{entity}_{action}` pattern with namespaced names for
scannability.

### Clients (6 tools)

| Tool                    | Description                                                    |
| ----------------------- | -------------------------------------------------------------- |
| `clients_list`          | List all clients with optional filters (search, payment score) |
| `clients_get`           | Get a single client with full details                          |
| `clients_create`        | Create a new client                                            |
| `clients_update`        | Update client info                                             |
| `clients_delete`        | Delete a client (fails if they have active invoices/contracts) |
| `clients_payment_score` | Get a client's payment score breakdown                         |

### Invoices (10 tools)

| Tool                      | Description                                                       |
| ------------------------- | ----------------------------------------------------------------- |
| `invoices_list`           | List invoices with filters (status, client, date range)           |
| `invoices_get`            | Get a single invoice with line items and reminder status          |
| `invoices_create`         | Create a draft invoice (line items, client, due date, tax, notes) |
| `invoices_update`         | Update a draft invoice                                            |
| `invoices_delete`         | Delete a draft invoice (only drafts)                              |
| `invoices_send`           | Send invoice via email to client (moves status to "sent")         |
| `invoices_mark_paid`      | Mark an invoice as paid                                           |
| `invoices_send_reminder`  | Manually trigger a reminder for an overdue invoice                |
| `invoices_skip_to_stage`  | Jump to a specific reminder stage                                 |
| `invoices_apply_late_fee` | Apply late fee to an overdue invoice                              |

### Contracts (7 tools)

| Tool                         | Description                                               |
| ---------------------------- | --------------------------------------------------------- |
| `contracts_list`             | List contracts with filters (status, client, template)    |
| `contracts_get`              | Get a contract with signing status                        |
| `contracts_create`           | Create a contract from a template (5 templates available) |
| `contracts_update`           | Update a draft contract                                   |
| `contracts_delete`           | Delete a draft contract                                   |
| `contracts_send`             | Send contract for manual signing via email                |
| `contracts_send_for_signing` | Send to DocuSign/Dropbox Sign for e-signature             |

### Time Tracking (7 tools)

| Tool               | Description                                                    |
| ------------------ | -------------------------------------------------------------- |
| `time_list`        | List time entries with filters (project, date range, billable) |
| `time_get`         | Get a single time entry                                        |
| `time_create`      | Log a manual time entry                                        |
| `time_update`      | Update a time entry                                            |
| `time_delete`      | Delete a time entry                                            |
| `time_start_timer` | Start the running timer on a project                           |
| `time_stop_timer`  | Stop the running timer                                         |

### Tasks (6 tools)

| Tool                | Description                                                         |
| ------------------- | ------------------------------------------------------------------- |
| `tasks_list`        | List tasks with filters (project, status, priority)                 |
| `tasks_get`         | Get a single task                                                   |
| `tasks_create`      | Create a task (title, project, priority, due date, estimated hours) |
| `tasks_update`      | Update a task (including status changes)                            |
| `tasks_delete`      | Delete a task                                                       |
| `tasks_start_timer` | Start the timer from a task (links to time tracking)                |

### Expenses (5 tools)

| Tool              | Description                                                 |
| ----------------- | ----------------------------------------------------------- |
| `expenses_list`   | List expenses with filters (category, date range, billable) |
| `expenses_get`    | Get a single expense                                        |
| `expenses_create` | Log an expense (amount, category, date, receipt, billable)  |
| `expenses_update` | Update an expense                                           |
| `expenses_delete` | Delete an expense                                           |

### Projects (5 tools)

| Tool              | Description                                     |
| ----------------- | ----------------------------------------------- |
| `projects_list`   | List projects with filters (status, client)     |
| `projects_get`    | Get a project with linked time, tasks, expenses |
| `projects_create` | Create a project (name, client, hourly rate)    |
| `projects_update` | Update a project                                |
| `projects_delete` | Archive/delete a project                        |

### Demand Letters (3 tools)

| Tool                     | Description                              |
| ------------------------ | ---------------------------------------- |
| `demand_letters_list`    | List demand letters for an invoice       |
| `demand_letters_create`  | Generate a demand letter from a template |
| `demand_letters_get_pdf` | Get the PDF for a demand letter          |

### Utility (3 tools)

| Tool                 | Description                                   |
| -------------------- | --------------------------------------------- |
| `search`             | Global search across all entities             |
| `export_csv`         | Export data as CSV (invoices, time, expenses) |
| `notifications_list` | Get recent notifications                      |

### Entity Tools Total: 52

## Workflow Tools

Composite tools that orchestrate multiple entity operations into common
multi-step flows. They save tokens and reduce the chance of the AI fumbling a
sequence.

### Business Intelligence (4 tools)

| Tool                            | Description                                                                                                  |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `workflow_monthly_summary`      | Revenue earned, outstanding amount, hours logged, expenses, top clients - for a given month                  |
| `workflow_client_health_report` | Full picture of a client: invoices (paid/overdue), payment score, active contracts, logged hours, open tasks |
| `workflow_overdue_overview`     | All overdue invoices across all clients with aging, reminder stages, and suggested next actions              |
| `workflow_profitability_report` | Revenue vs expenses for a project or time period, effective hourly rate                                      |

### Multi-Step Operations (3 tools)

| Tool                         | Description                                                                                            |
| ---------------------------- | ------------------------------------------------------------------------------------------------------ |
| `workflow_new_project_setup` | Creates a project + links a client + optionally creates a contract from template - one call            |
| `workflow_invoice_from_time` | Takes unbilled time entries for a client/project, generates a draft invoice with line items pre-filled |
| `workflow_end_of_day`        | Stops any running timer, summarizes today's logged hours and completed tasks                           |

### Workflow Tools Total: 7

### Grand Total: 59 tools (52 entity + 7 workflow)

**Design principle:** Workflow tools are read-heavy composites or multi-step
conveniences. They don't do anything you couldn't do with entity tools - they
just do it in one call instead of 3-5. Each one returns structured data the AI
can present conversationally.

## Error Handling & Tier Enforcement

### Tier Enforcement

When a Free user hits a Pro-gated operation, the tool returns a structured
error:

```json
{
  "error": "tier_limit",
  "message": "Free plan allows 3 invoices per month. You've used 3.",
  "upgrade_hint": "Upgrade to Pro for unlimited invoices - $12.99/mo",
  "current_tier": "free",
  "limit": 3,
  "used": 3
}
```

### Free Tier Limits (mirrors dashboard)

- Invoices: 3/month
- Reminders: stage 1 only
- Contracts: 1/month, no DocuSign/Dropbox Sign
- Time tracking: 3 projects
- Tasks: no due dates or priority
- Expenses: 10/month
- View tracking: basic (viewed yes/no, no count/timestamps)
- Branding: PayShield footer on PDFs
- Export: CSV only

### Error Types

| Error Code            | When                                               | Example                                      |
| --------------------- | -------------------------------------------------- | -------------------------------------------- |
| `not_found`           | Entity doesn't exist or belongs to another user    | "Invoice not found"                          |
| `validation_error`    | Bad input                                          | "Due date must be in the future"             |
| `invalid_state`       | Action not allowed in current state                | "Cannot delete a sent invoice - only drafts" |
| `dependency_conflict` | Can't delete because other entities depend on it   | "Cannot delete client with active invoices"  |
| `rate_limited`        | Too many requests                                  | "Rate limit exceeded. Try again in 30s"      |
| `provider_error`      | External service failed (Stripe, DocuSign, Resend) | "DocuSign API unavailable"                   |
| `tier_limit`          | Free tier limit reached                            | "Free plan allows 3 invoices per month"      |
| `token_expired`       | JWT has expired                                    | "Token expired. Re-authenticate."            |

### Consistent Error Shape

```json
{
  "error": "<error_code>",
  "message": "<human-readable explanation>",
  "details": {}
}
```

## Security

### Authentication Layer

- Every MCP request must carry a valid Supabase JWT - no anonymous access
- JWT signature verified against Supabase's signing key on every request
- Expired tokens return a clear `token_expired` error prompting re-auth

### Data Isolation

- All database queries go through Supabase with the user's JWT context -> RLS
  enforces row-level access
- No tool can access another user's data - same guarantee as the dashboard
- No admin/bypass mode exposed through MCP

### Input Validation

- All tool inputs validated with Zod schemas (consistent with existing API
  routes)
- File uploads (receipts) go through the same Supabase Storage path with
  user-scoped folders
- No raw SQL or arbitrary query parameters exposed

### Rate Limiting

- Per-user: 60 requests/minute (Free), 120 requests/minute (Pro)
- Rate limit headers returned in responses so the AI client can back off
  gracefully
- Burst tolerance for workflow tools (count as 1 request despite multiple
  internal operations)

### Destructive Action Safeguards

- Delete operations are soft where the entity supports it (projects -> archive)
- Hard deletes only on drafts (draft invoices, draft contracts)
- Cannot delete entities with active dependencies (client with invoices, project
  with time entries)
- Subscription management entirely absent from the tool catalog

### Audit Trail

- All MCP tool calls logged with `user_id`, tool name, timestamp, and
  success/failure
- MCP actions appear in the activity feed alongside dashboard actions

### Transport Security

- HTTPS only (enforced by Vercel)
- No sensitive data in URL parameters - all payloads in POST body
