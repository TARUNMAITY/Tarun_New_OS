-- =========================================================================
-- LEDGER OS — DATABASE SCHEMA
-- Run this once in Supabase: Project -> SQL Editor -> New query -> paste -> Run
-- =========================================================================

-- Profiles table: extends Supabase's built-in auth.users with role + name.
-- Supabase Auth already handles password hashing, sessions, and login
-- security for us — we never store raw passwords ourselves.
create table profiles (
  id uuid references auth.users(id) on delete cascade primary key,
  username text unique not null,
  display_name text not null,
  role text not null default 'member' check (role in ('admin', 'member')),
  created_at timestamptz default now()
);

-- Habits
create table habits (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  name text not null,
  streak int default 0,
  log boolean[] default '{}',
  created_at timestamptz default now()
);

-- Daily activities
create table activities (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  title text not null,
  activity_date date not null default current_date,
  status text not null default 'Todo' check (status in ('Todo', 'Done')),
  created_at timestamptz default now()
);

-- Expenses / income
create table expenses (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  title text not null,
  amount numeric not null,
  category text not null default 'Other',
  entry_type text not null check (entry_type in ('income', 'expense')),
  entry_date date not null default current_date,
  created_at timestamptz default now()
);

-- Professional work tasks (admin can assign to any user)
create table work_tasks (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  title text not null,
  priority text not null default 'Medium' check (priority in ('High', 'Medium', 'Low')),
  status text not null default 'Todo' check (status in ('Todo', 'In Progress', 'Done')),
  due_date date,
  assigned_by text default 'self',
  created_at timestamptz default now()
);

-- Personal goals
create table goals (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  title text not null,
  horizon text not null default 'Monthly' check (horizon in ('Daily','Weekly','Monthly','Quarterly','Yearly','Lifetime')),
  progress int default 0 check (progress >= 0 and progress <= 100),
  created_at timestamptz default now()
);

-- =========================================================================
-- ROW LEVEL SECURITY
-- This is the core of "users only see their own data, admin sees everyone's"
-- =========================================================================

alter table profiles enable row level security;
alter table habits enable row level security;
alter table activities enable row level security;
alter table expenses enable row level security;
alter table work_tasks enable row level security;
alter table goals enable row level security;

-- Helper: is the current logged-in user an admin?
create or replace function is_admin()
returns boolean as $$
  select exists (
    select 1 from profiles where id = auth.uid() and role = 'admin'
  );
$$ language sql security definer stable;

-- Profiles: everyone can see all profiles (needed for admin user list + signup uniqueness check)
create policy "profiles_select_all" on profiles for select using (true);
create policy "profiles_insert_self" on profiles for insert with check (auth.uid() = id);
create policy "profiles_update_self" on profiles for update using (auth.uid() = id);

-- Generic pattern applied to each data table:
-- - a user can do everything to their OWN rows
-- - an admin can do everything to ANYONE's rows (for the admin panel + assigning tasks)

create policy "habits_owner" on habits for all
  using (auth.uid() = user_id or is_admin())
  with check (auth.uid() = user_id or is_admin());

create policy "activities_owner" on activities for all
  using (auth.uid() = user_id or is_admin())
  with check (auth.uid() = user_id or is_admin());

create policy "expenses_owner" on expenses for all
  using (auth.uid() = user_id or is_admin())
  with check (auth.uid() = user_id or is_admin());

create policy "work_tasks_owner" on work_tasks for all
  using (auth.uid() = user_id or is_admin())
  with check (auth.uid() = user_id or is_admin());

create policy "goals_owner" on goals for all
  using (auth.uid() = user_id or is_admin())
  with check (auth.uid() = user_id or is_admin());

-- =========================================================================
-- AFTER RUNNING THIS FILE:
-- 1. Go to Authentication -> Users in Supabase, manually invite/create:
--    - an account for yourself (Tarun) — set your own password there
--    - an account for Sarbani — she sets her own password, or you create
--      it and share it with her to change on first login
-- 2. Then run the matching INSERT into `profiles` for each (see seed.sql)
-- =========================================================================
