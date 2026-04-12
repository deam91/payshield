-- Persistent rate-limit counters for MCP API (replaces in-memory Map that
-- resets on every cold start in serverless).
create table if not exists mcp_rate_limits (
  user_id uuid primary key references auth.users(id) on delete cascade,
  request_count int not null default 0,
  window_start timestamptz not null default now()
);

-- RPC: atomically check + increment the counter.
-- Returns JSON { allowed, retry_after_seconds }.
create or replace function mcp_rate_limit_check(
  p_user_id uuid,
  p_limit int,
  p_window_ms int default 60000
)
returns jsonb
language plpgsql
security definer
as $$
declare
  v_row mcp_rate_limits%rowtype;
  v_now timestamptz := now();
  v_window interval := make_interval(secs => p_window_ms / 1000.0);
begin
  -- Upsert: reset window if expired, otherwise keep existing
  insert into mcp_rate_limits (user_id, request_count, window_start)
  values (p_user_id, 0, v_now)
  on conflict (user_id) do nothing;

  select * into v_row from mcp_rate_limits where user_id = p_user_id for update;

  -- Window expired → reset
  if v_now - v_row.window_start >= v_window then
    update mcp_rate_limits
      set request_count = 1, window_start = v_now
      where user_id = p_user_id;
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
  update mcp_rate_limits
    set request_count = request_count + 1
    where user_id = p_user_id;

  return jsonb_build_object('allowed', true);
end;
$$;
