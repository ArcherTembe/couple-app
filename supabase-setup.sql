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

create table if not exists public.draft_shares (
  slug text primary key references public.drafts(slug) on delete cascade,
  token_hash text not null unique,
  passcode_salt text not null,
  passcode_hash text not null,
  updated_at timestamptz not null default now()
);

alter table public.draft_shares enable row level security;

grant select, insert, update, delete on table public.draft_shares to service_role;

drop policy if exists "Allow draft reads" on public.drafts;
drop policy if exists "Allow draft writes" on public.drafts;
drop policy if exists "Allow draft updates" on public.drafts;
drop policy if exists "Public paid draft reads" on public.drafts;
drop policy if exists "Public draft share reads" on public.draft_shares;
drop policy if exists "Public draft share writes" on public.draft_shares;

-- Draft writes should be performed by an authenticated backend or service role.
-- Direct browser writes are intentionally disabled.
-- Partner preview links are also managed only by the service-role backend.

insert into storage.buckets (id, name, public)
values ('keepsakes', 'keepsakes', false)
on conflict (id) do update set public = false;

drop policy if exists "Public keepsake image reads" on storage.objects;

-- Storage uploads should use signed URLs issued by a backend.
-- Keep direct anonymous uploads disabled for production.
