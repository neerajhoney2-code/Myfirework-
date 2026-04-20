import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase, PartyBalance } from '../lib/supabase';
import { useAuth } from '../lib/auth';
import { formatINR } from '../lib/format';

export default function Dashboard() {
  const { business } = useAuth();
  const [rows, setRows] = useState<PartyBalance[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!business) return;
    (async () => {
      const { data, error } = await supabase
        .from('party_balances')
        .select('*')
        .eq('business_id', business.id);
      if (error) console.error(error);
      setRows((data as PartyBalance[]) ?? []);
      setLoading(false);
    })();
  }, [business]);

  const receivable = rows.filter((r) => r.balance > 0).reduce((a, b) => a + Number(b.balance), 0);
  const payable = rows.filter((r) => r.balance < 0).reduce((a, b) => a + Number(b.balance), 0);
  const net = receivable + payable;

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="You'll Receive" value={formatINR(receivable)} tone="green" />
        <StatCard label="You'll Pay" value={formatINR(Math.abs(payable))} tone="red" />
        <StatCard label="Net Position" value={formatINR(net)} tone={net >= 0 ? 'green' : 'red'} />
      </div>

      <div className="card">
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
          <h2 className="text-sm font-semibold text-slate-700">Party balances</h2>
          <Link to="/parties" className="text-sm font-medium text-brand-600 hover:underline">
            View all →
          </Link>
        </div>
        {loading ? (
          <div className="p-6 text-sm text-slate-500">Loading…</div>
        ) : rows.length === 0 ? (
          <div className="p-6 text-sm text-slate-500">
            No parties yet.{' '}
            <Link to="/parties" className="text-brand-600 hover:underline">
              Add your first party
            </Link>
            .
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-2 text-left">Party</th>
                <th className="px-4 py-2 text-left">Type</th>
                <th className="px-4 py-2 text-right">Balance</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.party_id} className="border-t border-slate-100 hover:bg-slate-50">
                  <td className="px-4 py-2">
                    <Link to={`/parties/${r.party_id}`} className="font-medium text-slate-800 hover:text-brand-600">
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
                    <span className="ml-1 text-xs font-normal text-slate-400">
                      {r.balance > 0 ? 'to receive' : r.balance < 0 ? 'to pay' : 'settled'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone: 'green' | 'red';
}) {
  return (
    <div className="card p-4">
      <div className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</div>
      <div
        className={`mt-1 text-2xl font-bold ${tone === 'green' ? 'text-emerald-600' : 'text-rose-600'}`}
      >
        {value}
      </div>
    </div>
  );
}
