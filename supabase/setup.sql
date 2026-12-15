-- Dhukri Supabase Database Setup
-- Run this script in the Supabase SQL Editor.
-- All tables enforce Row-Level Security so each authenticated user can only access their own rows.

create extension if not exists pgcrypto;

-- Helper function to keep updated_at current
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 1. requests: one profile/request configuration per user
create table if not exists public.requests (
  user_id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  contact_email text,
  letter_language text not null default 'ar' check (letter_language in ('ar', 'en')),
  opened_by text check (opened_by in ('father', 'mother', 'grandfather', 'grandmother', 'relative', 'myself', 'unsure')),
  shares_hint text,
  year_from integer check (year_from is null or (year_from >= 1980 and year_from <= 2100)),
  year_to integer check (year_to is null or (year_to >= 1980 and year_to <= 2100)),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint requests_year_order check (year_from is null or year_to is null or year_to >= year_from)
);

alter table public.requests
  add column if not exists shares_hint text;

-- 2. bank_requests: one row per selected bank per user
create table if not exists public.bank_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  bank_key text not null,
  bank_name_ar text not null,
  bank_name_en text not null,
  is_custom boolean not null default false,
  status text not null default 'not_sent' check (status in ('not_sent', 'waiting', 'found', 'nothing', 'more_info')),
  sent_at timestamptz,
  updated_at timestamptz not null default now(),
  constraint bank_requests_user_bank_unique unique (user_id, bank_key)
);

create index if not exists idx_bank_requests_user_id on public.bank_requests (user_id);

-- 3. found_accounts: optional details for accounts reported by a bank
create table if not exists public.found_accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  bank_request_id uuid not null references public.bank_requests(id) on delete cascade,
  account_type text,
  opened_by text check (opened_by is null or opened_by in ('father', 'mother', 'grandfather', 'grandmother', 'relative', 'myself', 'unsure')),
  year_opened integer check (year_opened is null or (year_opened >= 1980 and year_opened <= 2100)),
  account_status text not null default 'dormant' check (account_status in ('active', 'dormant', 'closed')),
  balance numeric(12, 3),
  created_at timestamptz not null default now()
);

create index if not exists idx_found_accounts_user_id on public.found_accounts (user_id);
create index if not exists idx_found_accounts_bank_request_id on public.found_accounts (bank_request_id);

-- Keep updated_at current on updates
drop trigger if exists trg_requests_updated_at on public.requests;
create trigger trg_requests_updated_at
  before update on public.requests
  for each row execute function public.set_updated_at();

drop trigger if exists trg_bank_requests_updated_at on public.bank_requests;
create trigger trg_bank_requests_updated_at
  before update on public.bank_requests
  for each row execute function public.set_updated_at();

-- Enable Row-Level Security on all tables
alter table public.requests enable row level security;
alter table public.bank_requests enable row level security;
alter table public.found_accounts enable row level security;

-- Lock down permissions: authenticated role only, nothing for anonymous users
revoke all on public.requests from anon, public;
revoke all on public.bank_requests from anon, public;
revoke all on public.found_accounts from anon, public;

grant select, insert, update, delete on public.requests to authenticated;
grant select, insert, update, delete on public.bank_requests to authenticated;
grant select, insert, update, delete on public.found_accounts to authenticated;

-- RLS policies for public.requests
drop policy if exists "requests_select_own" on public.requests;
create policy "requests_select_own"
  on public.requests for select
  to authenticated
  using (user_id = auth.uid());

drop policy if exists "requests_insert_own" on public.requests;
create policy "requests_insert_own"
  on public.requests for insert
  to authenticated
  with check (user_id = auth.uid());

drop policy if exists "requests_update_own" on public.requests;
create policy "requests_update_own"
  on public.requests for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "requests_delete_own" on public.requests;
create policy "requests_delete_own"
  on public.requests for delete
  to authenticated
  using (user_id = auth.uid());

-- RLS policies for public.bank_requests
drop policy if exists "bank_requests_select_own" on public.bank_requests;
create policy "bank_requests_select_own"
  on public.bank_requests for select
  to authenticated
  using (user_id = auth.uid());

drop policy if exists "bank_requests_insert_own" on public.bank_requests;
create policy "bank_requests_insert_own"
  on public.bank_requests for insert
  to authenticated
  with check (user_id = auth.uid());

drop policy if exists "bank_requests_update_own" on public.bank_requests;
create policy "bank_requests_update_own"
  on public.bank_requests for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "bank_requests_delete_own" on public.bank_requests;
create policy "bank_requests_delete_own"
  on public.bank_requests for delete
  to authenticated
  using (user_id = auth.uid());

-- RLS policies for public.found_accounts
drop policy if exists "found_accounts_select_own" on public.found_accounts;
create policy "found_accounts_select_own"
  on public.found_accounts for select
  to authenticated
  using (user_id = auth.uid());

drop policy if exists "found_accounts_insert_own" on public.found_accounts;
create policy "found_accounts_insert_own"
  on public.found_accounts for insert
  to authenticated
  with check (
    user_id = auth.uid()
    and exists (
      select 1
      from public.bank_requests br
      where br.id = bank_request_id
        and br.user_id = auth.uid()
    )
  );

drop policy if exists "found_accounts_update_own" on public.found_accounts;
create policy "found_accounts_update_own"
  on public.found_accounts for update
  to authenticated
  using (user_id = auth.uid())
  with check (
    user_id = auth.uid()
    and exists (
      select 1
      from public.bank_requests br
      where br.id = bank_request_id
        and br.user_id = auth.uid()
    )
  );

drop policy if exists "found_accounts_delete_own" on public.found_accounts;
create policy "found_accounts_delete_own"
  on public.found_accounts for delete
  to authenticated
  using (user_id = auth.uid());
