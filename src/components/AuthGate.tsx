import React, { useState } from 'react';
import { Eye, EyeOff, Lock, ShieldCheck } from 'lucide-react';
import { useErp } from '../context/ErpContext';
import { BrandIcon } from './BrandIcon';

export const AuthGate: React.FC = () => {
  const { signInWithSupabase } = useErp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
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
    <div className="min-h-screen bg-[#F8F7F4] flex items-center justify-center p-4">
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-[#E5E2DC] bg-white shadow-lg">
        {/* Top Brand Band */}
        <div className="bg-[#18221D] px-6 py-5 text-white">
          <div className="flex items-center gap-3">
            <BrandIcon className="w-9 h-9 shrink-0" />
            <div>
              <h1 className="text-base font-bold tracking-tight">KishmishFlow ERP</h1>
              <p className="text-xs text-stone-300">
                Cloud Dryfruit Trading & Multi-Branch Billing
              </p>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap gap-1.5 text-[10px] font-medium text-stone-300">
            {['Head Office', 'Kanpur', 'Gorakhpur', 'Delhi', 'Banaras'].map((city) => (
              <span
                key={city}
                className="rounded-md bg-white/10 px-2 py-0.5 border border-white/10"
              >
                {city}
              </span>
            ))}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1.5">
              Branch / Admin Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@kishmishflow.in"
              className="w-full rounded-xl border border-stone-300 bg-stone-50/50 px-3.5 py-2.5 text-sm text-stone-900"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1.5">
              Password
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-stone-300 bg-stone-50/50 pl-3.5 pr-10 py-2.5 text-sm text-stone-900"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute inset-y-0 right-0 flex items-center px-3 text-stone-400 hover:text-stone-700 cursor-pointer"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#C26A1B] py-2.5 text-sm font-semibold text-white hover:bg-[#A85814] active:scale-[0.99] disabled:opacity-50 transition cursor-pointer"
          >
            <Lock className="w-4 h-4" />
            {loading ? 'Signing in...' : 'Sign In to Branch'}
          </button>

          <div className="pt-2 border-t border-stone-100 flex items-center justify-center gap-1.5 text-[11px] text-stone-500">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
            Role-based branch access & encrypted ledger sync
          </div>
        </form>
      </div>
    </div>
  );
};
