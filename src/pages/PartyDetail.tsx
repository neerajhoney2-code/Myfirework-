import { FormEvent, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { supabase, Party, Transaction } from '../lib/supabase';
import { useAuth } from '../lib/auth';
import { formatINR, formatDate } from '../lib/format';
import { exportPartyStatementPdf } from '../lib/pdf';

export default function PartyDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { business } = useAuth();
  const [party, setParty] = useState<Party | null>(null);
  const [txns, setTxns] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [entryType, setEntryType] = useState<'gave' | 'got' | null>(null);

  async function load() {
    if (!id || !business) return;
    const [p, t] = await Promise.all([
      supabase.from('parties').select('*').eq('id', id).eq('business_id', business.id).maybeSingle(),
      supabase
        .from('transactions')
        .select('*')
        .eq('party_id', id)
        .order('txn_date', { ascending: false })
        .order('created_at', { ascending: false }),
    ]);
    if (p.error) console.error(p.error);
    if (t.error) console.error(t.error);
    setParty((p.data as Party) ?? null);
    setTxns((t.data as Transaction[]) ?? []);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, [id, business]);

  const balance = useMemo(
    () => txns.reduce((acc, t) => acc + (t.entry_type === 'gave' ? Number(t.amount) : -Number(t.amount)), 0),
    [txns],
  );

  async function onDeleteTxn(txnId: string) {
    if (!confirm('Delete this entry?')) return;
    const { error } = await supabase.from('transactions').delete().eq('id', txnId);
    if (error) return alert(error.message);
    await load();
  }

  async function onDeleteParty() {
    if (!party) return;
    if (!confirm(`Delete party "${party.name}" and all entries? This cannot be undone.`)) return;
    const { error } = await supabase.from('parties').delete().eq('id', party.id);
    if (error) return alert(error.message);
    navigate('/parties', { replace: true });
  }

  if (loading) return <div className="text-sm text-slate-500">Loading…</div>;
  if (!party) return <div className="text-sm text-rose-600">Party not found.</div>;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link to="/parties" className="text-xs text-slate-500 hover:text-brand-600">
            ← Back to parties
          </Link>
          <h1 className="text-xl font-bold text-slate-800">{party.name}</h1>
          <div className="text-xs text-slate-500">
            <span className="capitalize">{party.party_type}</span>
            {party.phone && <> · {party.phone}</>}
            {party.gstin && <> · GSTIN {party.gstin}</>}
          </div>
        </div>
        <div className="flex gap-2">
          <button
            className="btn-ghost"
            onClick={() => business && exportPartyStatementPdf({ business, party, txns })}
          >
            Download PDF
          </button>
          <button className="btn-danger" onClick={onDeleteParty}>
            Delete
          </button>
        </div>
      </div>

      <div className="card p-4">
        <div className="text-xs font-medium uppercase tracking-wide text-slate-500">Net balance</div>
        <div
          className={`mt-1 text-3xl font-bold ${
            balance > 0 ? 'text-emerald-600' : balance < 0 ? 'text-rose-600' : 'text-slate-700'
          }`}
        >
          {formatINR(Math.abs(balance))}
        </div>
        <div className="text-xs text-slate-500">
          {balance > 0
            ? `${party.name} owes you`
            : balance < 0
            ? `You owe ${party.name}`
            : 'Settled'}
        </div>
      </div>

      <div className="flex gap-2">
        <button className="btn-danger flex-1" onClick={() => setEntryType('gave')}>
          You Gave ₹
        </button>
        <button className="btn-success flex-1" onClick={() => setEntryType('got')}>
          You Got ₹
        </button>
      </div>

      <div className="card">
        <div className="border-b border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700">
          Transaction history
        </div>
        {txns.length === 0 ? (
          <div className="p-6 text-sm text-slate-500">No transactions yet. Add one above.</div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-2 text-left">Date</th>
                <th className="px-4 py-2 text-left">Note</th>
                <th className="px-4 py-2 text-right">You Gave</th>
                <th className="px-4 py-2 text-right">You Got</th>
                <th className="px-4 py-2"></th>
              </tr>
            </thead>
            <tbody>
              {txns.map((t) => (
                <tr key={t.id} className="border-t border-slate-100">
                  <td className="px-4 py-2 text-slate-600">{formatDate(t.txn_date)}</td>
                  <td className="px-4 py-2 text-slate-700">{t.note ?? '—'}</td>
                  <td className="px-4 py-2 text-right font-medium text-rose-600">
                    {t.entry_type === 'gave' ? formatINR(Number(t.amount)) : ''}
                  </td>
                  <td className="px-4 py-2 text-right font-medium text-emerald-600">
                    {t.entry_type === 'got' ? formatINR(Number(t.amount)) : ''}
                  </td>
                  <td className="px-4 py-2 text-right">
                    <button
                      onClick={() => onDeleteTxn(t.id)}
                      className="text-xs text-slate-400 hover:text-rose-600"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {entryType && (
        <AddTxnModal
          entryType={entryType}
          partyId={party.id}
          businessId={party.business_id}
          onClose={() => setEntryType(null)}
          onSaved={async () => {
            setEntryType(null);
            await load();
          }}
        />
      )}
    </div>
  );
}

function AddTxnModal({
  entryType,
  partyId,
  businessId,
  onClose,
  onSaved,
}: {
  entryType: 'gave' | 'got';
  partyId: string;
  businessId: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { user } = useAuth();
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [txnDate, setTxnDate] = useState(new Date().toISOString().slice(0, 10));
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!user) return;
    const n = parseFloat(amount);
    if (!n || n <= 0) {
      setErr('Amount must be greater than 0');
      return;
    }
    setErr(null);
    setBusy(true);
    const { error } = await supabase.from('transactions').insert({
      business_id: businessId,
      owner_id: user.id,
      party_id: partyId,
      entry_type: entryType,
      amount: n,
      note: note || null,
      txn_date: txnDate,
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
          <h2 className="text-lg font-semibold">
            {entryType === 'gave' ? 'You Gave' : 'You Got'}
          </h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
            ✕
          </button>
        </div>
        <form onSubmit={onSubmit} className="space-y-3">
          <div>
            <label className="label">Amount (₹) *</label>
            <input
              className="input text-lg"
              type="number"
              step="0.01"
              min="0"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              autoFocus
              required
            />
          </div>
          <div>
            <label className="label">Date</label>
            <input
              className="input"
              type="date"
              value={txnDate}
              onChange={(e) => setTxnDate(e.target.value)}
            />
          </div>
          <div>
            <label className="label">Note</label>
            <input
              className="input"
              placeholder="Invoice #, reference…"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>
          {err && <div className="text-sm text-rose-600">{err}</div>}
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="btn-ghost">
              Cancel
            </button>
            <button
              className={entryType === 'gave' ? 'btn-danger' : 'btn-success'}
              disabled={busy}
            >
              {busy ? 'Saving…' : 'Save entry'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
