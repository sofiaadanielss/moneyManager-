begin;
create table public.money_entries (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  date date not null,
  name text not null check (length(trim(name)) between 1 and 80),
  cents bigint not null check (cents between -99999999999 and 99999999999),
  opening boolean not null default false,
  check (case when opening then cents >= 0 else cents <> 0 end)
);
create unique index one_opening_per_user on public.money_entries(owner_id) where opening;
create index entries_by_owner on public.money_entries(owner_id, date desc, id);
alter table public.money_entries enable row level security;
revoke all on public.money_entries from public, anon, authenticated;
grant select, insert on public.money_entries to authenticated;
create policy read_own on public.money_entries for select to authenticated
  using ((select auth.uid()) = owner_id);
create policy add_own on public.money_entries for insert to authenticated
  with check ((select auth.uid()) = owner_id);
commit;
