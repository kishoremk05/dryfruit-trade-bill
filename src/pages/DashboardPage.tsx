import React from 'react';
import {
  ArrowRightLeft,
  Boxes,
  CheckCircle2,
  Clock,
  IndianRupee,
  ReceiptText,
  TrendingUp,
} from 'lucide-react';
import { useErp } from '../context/ErpContext';

interface DashboardPageProps {
  onNavigate: (tab: string) => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({ onNavigate }) => {
  const { branches, products, inventory, transfers, slips, bills, payments, activeBranch, activeUser } =
    useErp();

  const isHO = activeUser.role === 'ho_admin';
  const totalBoxes = inventory.reduce((sum, i) => sum + i.quantityBoxes, 0);
  const pendingSlips = slips.filter((s) => s.status === 'pending');
  const pendingSlipTotal = pendingSlips.reduce((sum, s) => sum + s.totalAmount, 0);
  const totalReceivable = bills.reduce((sum, b) => sum + (b.totalAmount - b.paidAmount), 0);
  const cashCollected = payments
    .filter((p) => p.paymentMode === 'cash')
    .reduce((sum, p) => sum + p.amount, 0);
  const bankCollected = payments
    .filter((p) => p.paymentMode !== 'cash')
    .reduce((sum, p) => sum + p.amount, 0);

  const pendingTransfers = transfers.filter((t) => t.status === 'dispatched');

  const getQty = (branchId: string, productId: string) =>
    inventory.find((i) => i.branchId === branchId && i.productId === productId)?.quantityBoxes ?? 0;

  return (
    <div className="space-y-6">
      {/* Demo Quick-Guide Banner */}
      <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-amber-950">
              Client Demo Flow — 5 Key Capabilities Ready
            </h2>
            <p className="text-xs text-amber-800 mt-0.5">
              1) Confirm 2,000-box HO → Gorakhpur transfer · 2) Watch live stock · 3) Create 10-box
              Small Slip (1,990 left) · 4) Convert to Final Bill · 5) Inspect Dual Ledger
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => onNavigate('transfers')}
              className="rounded-lg bg-amber-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-amber-800 transition"
            >
              1. Stock Transfers ({pendingTransfers.length} Pending)
            </button>
            <button
              onClick={() => onNavigate('slips')}
              className="rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-medium text-amber-900 hover:bg-amber-100 transition"
            >
              2. Small Slip
            </button>
            <button
              onClick={() => onNavigate('billing')}
              className="rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-medium text-amber-900 hover:bg-amber-100 transition"
            >
              3. Final Billing
            </button>
            <button
              onClick={() => onNavigate('ledgers')}
              className="rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-medium text-amber-900 hover:bg-amber-100 transition"
            >
              4. Dual Ledger
            </button>
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-stone-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-stone-500 text-xs font-medium">
            <span>Total Network Stock</span>
            <Boxes className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold text-stone-900 tabular-nums">
            {totalBoxes.toLocaleString('en-IN')} <span className="text-xs font-normal text-stone-500">boxes</span>
          </div>
          <p className="mt-1 text-xs text-stone-500">Across HO & 4 UP/Delhi branches</p>
        </div>

        <div className="rounded-xl border border-stone-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-stone-500 text-xs font-medium">
            <span>Pending Slip Ledger</span>
            <Clock className="w-4 h-4 text-amber-600" />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold text-stone-900 tabular-nums">
            ₹{pendingSlipTotal.toLocaleString('en-IN')}
          </div>
          <p className="mt-1 text-xs text-stone-500">{pendingSlips.length} unconverted slip(s)</p>
        </div>

        <div className="rounded-xl border border-stone-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-stone-500 text-xs font-medium">
            <span>Final Ledger Receivable</span>
            <IndianRupee className="w-4 h-4 text-rose-600" />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold text-stone-900 tabular-nums">
            ₹{totalReceivable.toLocaleString('en-IN')}
          </div>
          <p className="mt-1 text-xs text-stone-500">{bills.length} final bill(s) generated</p>
        </div>

        <div className="rounded-xl border border-stone-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between text-stone-500 text-xs font-medium">
            <span>Collections (Cash / Bank)</span>
            <TrendingUp className="w-4 h-4 text-sky-600" />
          </div>
          <div className="mt-2 font-mono text-lg font-bold text-stone-900 tabular-nums">
            ₹{cashCollected.toLocaleString('en-IN')}{' '}
            <span className="text-stone-400 font-normal">/</span> ₹{bankCollected.toLocaleString('en-IN')}
          </div>
          <p className="mt-1 text-xs text-stone-500">Cash vs Bank/UPI/Cheque</p>
        </div>
      </div>

      {/* Live Multi-Branch Inventory Matrix */}
      <div className="rounded-xl border border-stone-200 bg-white shadow-xs overflow-hidden">
        <div className="flex items-center justify-between border-b border-stone-200 px-5 py-3.5">
          <div>
            <h3 className="text-sm font-semibold text-stone-900">
              Live Branch-Wise Stock Matrix (Boxes)
            </h3>
            <p className="text-xs text-stone-500">
              Viewing as: <span className="font-medium text-stone-700">{activeBranch.name}</span>{' '}
              {isHO ? '(Consolidated HO View)' : '(Branch View)'}
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 border border-emerald-200">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
            Real-Time Sync
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-stone-50 text-xs uppercase text-stone-500 border-b border-stone-200">
              <tr>
                <th className="px-5 py-3 font-medium">Raisin / Dryfruit SKU</th>
                {branches.map((b) => (
                  <th key={b.id} className="px-4 py-3 font-medium text-right">
                    <span className={b.id === activeBranch.id ? 'text-amber-700 font-bold' : ''}>
                      {b.code} ({b.city})
                    </span>
                  </th>
                ))}
                <th className="px-5 py-3 font-medium text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {products.map((p) => {
                const rowTotal = branches.reduce((sum, b) => sum + getQty(b.id, p.id), 0);
                return (
                  <tr key={p.id} className="hover:bg-stone-50/70">
                    <td className="px-5 py-3">
                      <div className="font-medium text-stone-900">{p.name}</div>
                      <div className="text-xs text-stone-500 font-mono">
                        {p.sku} · {p.weightPerBoxKg} kg/box · ₹{p.defaultRatePerBox.toLocaleString('en-IN')}
                      </div>
                    </td>
                    {branches.map((b) => {
                      const qty = getQty(b.id, p.id);
                      return (
                        <td key={b.id} className="px-4 py-3 text-right font-mono tabular-nums">
                          <span
                            className={`inline-block rounded px-2 py-0.5 text-xs font-semibold ${
                              qty === 0
                                ? 'bg-stone-100 text-stone-400'
                                : qty < 100
                                ? 'bg-rose-50 text-rose-700'
                                : 'bg-emerald-50 text-emerald-800'
                            }`}
                          >
                            {qty.toLocaleString('en-IN')}
                          </span>
                        </td>
                      );
                    })}
                    <td className="px-5 py-3 text-right font-mono font-bold text-stone-900 tabular-nums">
                      {rowTotal.toLocaleString('en-IN')}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-xl border border-stone-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-stone-900 flex items-center gap-2">
              <ArrowRightLeft className="w-4 h-4 text-amber-600" />
              Recent Stock Transfers
            </h3>
            <button
              onClick={() => onNavigate('transfers')}
              className="text-xs font-medium text-amber-700 hover:underline"
            >
              Manage Transfers →
            </button>
          </div>
          <div className="space-y-2">
            {transfers.slice(0, 4).map((t) => {
              const from = branches.find((b) => b.id === t.fromBranchId);
              const to = branches.find((b) => b.id === t.toBranchId);
              const prod = products.find((p) => p.id === t.productId);
              return (
                <div
                  key={t.id}
                  className="flex items-center justify-between rounded-lg border border-stone-100 bg-stone-50/70 px-3 py-2 text-xs"
                >
                  <div>
                    <span className="font-mono font-semibold text-stone-800">{t.transferNo}</span>{' '}
                    <span className="text-stone-600">
                      ({from?.code} → {to?.code}) · {t.quantityBoxes.toLocaleString('en-IN')} boxes{' '}
                      {prod?.sku}
                    </span>
                  </div>
                  <span
                    className={`rounded-full px-2 py-0.5 font-medium ${
                      t.status === 'received'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {t.status === 'received' ? (
                      <span className="inline-flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" /> Received
                      </span>
                    ) : (
                      'In Transit'
                    )}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-xl border border-stone-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-stone-900 flex items-center gap-2">
              <ReceiptText className="w-4 h-4 text-sky-600" />
              Recent Small Slips
            </h3>
            <button
              onClick={() => onNavigate('slips')}
              className="text-xs font-medium text-amber-700 hover:underline"
            >
              Create Slip →
            </button>
          </div>
          <div className="space-y-2">
            {slips.slice(0, 4).map((s) => {
              const branch = branches.find((b) => b.id === s.branchId);
              return (
                <div
                  key={s.id}
                  className="flex items-center justify-between rounded-lg border border-stone-100 bg-stone-50/70 px-3 py-2 text-xs"
                >
                  <div>
                    <span className="font-mono font-semibold text-stone-800">{s.slipNo}</span>{' '}
                    <span className="text-stone-600">
                      ({branch?.code}) · {s.quantityBoxes} boxes · ₹
                      {s.totalAmount.toLocaleString('en-IN')}
                    </span>
                  </div>
                  <span
                    className={`rounded-full px-2 py-0.5 font-medium capitalize ${
                      s.status === 'converted'
                        ? 'bg-emerald-100 text-emerald-800'
                        : s.status === 'cancelled'
                        ? 'bg-rose-100 text-rose-700'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {s.status}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
