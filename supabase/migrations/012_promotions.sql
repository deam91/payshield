-- Promotions: one active promotion shown in sidebar
create table promotions (
  id uuid primary key default gen_random_uuid(),
  label text not null default 'New',
  label_color text not null default 'green', -- 'green' | 'blue' | 'purple'
  title text not null,
  description text not null,
  cta_text text not null,
  cta_url text not null,
  active boolean not null default false,
  created_at timestamptz default now()
);

-- Per-user dismissal log (permanent, idempotent via primary key)
create table promotion_dismissals (
  user_id uuid references auth.users(id) on delete cascade,
  promotion_id uuid references promotions(id) on delete cascade,
  dismissed_at timestamptz default now(),
  primary key (user_id, promotion_id)
);

-- RLS
alter table promotions enable row level security;
create policy "Promotions readable by authenticated users"
  on promotions for select to authenticated using (true);

alter table promotion_dismissals enable row level security;
create policy "Users manage their own dismissals"
  on promotion_dismissals for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
