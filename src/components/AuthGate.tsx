import React, { useState } from 'react';
import { Lock } from 'lucide-react';
import { useErp } from '../context/ErpContext';

export const AuthGate: React.FC = () => {
  const { signInWithSupabase } = useErp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const res = await signInWithSupabase(email, password);
    setLoading(false);
    if (!res.ok) setError(res.message);
  };

  return (
    <div className="min-h-screen bg-stone-50 flex items-center justify-center p-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm rounded-2xl border border-stone-200 bg-white p-6 shadow-sm space-y-4"
      >
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-amber-700 text-white flex items-center justify-center font-bold">
            KF
          </div>
          <div>
            <h1 className="text-base font-bold text-stone-900">KishmishFlow ERP</h1>
            <p className="text-xs text-stone-500">Branch & Head Office Sign In</p>
          </div>
        </div>

        {error && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
            {error}
          </div>
        )}

        <div>
          <label className="block text-xs font-medium text-stone-600 mb-1">Branch Email</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="gkp@kishmishflow.in"
            className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-stone-600 mb-1">Password</label>
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-amber-700 py-2.5 text-sm font-medium text-white hover:bg-amber-800 disabled:opacity-50"
        >
          <Lock className="w-4 h-4" />
          {loading ? 'Signing in...' : 'Sign In to Branch'}
        </button>
      </form>
    </div>
  );
};
