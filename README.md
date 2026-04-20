# LedgerBook — B2B SaaS Ledger

A multi-tenant B2B ledger app (inspired by OK Credit, built for businesses).
Track customers and suppliers, log **You Gave / You Got** entries, see running
balances, and export a PDF account statement per party.

## Stack

- **Frontend**: React 18 + TypeScript + Vite + TailwindCSS + React Router
- **Backend**: Supabase (Postgres + Auth + Row Level Security)
- **PDF**: jsPDF + jspdf-autotable

## Features (v1)

1. Email/password auth (multi-tenant — one business per owner)
2. Parties: customers & suppliers, with contact + GSTIN
3. Transactions: You Gave (debit) / You Got (credit) with date + note
4. Dashboard: receivables, payables, net position + all party balances
5. Per-party transaction history with running balance
6. PDF account statement export (business + GSTIN header)

## Setup

### 1. Create a Supabase project

1. Go to [supabase.com](https://supabase.com), create a new project.
2. Open **SQL Editor** → paste the contents of `supabase/schema.sql` → run it.
3. Open **Project Settings → API** and copy the **Project URL** and **anon public key**.

### 2. Configure env

```bash
cp .env.example .env
```

Fill in:

```
VITE_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=eyJ...
```

### 3. Install & run

```bash
npm install
npm run dev
```

Open http://localhost:5173 — sign up, create your business, add parties, log entries.

## Deploy

- **Frontend**: Vercel / Netlify / Cloudflare Pages — set the two env vars.
- **Backend**: Supabase (free tier is enough to start).

## Data model

- `businesses` — one row per tenant, owned by an `auth.users` row.
- `parties` — customers/suppliers under a business.
- `transactions` — `gave` or `got` entries belonging to a party.
- `party_balances` (view) — pre-computed running balance per party.

Row Level Security ensures users can only read/write data inside their own business.

## Roadmap ideas

- Staff roles per business (multiple users)
- GST invoices with line items
- WhatsApp share of PDF statement
- Payment reminders (email/SMS)
- Bulk import from Excel
- Mobile app (React Native)
