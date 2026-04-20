import { FormEvent, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase, PartyBalance } from '../lib/supabase';
import { useAuth } from '../lib/auth';
import { formatINR } from '../lib/format';

type Filter = 'all' | 'customer' | 'supplier';

export default function Parties() {
  const { business } = useAuth();
  const [rows, setRows] = useState<PartyBalance[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');
  const [showAdd, setShowAdd] = useState(false);

  async function load() {
    if (!business) return;
    setLoading(true);
    const { data, error } = await supabase
      .from('party_balances')
      .select('*')
      .eq('business_id', business.id)
      .order('name', { ascending: true });
    if (error) console.error(error);
    setRows((data as PartyBalance[]) ?? []);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, [business]);

  const filtered = rows.filter((r) => {
    if (filter !== 'all' && r.party_type !== filter) return false;
    if (query && !r.name.toLowerCase().includes(query.toLowerCase())) return false;
    return true;
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-800">Parties</h1>
          <p className="text-sm text-slate-500">Customers & suppliers in your ledger</p>
        </div>
        <button className="btn-primary" onClick={() => setShowAdd(true)}>
          + Add party
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <input
          className="input max-w-xs"
          placeholder="Search by name…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <div className="flex gap-1 rounded-lg bg-slate-100 p-1 text-sm">
          {(['all', 'customer', 'supplier'] as Filter[]).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`rounded-md px-3 py-1 capitalize ${
                filter === f ? 'bg-white font-medium text-slate-800 shadow-sm' : 'text-slate-600'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      <div className="card">
        {loading ? (
          <div className="p-6 text-sm text-slate-500">Loading…</div>
        ) : filtered.length === 0 ? (
          <div className="p-6 text-sm text-slate-500">No parties match your filter.</div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-2 text-left">Name</th>
                <th className="px-4 py-2 text-left">Type</th>
                <th className="px-4 py-2 text-right">Balance</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((r) => (
                <tr key={r.party_id} className="border-t border-slate-100 hover:bg-slate-50">
                  <td className="px-4 py-2">
                    <Link
                      to={`/parties/${r.party_id}`}
                      className="font-medium text-slate-800 hover:text-brand-600"
                    >
                      {r.name}
                    </Link>
                  </td>
                  <td className="px-4 py-2 capitalize text-slate-500">{r.party_type}</td>
                  <td
                    className={`px-4 py-2 text-right font-semibold ${
                      r.balance > 0 ? 'text-emerald-600' : r.balance < 0 ? 'text-rose-600' : 'text-slate-500'
                    }`}
                  >
                    {formatINR(Math.abs(Number(r.balance)))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {showAdd && (
        <AddPartyModal
          onClose={() => setShowAdd(false)}
          onSaved={async () => {
            setShowAdd(false);
            await load();
          }}
        />
      )}
    </div>
  );
}

function AddPartyModal({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const { business, user } = useAuth();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [gstin, setGstin] = useState('');
  const [partyType, setPartyType] = useState<'customer' | 'supplier'>('customer');
  const [notes, setNotes] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!business || !user) return;
    setErr(null);
    setBusy(true);
    const { error } = await supabase.from('parties').insert({
      business_id: business.id,
      owner_id: user.id,
      name,
      phone: phone || null,
      email: email || null,
      gstin: gstin || null,
      party_type: partyType,
      notes: notes || null,
    });
    setBusy(false);
    if (error) {
      setErr(error.message);
      return;
    }
    onSaved();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="card w-full max-w-md p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Add party</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
            ✕
          </button>
        </div>
        <form onSubmit={onSubmit} className="space-y-3">
          <div>
            <label className="label">Name *</label>
            <input className="input" value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Phone</label>
              <input className="input" value={phone} onChange={(e) => setPhone(e.target.value)} />
            </div>
            <div>
              <label className="label">Email</label>
              <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">GSTIN</label>
              <input className="input" value={gstin} onChange={(e) => setGstin(e.target.value)} />
            </div>
            <div>
              <label className="label">Type</label>
              <select
                className="input"
                value={partyType}
                onChange={(e) => setPartyType(e.target.value as 'customer' | 'supplier')}
              >
                <option value="customer">Customer</option>
                <option value="supplier">Supplier</option>
              </select>
            </div>
          </div>
          <div>
            <label className="label">Notes</label>
            <textarea className="input" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
          {err && <div className="text-sm text-rose-600">{err}</div>}
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="btn-ghost">
              Cancel
            </button>
            <button className="btn-primary" disabled={busy}>
              {busy ? 'Saving…' : 'Save party'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
