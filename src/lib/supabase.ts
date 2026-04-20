import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const anon = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!url || !anon) {
  console.warn('[LedgerBook] Supabase env vars missing. Copy .env.example to .env and fill in.');
}

export const supabase = createClient(url ?? '', anon ?? '', {
  auth: { persistSession: true, autoRefreshToken: true },
});

export type Party = {
  id: string;
  business_id: string;
  name: string;
  phone: string | null;
  email: string | null;
  gstin: string | null;
  party_type: 'customer' | 'supplier';
  notes: string | null;
  created_at: string;
};

export type Transaction = {
  id: string;
  business_id: string;
  party_id: string;
  entry_type: 'gave' | 'got';
  amount: number;
  note: string | null;
  txn_date: string;
  created_at: string;
};

export type Business = {
  id: string;
  owner_id: string;
  name: string;
  gstin: string | null;
  phone: string | null;
  address: string | null;
  created_at: string;
};

export type PartyBalance = {
  party_id: string;
  business_id: string;
  name: string;
  party_type: 'customer' | 'supplier';
  balance: number;
};
