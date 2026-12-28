-- ============================================================
-- Ruben Portfolio — Supabase Postgres & Storage Schema
-- Run this once in your Supabase Dashboard -> SQL Editor.
-- ============================================================

-- 1. Site profile (single row, id = 1)
create table if not exists public.portfolio_profile (
  id integer primary key check (id = 1),
  data jsonb not null,
  updated_at timestamptz not null default now()
);

-- 2. Portfolio items (works, projects, video edits, achievements, certificates)
create table if not exists public.portfolio_items (
  id text primary key,
  slug text unique not null,
  category text not null check (category in ('work', 'project', 'video', 'achievement', 'certificate')),
  title text not null,
  subtitle text not null default '',
  description text not null default '',
  cover_url text not null default '',
  video_url text not null default '',
  video_aspect text not null default '16:9',
  video_duration text not null default '',
  gallery jsonb not null default '[]'::jsonb,
  tags jsonb not null default '[]'::jsonb,
  year text not null default '',
  date_label text not null default '',
  featured boolean not null default false,
  status text not null default 'published' check (status in ('published', 'draft')),
  sort_order integer not null default 0,
  external_url text not null default '',
  repo_url text not null default '',
  client text not null default '',
  role text not null default '',
  issuer text not null default '',
  project_status text not null default 'live',
  metrics text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_portfolio_items_category
  on public.portfolio_items (category);
create index if not exists idx_portfolio_items_status_sort
  on public.portfolio_items (status, sort_order);

-- 3. Admin credentials override (updated from /admin -> Security)
create table if not exists public.portfolio_admin (
  id integer primary key check (id = 1),
  username text not null,
  password_hash text not null,
  session_version integer not null default 1,
  updated_at timestamptz not null default now()
);

-- Enable RLS (Next.js API uses the service role key, so anon access stays locked down)
alter table public.portfolio_profile enable row level security;
alter table public.portfolio_items enable row level security;
alter table public.portfolio_admin enable row level security;

-- 4. Optional: Create a public Storage bucket for uploaded images & videos
--    (Skip this if you use Vercel Blob via BLOB_READ_WRITE_TOKEN instead.)
insert into storage.buckets (id, name, public)
values ('portfolio-media', 'portfolio-media', true)
on conflict (id) do nothing;
