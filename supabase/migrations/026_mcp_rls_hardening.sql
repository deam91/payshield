-- ============================================================================
-- 026: Enable RLS on MCP tables (security hardening)
-- ============================================================================
-- These tables were created without RLS, meaning the public anon key could
-- query them directly. Enabling RLS with zero policies = zero anon access.
-- Service-role access (used by all MCP server code) bypasses RLS.

ALTER TABLE mcp_oauth_pending ENABLE ROW LEVEL SECURITY;
ALTER TABLE mcp_oauth_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE mcp_rate_limits ENABLE ROW LEVEL SECURITY;
