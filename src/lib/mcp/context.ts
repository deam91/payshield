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
