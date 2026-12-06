create table if not exists public.drafts (
  id uuid primary key default gen_random_uuid(),
  slug text unique,
  draft jsonb not null,
  is_paid boolean not null default false,
  pin text,
  reference text unique,
  msisdn text,
  updated_at timestamptz not null default now()
);

alter table public.drafts add column if not exists reference text;
alter table public.drafts add column if not exists msisdn text;
create unique index if not exists drafts_reference_key on public.drafts(reference);
create index if not exists drafts_slug_msisdn_key on public.drafts(slug, msisdn);

alter table public.drafts enable row level security;

drop policy if exists "Allow draft reads" on public.drafts;
drop policy if exists "Allow draft writes" on public.drafts;
drop policy if exists "Allow draft updates" on public.drafts;
drop policy if exists "Public paid draft reads" on public.drafts;

-- Draft writes should be performed by an authenticated backend or service role.
-- Direct browser writes are intentionally disabled.

insert into storage.buckets (id, name, public)
values ('keepsakes', 'keepsakes', false)
on conflict (id) do update set public = false;

drop policy if exists "Public keepsake image reads" on storage.objects;

-- Storage uploads should use signed URLs issued by a backend.
-- Keep direct anonymous uploads disabled for production.
