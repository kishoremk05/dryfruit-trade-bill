import React from 'react';
import {
  Activity,
  ArrowRight,
  ArrowRightLeft,
  Boxes,
  CheckCircle2,
  Clock,
  IndianRupee,
  MapPin,
  ReceiptText,
  TrendingUp,
} from 'lucide-react';
import { useErp } from '../context/ErpContext';

interface DashboardPageProps {
  onNavigate: (tab: string) => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({ onNavigate }) => {
  const { branches, products, inventory, transfers, slips, bills, payments, auditLogs, activeBranch, activeUser } =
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

  const getBranchTotal = (branchId: string) =>
    inventory
      .filter((i) => i.branchId === branchId)
      .reduce((sum, i) => sum + i.quantityBoxes, 0);

  const ledgerExposureTotal = Math.max(pendingSlipTotal + totalReceivable, 1);
  const pendingPct = Math.round((pendingSlipTotal / ledgerExposureTotal) * 100);

  return (
    <div className="space-y-6">
      {/* Action Strip for Pending Transfers / Quick Workflows */}
      <div className="rounded-2xl border border-amber-200/80 bg-gradient-to-r from-amber-50 via-[#FFFBF4] to-white p-4 sm:p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-900">
              <span className="h-1.5 w-1.5 rounded-full bg-[#C26A1B]" />
              Live Operations Desk
            </div>
            <h2 className="mt-1.5 text-base font-bold text-stone-900 tracking-tight">
              {isHO
                ? 'Multi-Branch Raisin Inventory & Billing'
                : `${activeBranch.name} — Live Inventory & Billing`}
            </h2>
            <p className="text-xs text-stone-600 mt-0.5">
              {pendingTransfers.length > 0
                ? `${pendingTransfers.length} stock dispatch(es) awaiting branch receipt confirmation.`
                : 'All dispatched stock transfers have been received.'}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {activeUser.permissions.stock_transfer && (
              <button
                onClick={() => onNavigate('transfers')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#C26A1B] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#A85814] transition cursor-pointer shadow-xs"
              >
                {isHO ? `Stock Transfers (${pendingTransfers.length})` : `Incoming Stock (${pendingTransfers.length})`}
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
            {activeUser.permissions.small_slip && (
              <button
                onClick={() => onNavigate('slips')}
                className="rounded-xl border border-[#E5E2DC] bg-white px-3.5 py-2 text-xs font-semibold text-stone-800 hover:bg-stone-50 transition cursor-pointer"
              >
                New Small Slip
              </button>
            )}
            <button
              onClick={() => onNavigate('billing')}
              className="rounded-xl border border-[#E5E2DC] bg-white px-3.5 py-2 text-xs font-semibold text-stone-800 hover:bg-stone-50 transition cursor-pointer"
            >
              Convert to Bill
            </button>
            <button
              onClick={() => onNavigate('ledgers')}
              className="rounded-xl border border-[#E5E2DC] bg-white px-3.5 py-2 text-xs font-semibold text-stone-800 hover:bg-stone-50 transition cursor-pointer"
            >
              Dual Ledger
            </button>
          </div>
        </div>
      </div>

      {/* Branch Pulse Strip (HO Admin only) */}
      {isHO && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {branches.map((b) => {
            const brBoxes = getBranchTotal(b.id);
            const pct = totalBoxes > 0 ? Math.round((brBoxes / totalBoxes) * 100) : 0;
            const isCurrent = b.id === activeBranch.id;
            return (
              <div
                key={b.id}
                className={`rounded-2xl border p-3.5 transition ${
                  isCurrent
                    ? 'border-[#C26A1B] bg-white shadow-sm ring-1 ring-[#C26A1B]/20'
                    : 'border-[#E5E2DC] bg-white'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-stone-900">
                    <MapPin className={`w-3 h-3 ${isCurrent ? 'text-[#C26A1B]' : 'text-stone-400'}`} />
                    {b.code}
                  </span>
                  <span className="text-[10px] font-mono text-stone-500">{pct}%</span>
                </div>
                <div className="text-[11px] text-stone-500 truncate mt-0.5">{b.city}</div>
                <div className="mt-2 font-mono text-lg font-bold text-stone-900 tabular-nums">
                  {brBoxes.toLocaleString('en-IN')}
                  <span className="text-[10px] font-sans font-normal text-stone-400 ml-1">boxes</span>
                </div>
                <div className="mt-2 h-1.5 w-full rounded-full bg-stone-100 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${isCurrent ? 'bg-[#C26A1B]' : 'bg-[#18221D]/70'}`}
                    style={{ width: `${Math.max(pct, brBoxes > 0 ? 6 : 0)}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-[#E5E2DC] bg-white p-4 shadow-[0_1px_2px_rgba(24,34,29,0.04)]">
          <div className="flex items-center justify-between text-stone-500 text-xs font-medium">
            <span>{isHO ? 'Total Network Stock' : `${activeBranch.code} Live Stock`}</span>
            <span className="rounded-lg bg-emerald-50 p-1.5 text-emerald-700">
              <Boxes className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2 font-mono text-2xl font-bold text-stone-900 tabular-nums">
            {(isHO ? totalBoxes : getBranchTotal(activeBranch.id)).toLocaleString('en-IN')}
            <span className="text-xs font-sans font-normal text-stone-500 ml-1">boxes</span>
          </div>
          <p className="mt-1 text-xs text-stone-500">
            {isHO ? `Across ${branches.length} active location(s)` : `At ${activeBranch.name}`}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E5E2DC] bg-white p-4 shadow-[0_1px_2px_rgba(24,34,29,0.04)]">
          <div className="flex items-center justify-between text-stone-500 text-xs font-medium">
            <span>Pending Slip Ledger</span>
            <span className="rounded-lg bg-amber-50 p-1.5 text-amber-700">
              <Clock className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2 font-mono text-2xl font-bold text-stone-900 tabular-nums">
            ₹{pendingSlipTotal.toLocaleString('en-IN')}
          </div>
          <p className="mt-1 text-xs text-stone-500">{pendingSlips.length} unconverted slip(s)</p>
        </div>

        <div className="rounded-2xl border border-[#E5E2DC] bg-white p-4 shadow-[0_1px_2px_rgba(24,34,29,0.04)]">
          <div className="flex items-center justify-between text-stone-500 text-xs font-medium">
            <span>Final Ledger Receivable</span>
            <span className="rounded-lg bg-rose-50 p-1.5 text-rose-700">
              <IndianRupee className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2 font-mono text-2xl font-bold text-stone-900 tabular-nums">
            ₹{totalReceivable.toLocaleString('en-IN')}
          </div>
          <p className="mt-1 text-xs text-stone-500">{bills.length} final bill(s) generated</p>
        </div>

        <div className="rounded-2xl border border-[#E5E2DC] bg-white p-4 shadow-[0_1px_2px_rgba(24,34,29,0.04)]">
          <div className="flex items-center justify-between text-stone-500 text-xs font-medium">
            <span>Collections (Cash / Bank)</span>
            <span className="rounded-lg bg-sky-50 p-1.5 text-sky-700">
              <TrendingUp className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2 font-mono text-lg font-bold text-stone-900 tabular-nums">
            ₹{cashCollected.toLocaleString('en-IN')}{' '}
            <span className="text-stone-300 font-normal">/</span> ₹{bankCollected.toLocaleString('en-IN')}
          </div>
          <div className="mt-2 h-1.5 w-full rounded-full bg-stone-100 overflow-hidden flex">
            <div
              className="bg-amber-600 h-full"
              style={{ width: `${pendingPct}%` }}
              title="Pending Slip Exposure"
            />
            <div
              className="bg-emerald-600 h-full"
              style={{ width: `${100 - pendingPct}%` }}
              title="Final Ledger Exposure"
            />
          </div>
          <p className="mt-1 text-[11px] text-stone-500">
            Exposure split: {pendingPct}% Pending · {100 - pendingPct}% Final
          </p>
        </div>
      </div>

      {/* Live Multi-Branch Inventory Matrix */}
      <div className="rounded-2xl border border-[#E5E2DC] bg-white shadow-[0_1px_2px_rgba(24,34,29,0.04)] overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E2DC] px-5 py-4">
          <div>
            <h3 className="text-sm font-bold text-stone-900">
              Live Branch-Wise Stock Matrix (Boxes)
            </h3>
            <p className="text-xs text-stone-500 mt-0.5">
              Viewing as: <span className="font-semibold text-stone-800">{activeBranch.name}</span>{' '}
              {isHO ? '(Consolidated HO View)' : '(Branch View)'}
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 border border-emerald-200">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
            Live Sync
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F8F7F4] text-[11px] uppercase tracking-wider text-stone-500 border-b border-[#E5E2DC]">
              <tr>
                <th className="px-5 py-3 font-semibold">Raisin / Dryfruit SKU</th>
                {(isHO ? branches : [activeBranch]).map((b) => (
                  <th key={b.id} className="px-4 py-3 font-semibold text-right">
                    <span className={b.id === activeBranch.id ? 'text-[#C26A1B] font-bold' : ''}>
                      {b.code} ({b.city})
                    </span>
                  </th>
                ))}
                {isHO && <th className="px-5 py-3 font-semibold text-right">Total</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {products.map((p) => {
                const visibleCols = isHO ? branches : [activeBranch];
                const rowTotal = visibleCols.reduce((sum, b) => sum + getQty(b.id, p.id), 0);
                return (
                  <tr key={p.id} className="hover:bg-[#F8F7F4]/60 transition-colors">
                    <td className="px-5 py-3.5">
                      <div className="font-semibold text-stone-900">{p.name}</div>
                      <div className="text-xs text-stone-500 font-mono mt-0.5">
                        {p.sku} · {p.weightPerBoxKg} kg/box · ₹{p.defaultRatePerBox.toLocaleString('en-IN')}
                      </div>
                    </td>
                    {visibleCols.map((b) => {
                      const qty = getQty(b.id, p.id);
                      return (
                        <td key={b.id} className="px-4 py-3.5 text-right font-mono tabular-nums">
                          <span
                            className={`inline-block rounded-lg px-2.5 py-1 text-xs font-semibold ${
                              qty === 0
                                ? 'bg-stone-100 text-stone-400'
                                : qty < 100
                                ? 'bg-rose-50 text-rose-700 border border-rose-200/70'
                                : 'bg-emerald-50 text-emerald-800 border border-emerald-200/70'
                            }`}
                          >
                            {qty.toLocaleString('en-IN')}
                          </span>
                        </td>
                      );
                    })}
                    {isHO && (
                      <td className="px-5 py-3.5 text-right font-mono font-bold text-stone-900 tabular-nums">
                        {rowTotal.toLocaleString('en-IN')}
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-[#E5E2DC] bg-white p-5 shadow-[0_1px_2px_rgba(24,34,29,0.04)]">
          <div className="flex items-center justify-between mb-3.5">
            <h3 className="text-sm font-bold text-stone-900 flex items-center gap-2">
              <ArrowRightLeft className="w-4 h-4 text-[#C26A1B]" />
              Recent Stock Transfers
            </h3>
            <button
              onClick={() => onNavigate('transfers')}
              className="text-xs font-semibold text-[#C26A1B] hover:underline cursor-pointer"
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
                  className="flex items-center justify-between rounded-xl border border-stone-100 bg-[#F8F7F4]/70 px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <span className="font-mono font-semibold text-stone-900">{t.transferNo}</span>{' '}
                    <span className="text-stone-600">
                      ({from?.code} → {to?.code}) · {t.quantityBoxes.toLocaleString('en-IN')} boxes{' '}
                      {prod?.sku}
                    </span>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 font-semibold ${
                      t.status === 'received'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-amber-100 text-amber-900'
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

        <div className="rounded-2xl border border-[#E5E2DC] bg-white p-5 shadow-[0_1px_2px_rgba(24,34,29,0.04)]">
          <div className="flex items-center justify-between mb-3.5">
            <h3 className="text-sm font-bold text-stone-900 flex items-center gap-2">
              <ReceiptText className="w-4 h-4 text-sky-700" />
              Recent Small Slips
            </h3>
            <button
              onClick={() => onNavigate('slips')}
              className="text-xs font-semibold text-[#C26A1B] hover:underline cursor-pointer"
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
                  className="flex items-center justify-between rounded-xl border border-stone-100 bg-[#F8F7F4]/70 px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <span className="font-mono font-semibold text-stone-900">{s.slipNo}</span>{' '}
                    <span className="text-stone-600">
                      ({branch?.code}) · {s.quantityBoxes} boxes · ₹
                      {s.totalAmount.toLocaleString('en-IN')}
                    </span>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 font-semibold capitalize ${
                      s.status === 'converted'
                        ? 'bg-emerald-100 text-emerald-800'
                        : s.status === 'cancelled'
                        ? 'bg-rose-100 text-rose-700'
                        : 'bg-amber-100 text-amber-900'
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

      {/* Live Branch Activity Feed (HO Admin) */}
      {isHO && (
        <div className="rounded-2xl border border-[#E5E2DC] bg-white shadow-[0_1px_2px_rgba(24,34,29,0.04)] overflow-hidden">
          <div className="border-b border-[#E5E2DC] px-5 py-3.5 flex items-center justify-between">
            <h3 className="text-sm font-bold text-stone-900 flex items-center gap-2">
              <Activity className="w-4 h-4 text-[#C26A1B]" />
              Live Branch Activity Feed ({auditLogs.length} events)
            </h3>
          </div>
          <div className="divide-y divide-stone-100 max-h-60 overflow-y-auto">
            {auditLogs.slice(0, 12).map((log) => (
              <div key={log.id} className="px-5 py-2.5 flex items-center justify-between text-xs">
                <div>
                  <span className="inline-block rounded bg-stone-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-stone-700 mr-2">
                    {log.branchCode}
                  </span>
                  <span className="font-mono font-semibold text-[#C26A1B] mr-2">[{log.action}]</span>
                  <span className="text-stone-800">{log.details}</span>
                </div>
                <div className="text-right text-stone-500 shrink-0 ml-4 font-mono text-[11px]">
                  {new Date(log.createdAt).toLocaleTimeString('en-IN')}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
