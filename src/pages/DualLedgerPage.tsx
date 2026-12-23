import React, { useState } from 'react';
import { BookOpenCheck, Clock } from 'lucide-react';
import { useErp } from '../context/ErpContext';

export const DualLedgerPage: React.FC = () => {
  const { branches, customers, pendingLedger, finalLedger } = useErp();
  const [branchFilter, setBranchFilter] = useState<string>('all');
  const [customerFilter, setCustomerFilter] = useState<string>('all');

  const filterFn = (item: { branchId: string; customerId: string }) => {
    if (branchFilter !== 'all' && item.branchId !== branchFilter) return false;
    if (customerFilter !== 'all' && item.customerId !== customerFilter) return false;
    return true;
  };

  const filteredPending = pendingLedger.filter(filterFn);
  const filteredFinal = finalLedger.filter(filterFn);

  const pendingNet = filteredPending.reduce(
    (sum, e) => sum + (e.entryType === 'debit' ? e.amount : -e.amount),
    0
  );
  const finalDebit = filteredFinal
    .filter((e) => e.entryType !== 'credit')
    .reduce((sum, e) => sum + e.amount, 0);
  const finalCredit = filteredFinal
    .filter((e) => e.entryType === 'credit')
    .reduce((sum, e) => sum + e.amount, 0);
  const finalNet = finalDebit - finalCredit;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-stone-900">Dual Ledger System</h2>
          <p className="text-xs text-stone-500">
            <strong>Pending Slip Ledger</strong> tracks unbilled delivery slips immediately;{' '}
            <strong>Final Ledger</strong> tracks converted bills & payment settlements.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <select
            value={branchFilter}
            onChange={(e) => setBranchFilter(e.target.value)}
            className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs"
          >
            <option value="all">All Branches</option>
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.code} — {b.city}
              </option>
            ))}
          </select>

          <select
            value={customerFilter}
            onChange={(e) => setCustomerFilter(e.target.value)}
            className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs"
          >
            <option value="all">All Customers</option>
            {customers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Pending Slip Ledger */}
        <div className="rounded-2xl border border-amber-200 bg-white shadow-[0_1px_2px_rgba(24,34,29,0.04)] overflow-hidden">
          <div className="bg-amber-50 border-b border-amber-200 px-5 py-3.5 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-amber-700" />
              <h3 className="text-sm font-semibold text-amber-950">Pending Slip Ledger</h3>
            </div>
            <div className="text-right">
              <div className="text-[11px] text-amber-800">Net Unbilled</div>
              <div className="font-mono text-sm font-bold text-amber-950">
                ₹{pendingNet.toLocaleString('en-IN')}
              </div>
            </div>
          </div>

          <div className="divide-y divide-stone-100 max-h-[460px] overflow-y-auto">
            {filteredPending.map((e) => {
              const br = branches.find((b) => b.id === e.branchId);
              return (
                <div key={e.id} className="px-4 py-3 flex items-center justify-between text-xs">
                  <div>
                    <div className="font-medium text-stone-900">{e.description}</div>
                    <div className="text-stone-500 mt-0.5">
                      {br?.code} · {new Date(e.createdAt).toLocaleString('en-IN')}
                    </div>
                  </div>
                  <div
                    className={`font-mono font-bold tabular-nums ${
                      e.entryType === 'debit' ? 'text-amber-700' : 'text-emerald-700'
                    }`}
                  >
                    {e.entryType === 'debit' ? '+' : '-'}₹{e.amount.toLocaleString('en-IN')}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Final Ledger */}
        <div className="rounded-2xl border border-emerald-200 bg-white shadow-[0_1px_2px_rgba(24,34,29,0.04)] overflow-hidden">
          <div className="bg-emerald-50 border-b border-emerald-200 px-5 py-3.5 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BookOpenCheck className="w-4 h-4 text-emerald-700" />
              <h3 className="text-sm font-semibold text-emerald-950">Final Main Ledger</h3>
            </div>
            <div className="text-right">
              <div className="text-[11px] text-emerald-800">Net Receivable</div>
              <div className="font-mono text-sm font-bold text-emerald-950">
                ₹{finalNet.toLocaleString('en-IN')}
              </div>
            </div>
          </div>

          <div className="divide-y divide-stone-100 max-h-[460px] overflow-y-auto">
            {filteredFinal.map((e) => {
              const br = branches.find((b) => b.id === e.branchId);
              return (
                <div key={e.id} className="px-4 py-3 flex items-center justify-between text-xs">
                  <div>
                    <div className="font-medium text-stone-900">{e.description}</div>
                    <div className="text-stone-500 mt-0.5">
                      {br?.code} · {new Date(e.createdAt).toLocaleString('en-IN')}
                    </div>
                  </div>
                  <div
                    className={`font-mono font-bold tabular-nums ${
                      e.entryType === 'credit' ? 'text-emerald-700' : 'text-rose-700'
                    }`}
                  >
                    {e.entryType === 'credit' ? 'CR ' : 'DR '}₹{e.amount.toLocaleString('en-IN')}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
