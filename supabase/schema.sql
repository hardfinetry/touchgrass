-- TouchGrass Supabase Schema (Optional Cloud Sync)
-- Run this in the Supabase SQL Editor when enabling optional accounts & cloud sync.

create table if not exists public.walks (
  id uuid primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  date date not null,
  difficulty text not null check (difficulty in ('short', 'medium', 'long')),
  status text not null check (status in ('active', 'completed')),
  start_lat double precision not null,
  start_lng double precision not null,
  target_lat double precision not null,
  target_lng double precision not null,
  target_heading real not null,
  zone_lat double precision not null,
  zone_lng double precision not null,
  zone_radius_m integer not null,
  streetview_url text not null,
  curation_note text not null,
  used_hint boolean not null default false,
  is_demo boolean not null default false,
  user_photo_url text,
  similarity_score integer,
  ai_feedback text,
  distance_walked_m integer,
  completed_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists walks_user_date_idx on public.walks (user_id, date desc);

alter table public.walks enable row level security;

create policy "Users can view their own walks"
  on public.walks for select
  using (auth.uid() = user_id);

create policy "Users can insert their own walks"
  on public.walks for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own walks"
  on public.walks for update
  using (auth.uid() = user_id);

create policy "Users can delete their own walks"
  on public.walks for delete
  using (auth.uid() = user_id);
