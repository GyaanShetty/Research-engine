-- Sentinel persistence schema (optional — apply in the Supabase SQL editor).
-- The app runs fully on localStorage without this; enabling Supabase syncs
-- reports and watchlists across devices, keyed by the Clerk user id.

create table if not exists public.saved_reports (
  id uuid primary key default gen_random_uuid(),
  user_id text not null,
  title text not null,
  kind text not null,
  markdown text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.watchlists (
  user_id text primary key,
  token_slugs text[] not null default '{}',
  protocol_slugs text[] not null default '{}',
  updated_at timestamptz not null default now()
);

create index if not exists saved_reports_user_idx on public.saved_reports (user_id, created_at desc);

alter table public.saved_reports enable row level security;
alter table public.watchlists enable row level security;

-- RLS: authenticated users touch only their own rows. With Clerk as the
-- IdP, forward the Clerk JWT to Supabase and map `sub` to user_id.
create policy "own reports" on public.saved_reports
  for all using (auth.jwt() ->> 'sub' = user_id)
  with check (auth.jwt() ->> 'sub' = user_id);

create policy "own watchlist" on public.watchlists
  for all using (auth.jwt() ->> 'sub' = user_id)
  with check (auth.jwt() ->> 'sub' = user_id);
