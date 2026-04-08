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
  [key: string]: unknown;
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
  details?: Record<string, unknown>
): McpToolResult {
  return {
    isError: true,
    content: [
      {
        type: "text",
        text: JSON.stringify({ error: code, message, ...(details && { details }) }),
      },
    ],
  };
}

export function tierLimitError(
  feature: string,
  limit: number,
  used: number
): McpToolResult {
  return {
    isError: true,
    content: [
      {
        type: "text",
        text: JSON.stringify({
          error: "tier_limit",
          message: `Free plan allows ${limit} ${feature}. You've used ${used}.`,
          upgrade_hint: `Upgrade to Pro for unlimited ${feature} - $12.99/mo`,
          current_tier: "free",
          limit,
          used,
        }),
      },
    ],
  };
}
