-- Persistent OAuth authorization store for MCP (replaces in-memory Maps that
-- reset on every cold start in serverless).
create table if not exists mcp_oauth_pending (
  id text primary key,
  redirect_uri text not null,
  code_challenge text not null,
  code_challenge_method text not null,
  state text not null,
  client_id text not null,
  created_at timestamptz not null default now()
);

create table if not exists mcp_oauth_codes (
  code text primary key,
  access_token text not null,
  refresh_token text,
  redirect_uri text not null,
  code_challenge text not null,
  code_challenge_method text not null,
  created_at timestamptz not null default now()
);

-- Auto-cleanup expired entries (5 min TTL)
create or replace function mcp_oauth_cleanup()
returns void
language sql
security definer
as $$
  delete from mcp_oauth_pending where created_at < now() - interval '5 minutes';
  delete from mcp_oauth_codes where created_at < now() - interval '5 minutes';
$$;
