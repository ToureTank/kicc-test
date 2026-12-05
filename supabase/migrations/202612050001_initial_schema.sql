-- ohanasikagawa classroom prototype: private, approved-user message board.
-- Run in the Supabase SQL Editor as the project owner.

create schema if not exists app_private;
revoke all on schema app_private from public, anon, authenticated;
grant usage on schema app_private to authenticated;

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 40),
  created_at timestamptz not null default now()
);

create table if not exists public.account_access (
  id uuid primary key references public.profiles (id) on delete cascade,
  role text not null default 'member' check (role in ('member', 'admin')),
  status text not null default 'pending' check (status in ('pending', 'approved', 'disabled')),
  created_at timestamptz not null default now()
);

create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles (id) on delete cascade,
  content text not null check (char_length(btrim(content)) between 1 and 2000),
  location_area text null check (location_area is null or char_length(location_area) <= 80),
  created_at timestamptz not null default now()
);

create index if not exists posts_created_at_idx on public.posts (created_at desc);
create index if not exists posts_author_id_idx on public.posts (author_id);
create index if not exists account_access_status_idx on public.account_access (status);

create or replace function app_private.is_approved_user()
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public
as $$
  select exists (
    select 1
    from public.account_access
    where id = auth.uid()
      and status = 'approved'
  );
$$;

create or replace function app_private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public
as $$
  select exists (
    select 1
    from public.account_access
    where id = auth.uid()
      and role = 'admin'
      and status = 'approved'
  );
$$;

revoke all on function app_private.is_approved_user() from public, anon;
revoke all on function app_private.is_admin() from public, anon;
grant execute on function app_private.is_approved_user() to authenticated;
grant execute on function app_private.is_admin() to authenticated;

create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  candidate_name text;
begin
  candidate_name := coalesce(
    nullif(btrim(new.raw_user_meta_data ->> 'display_name'), ''),
    nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
    'Member'
  );

  insert into public.profiles (id, display_name)
  values (new.id, left(candidate_name, 40))
  on conflict (id) do nothing;
  insert into public.account_access (id, role, status)
  values (new.id, 'member', 'pending')
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_profile on auth.users;
create trigger on_auth_user_created_profile
  after insert on auth.users
  for each row execute procedure public.handle_new_auth_user();

alter table public.profiles enable row level security;
alter table public.account_access enable row level security;
alter table public.posts enable row level security;

revoke all on table public.profiles from public, anon, authenticated;
revoke all on table public.account_access from public, anon, authenticated;
revoke all on table public.posts from public, anon, authenticated;

grant select on table public.profiles to authenticated;
grant select on table public.account_access to authenticated;
grant update (status) on table public.account_access to authenticated;
grant select, insert, delete on table public.posts to authenticated;

drop policy if exists "profiles_select_self_or_approved" on public.profiles;
create policy "profiles_select_self_or_approved"
  on public.profiles for select to authenticated
  using (id = auth.uid() or app_private.is_approved_user());

drop policy if exists "account_access_select_self_or_admin" on public.account_access;
create policy "account_access_select_self_or_admin"
  on public.account_access for select to authenticated
  using (id = auth.uid() or app_private.is_admin());

drop policy if exists "account_access_admin_update_status" on public.account_access;
create policy "account_access_admin_update_status"
  on public.account_access for update to authenticated
  using (app_private.is_admin())
  with check (app_private.is_admin());

drop policy if exists "posts_select_approved" on public.posts;
create policy "posts_select_approved"
  on public.posts for select to authenticated
  using (app_private.is_approved_user());

drop policy if exists "posts_insert_own_approved" on public.posts;
create policy "posts_insert_own_approved"
  on public.posts for insert to authenticated
  with check (
    author_id = auth.uid()
    and app_private.is_approved_user()
  );

drop policy if exists "posts_delete_own_or_admin" on public.posts;
create policy "posts_delete_own_or_admin"
  on public.posts for delete to authenticated
  using (
    app_private.is_approved_user()
    and (author_id = auth.uid() or app_private.is_admin())
  );

-- Deliberately no anonymous policy, no profile insert policy, and no posts UPDATE policy.
