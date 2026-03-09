-- Run this in the Supabase SQL Editor (https://supabase.com/dashboard → SQL Editor)

-- Sessions table: replaces the in-memory paidSessions Map
create table if not exists public.sessions (
  id text primary key,                          -- Stripe checkout session ID
  user_id uuid references auth.users(id),       -- nullable for anonymous purchases
  idea_count int not null default 1,
  used boolean not null default false,
  tier text not null default 'basic',            -- 'basic' | 'max'
  chat_unlocked boolean not null default false,
  idea_content text not null default '',
  preferences jsonb,
  created_at timestamptz not null default now()
);

-- Ideas table: individual parsed ideas for the dashboard
create table if not exists public.ideas (
  id uuid primary key default gen_random_uuid(),
  session_id text references public.sessions(id),
  user_id uuid references auth.users(id),
  title text not null,
  content text not null,
  tier text not null default 'basic',
  created_at timestamptz not null default now()
);

-- Reviews table: star ratings + optional text per session
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  session_id text references public.sessions(id) unique,
  user_id uuid references auth.users(id),
  rating int not null check (rating >= 1 and rating <= 5),
  review_text text,
  created_at timestamptz not null default now()
);

-- Indexes for fast lookups
create index if not exists idx_sessions_user_id on public.sessions(user_id);
create index if not exists idx_ideas_user_id on public.ideas(user_id);
create index if not exists idx_ideas_session_id on public.ideas(session_id);
create index if not exists idx_reviews_session_id on public.reviews(session_id);

-- Row Level Security: users can only read their own data
alter table public.sessions enable row level security;
alter table public.ideas enable row level security;

create policy "Users can read own sessions"
  on public.sessions for select
  using (auth.uid() = user_id);

create policy "Users can read own ideas"
  on public.ideas for select
  using (auth.uid() = user_id);

alter table public.reviews enable row level security;

create policy "Users can read own reviews"
  on public.reviews for select
  using (auth.uid() = user_id);

-- Service role (used by webhooks/API routes) bypasses RLS automatically,
-- so no INSERT/UPDATE policies are needed for server-side writes.
