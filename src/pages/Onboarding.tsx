import { FormEvent, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/auth';

export default function Onboarding() {
  const { user, refreshBusiness } = useAuth();
  const [name, setName] = useState('');
  const [gstin, setGstin] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!user) return;
    setErr(null);
    setBusy(true);
    const { error } = await supabase.from('businesses').insert({
      owner_id: user.id,
      name,
      gstin: gstin || null,
      phone: phone || null,
      address: address || null,
    });
    setBusy(false);
    if (error) {
      setErr(error.message);
      return;
    }
    await refreshBusiness();
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
      <div className="card w-full max-w-lg p-6">
        <div className="mb-6">
          <div className="text-2xl font-bold text-brand-600">Set up your business</div>
          <div className="text-sm text-slate-500">
            This is your tenant account. Parties and transactions live inside it.
          </div>
        </div>
        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label className="label">Business name *</label>
            <input className="input" value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">GSTIN</label>
              <input className="input" value={gstin} onChange={(e) => setGstin(e.target.value)} />
            </div>
            <div>
              <label className="label">Phone</label>
              <input className="input" value={phone} onChange={(e) => setPhone(e.target.value)} />
            </div>
          </div>
          <div>
            <label className="label">Address</label>
            <textarea
              className="input"
              rows={2}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
            />
          </div>
          {err && <div className="text-sm text-rose-600">{err}</div>}
          <button className="btn-primary w-full" disabled={busy}>
            {busy ? 'Creating…' : 'Create business'}
          </button>
        </form>
      </div>
    </div>
  );
}
