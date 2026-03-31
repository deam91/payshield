-- Notifications table
create table if not exists notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  type text not null,
  title text not null,
  message text not null default '',
  resource_type text,
  resource_id uuid,
  read boolean not null default false,
  created_at timestamptz not null default now()
);

-- Index for fetching user notifications
create index if not exists idx_notifications_user_read_created
  on notifications (user_id, read, created_at desc);

-- RLS
alter table notifications enable row level security;

create policy "Users can read own notifications"
  on notifications for select
  using (auth.uid() = user_id);

create policy "Users can update own notifications"
  on notifications for update
  using (auth.uid() = user_id);

-- Service role can insert (from API routes)
create policy "Service role can insert notifications"
  on notifications for insert
  with check (true);
