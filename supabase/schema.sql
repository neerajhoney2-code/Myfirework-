-- LedgerBook B2B — Supabase schema
-- Run this in your Supabase SQL editor after creating a new project.

create extension if not exists "pgcrypto";

-- Businesses: one row per tenant (user's company)
create table if not exists public.businesses (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  gstin text,
  phone text,
  address text,
  created_at timestamptz not null default now()
);

create index if not exists businesses_owner_idx on public.businesses(owner_id);

-- Parties: customers or suppliers belonging to a business
create table if not exists public.parties (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  name text not null,
  phone text,
  email text,
  gstin text,
  party_type text not null default 'customer' check (party_type in ('customer','supplier')),
  notes text,
  created_at timestamptz not null default now()
);

create index if not exists parties_business_idx on public.parties(business_id);

-- Transactions: You Gave (debit) / You Got (credit)
create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  party_id uuid not null references public.parties(id) on delete cascade,
  entry_type text not null check (entry_type in ('gave','got')),
  amount numeric(14,2) not null check (amount > 0),
  note text,
  txn_date date not null default current_date,
  created_at timestamptz not null default now()
);

create index if not exists txn_party_idx on public.transactions(party_id, txn_date);
create index if not exists txn_business_idx on public.transactions(business_id, txn_date);

-- Row level security
alter table public.businesses enable row level security;
alter table public.parties enable row level security;
alter table public.transactions enable row level security;

-- Businesses: owner sees & manages own businesses
drop policy if exists "business_owner_all" on public.businesses;
create policy "business_owner_all" on public.businesses
  for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());

-- Parties: only if user owns the parent business
drop policy if exists "parties_by_owner" on public.parties;
create policy "parties_by_owner" on public.parties
  for all using (
    exists (select 1 from public.businesses b where b.id = parties.business_id and b.owner_id = auth.uid())
  ) with check (
    exists (select 1 from public.businesses b where b.id = parties.business_id and b.owner_id = auth.uid())
  );

-- Transactions: same tenancy rule
drop policy if exists "txn_by_owner" on public.transactions;
create policy "txn_by_owner" on public.transactions
  for all using (
    exists (select 1 from public.businesses b where b.id = transactions.business_id and b.owner_id = auth.uid())
  ) with check (
    exists (select 1 from public.businesses b where b.id = transactions.business_id and b.owner_id = auth.uid())
  );

-- Convenience view: per-party running balance (positive = party owes you)
create or replace view public.party_balances as
select
  p.id as party_id,
  p.business_id,
  p.name,
  p.party_type,
  coalesce(sum(case when t.entry_type = 'gave' then t.amount else -t.amount end), 0)::numeric(14,2) as balance
from public.parties p
left join public.transactions t on t.party_id = p.id
group by p.id, p.business_id, p.name, p.party_type;
