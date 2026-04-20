create extension if not exists "pgcrypto";

create table if not exists public.businesses (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  gstin text,
  phone text,
  address text,
  created_at timestamptz not null default now()
);

create table if not exists public.parties (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  phone text,
  email text,
  gstin text,
  party_type text not null default 'customer' check (party_type in ('customer','supplier')),
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  party_id uuid not null references public.parties(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  entry_type text not null check (entry_type in ('gave','got')),
  amount numeric(14,2) not null check (amount > 0),
  note text,
  txn_date date not null default current_date,
  created_at timestamptz not null default now()
);

alter table public.businesses enable row level security;
alter table public.parties enable row level security;
alter table public.transactions enable row level security;

drop policy if exists "biz_owner" on public.businesses;
create policy "biz_owner" on public.businesses for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());

drop policy if exists "parties_owner" on public.parties;
create policy "parties_owner" on public.parties for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());

drop policy if exists "txn_owner" on public.transactions;
create policy "txn_owner" on public.transactions for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());

create or replace view public.party_balances as
select
  parties.id as party_id,
  parties.business_id,
  parties.owner_id,
  parties.name,
  parties.party_type,
  coalesce(sum(case when transactions.entry_type = 'gave' then transactions.amount else -transactions.amount end), 0)::numeric(14,2) as balance
from public.parties
left join public.transactions on transactions.party_id = parties.id
group by parties.id, parties.business_id, parties.owner_id, parties.name, parties.party_type;
