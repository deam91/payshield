-- Per-IP rate limit for /api/leads (anonymous lead capture from free tools
-- and the landing page). 5 submissions per IP per hour is well above any
-- legitimate human flow but caps script abuse. Same RPC pattern as
-- 022_mcp_rate_limits.sql / 027_ai_rate_limits.sql, but keyed by IP since
-- there's no user session at this endpoint.

create table if not exists lead_rate_limits (
  ip text primary key,
  request_count int not null default 0,
  window_start timestamptz not null default now()
);

-- RLS with zero policies = only service-role and security definer RPCs can
-- access. Same hardening as the AI / MCP rate-limit tables.
alter table lead_rate_limits enable row level security;

-- Periodic cleanup so this table doesn't grow unbounded with one-off IPs.
-- Run via the existing daily cron (or Supabase pg_cron later); for now any
-- service-role caller can trigger.
create or replace function lead_rate_limit_gc(
  p_max_age_hours int default 24
)
returns void
language sql
security definer
as $$
  delete from lead_rate_limits
  where window_start < now() - make_interval(hours => p_max_age_hours);
$$;

-- RPC: atomically check + increment the counter for this IP.
-- Returns JSON { allowed, retry_after_seconds }.
create or replace function lead_rate_limit_check(
  p_ip text,
  p_limit int default 5,
  p_window_ms int default 3600000
)
returns jsonb
language plpgsql
security definer
as $$
declare
  v_row lead_rate_limits%rowtype;
  v_now timestamptz := now();
  v_window interval := make_interval(secs => p_window_ms / 1000.0);
begin
  insert into lead_rate_limits (ip, request_count, window_start)
  values (p_ip, 0, v_now)
  on conflict (ip) do nothing;

  select * into v_row from lead_rate_limits where ip = p_ip for update;

  -- Window expired → reset
  if v_now - v_row.window_start >= v_window then
    update lead_rate_limits
      set request_count = 1, window_start = v_now
      where ip = p_ip;
    return jsonb_build_object('allowed', true);
  end if;

  -- Within window → check limit
  if v_row.request_count >= p_limit then
    return jsonb_build_object(
      'allowed', false,
      'retry_after_seconds', ceil(extract(epoch from (v_row.window_start + v_window - v_now)))
    );
  end if;

  -- Increment
  update lead_rate_limits
    set request_count = request_count + 1
    where ip = p_ip;

  return jsonb_build_object('allowed', true);
end;
$$;
