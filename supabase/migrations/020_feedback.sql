-- Helper: check if the current user has the admin claim in app_metadata.
-- Set the claim per-user with:
--   UPDATE auth.users SET raw_app_meta_data = raw_app_meta_data || '{"is_admin": true}'::jsonb WHERE email = 'you@example.com';
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
as $$
  select coalesce(
    (auth.jwt() -> 'app_metadata' ->> 'is_admin')::boolean,
    false
  );
$$;

-- Feedback table for bug reports and feature requests
create table if not exists public.feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category text not null check (category in ('bug', 'feature')),
  title text not null,
  description text not null,
  screenshot_url text,
  page_url text not null,
  status text not null default 'new' check (status in ('new', 'reviewed', 'resolved')),
  created_at timestamptz not null default now()
);

-- RLS
alter table public.feedback enable row level security;

create policy "Users can insert own feedback"
  on public.feedback for insert
  to authenticated
  with check (user_id = auth.uid());

create policy "Users can read own feedback"
  on public.feedback for select
  to authenticated
  using (user_id = auth.uid());

create policy "Admins can read all feedback"
  on public.feedback for select
  to authenticated
  using (public.is_admin());

create policy "Admins can update all feedback"
  on public.feedback for update
  to authenticated
  using (public.is_admin());

-- Storage bucket for screenshots (private)
insert into storage.buckets (id, name, public)
values ('feedback', 'feedback', false)
on conflict (id) do nothing;

-- Authenticated users can upload to their own folder
create policy "Users can upload feedback screenshots"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'feedback' and (storage.foldername(name))[1] = auth.uid()::text);

-- Authenticated users can read their own screenshots
create policy "Users can read own feedback screenshots"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'feedback' and (storage.foldername(name))[1] = auth.uid()::text);

-- Admins can read all feedback screenshots
create policy "Admins can read all feedback screenshots"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'feedback' and public.is_admin());
