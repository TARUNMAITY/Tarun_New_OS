-- =========================================================================
-- LEDGER OS v3 — SALES INTELLIGENCE + ENQUIRY ENGINE
-- Run in Supabase SQL Editor AFTER v2-upgrade.sql
-- =========================================================================

create table if not exists sales_customers (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  name text not null,
  company text default '',
  designation text default '',
  industry text default '',
  phone text default '',
  email text default '',
  city text default '',
  state text default '',
  source text default 'Cold call',
  product_interest text default '',
  current_solution text default '',
  pain_points text default '',
  budget_range text default '',
  timeline text default '',
  decision_maker text default 'Yes',
  decision_makers_list text default '',
  competitors_considered text default '',
  personality_type text default 'Analytical',
  communication_style text default 'Email',
  key_motivators text default '',
  concerns text default '',
  relationship_warmth int default 3,
  stage text default 'Lead' check (stage in ('Lead','Qualified','Proposal Sent','Negotiation','Won','Lost','On Hold')),
  probability int default 10,
  deal_value numeric default 0,
  currency text default 'INR',
  next_action text default '',
  next_action_date date,
  assigned_to text default 'self',
  follow_up_log text default '[]',
  sale_closed_date date,
  final_value numeric default 0,
  satisfaction_score int,
  referral_potential text default 'Medium',
  post_sale_notes text default '',
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table sales_customers enable row level security;
create policy "sales_owner" on sales_customers for all
  using (auth.uid() = user_id or is_admin())
  with check (auth.uid() = user_id or is_admin());

create table if not exists enquiries (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  question text not null,
  answer text not null,
  source text default 'Claude AI',
  created_at timestamptz default now()
);

alter table enquiries enable row level security;
create policy "enquiries_owner" on enquiries for all
  using (auth.uid() = user_id or is_admin())
  with check (auth.uid() = user_id or is_admin());
