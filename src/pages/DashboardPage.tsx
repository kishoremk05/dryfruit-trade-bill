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
    <div className="space-y-4">
      {/* Compact Operations Action Strip */}
      <div className="rounded-xl border border-amber-200/80 bg-gradient-to-r from-amber-50/90 via-[#FFFBF4] to-white px-3.5 py-2.5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="inline-flex h-2 w-2 shrink-0 rounded-full bg-[#C26A1B]" />
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
              <span className="text-xs font-bold text-stone-900">
                {isHO ? 'Operations Desk' : `${activeBranch.name}`}
              </span>
              <span className="text-[11px] text-stone-600">
                {pendingTransfers.length > 0
                  ? `${pendingTransfers.length} dispatch(es) awaiting receipt`
                  : 'All dispatches received'}
              </span>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {activeUser.permissions.stock_transfer && (
              <button
                onClick={() => onNavigate('transfers')}
                className="inline-flex items-center gap-1 rounded-lg bg-[#C26A1B] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#A85814] transition cursor-pointer"
              >
                {isHO ? `Transfers (${pendingTransfers.length})` : `Incoming (${pendingTransfers.length})`}
                <ArrowRight className="w-3 h-3" />
              </button>
            )}
            {activeUser.permissions.small_slip && (
              <button
                onClick={() => onNavigate('slips')}
                className="rounded-lg border border-[#E5E2DC] bg-white px-2.5 py-1 text-[11px] font-semibold text-stone-800 hover:bg-stone-50 transition cursor-pointer"
              >
                + Small Slip
              </button>
            )}
            <button
              onClick={() => onNavigate('billing')}
              className="rounded-lg border border-[#E5E2DC] bg-white px-2.5 py-1 text-[11px] font-semibold text-stone-800 hover:bg-stone-50 transition cursor-pointer"
            >
              Final Bill
            </button>
            <button
              onClick={() => onNavigate('ledgers')}
              className="rounded-lg border border-[#E5E2DC] bg-white px-2.5 py-1 text-[11px] font-semibold text-stone-800 hover:bg-stone-50 transition cursor-pointer"
            >
              Ledgers
            </button>
          </div>
        </div>
      </div>

      {/* Branch Pulse Strip (HO Admin only) */}
      {isHO && branches.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-[repeat(auto-fit,minmax(140px,1fr))] gap-2.5">
          {branches.map((b) => {
            const brBoxes = getBranchTotal(b.id);
            const pct = totalBoxes > 0 ? Math.round((brBoxes / totalBoxes) * 100) : 0;
            const isCurrent = b.id === activeBranch.id;
            return (
              <div
                key={b.id}
                className={`rounded-xl border px-3 py-2.5 transition ${
                  isCurrent
                    ? 'border-[#C26A1B] bg-gradient-to-b from-amber-50/40 to-white shadow-xs ring-1 ring-[#C26A1B]/15'
                    : 'border-[#E5E2DC] bg-white hover:border-stone-300'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-stone-900">
                    <MapPin className={`w-3 h-3 shrink-0 ${isCurrent ? 'text-[#C26A1B]' : 'text-stone-400'}`} />
                    {b.code}
                  </span>
                  <span className="rounded bg-stone-100 px-1.5 py-0.5 text-[10px] font-mono font-semibold text-stone-600">
                    {pct}%
                  </span>
                </div>
                <div className="text-[11px] text-stone-500 truncate mt-0.5">{b.city}</div>
                <div className="mt-1.5 flex items-baseline justify-between">
                  <span className="font-mono text-base font-bold text-stone-900 tabular-nums">
                    {brBoxes.toLocaleString('en-IN')}
                  </span>
                  <span className="text-[10px] text-stone-400">boxes</span>
                </div>
                <div className="mt-1.5 h-1 w-full rounded-full bg-stone-100 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      isCurrent ? 'bg-[#C26A1B]' : brBoxes > 0 ? 'bg-[#18221D]/75' : 'bg-transparent'
                    }`}
                    style={{ width: `${brBoxes > 0 ? Math.max(pct, 8) : 0}%` }}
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
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E2DC] bg-[#FAF9F6] px-5 py-3.5">
          <div className="flex items-center gap-3">
            <span className="rounded-lg bg-amber-100/80 p-1.5 text-[#C26A1B]">
              <Boxes className="w-4 h-4" />
            </span>
            <div>
              <h3 className="text-sm font-bold text-stone-900">
                Live Branch-Wise Stock Matrix (Boxes)
              </h3>
              <p className="text-[11px] text-stone-500">
                {products.length} SKU(s) · {isHO ? `Consolidated across ${branches.length} locations` : activeBranch.name}
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 border border-emerald-200">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
            Live Sync
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F8F7F4] text-[11px] uppercase tracking-wider text-stone-500 border-b border-[#E5E2DC]">
              <tr>
                <th className="px-5 py-2.5 font-semibold min-w-[230px]">Raisin / Dryfruit SKU</th>
                {(isHO ? branches : [activeBranch]).map((b) => (
                  <th
                    key={b.id}
                    className={`px-3.5 py-2.5 font-semibold text-right whitespace-nowrap ${
                      b.id === activeBranch.id ? 'bg-amber-50/50 text-[#C26A1B]' : ''
                    }`}
                  >
                    <div>{b.code}</div>
                    <div className="text-[10px] font-normal normal-case text-stone-400">{b.city}</div>
                  </th>
                ))}
                {isHO && (
                  <th className="px-5 py-2.5 font-semibold text-right bg-stone-100/60 text-stone-800">
                    Total
                  </th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {products.length === 0 ? (
                <tr>
                  <td
                    colSpan={(isHO ? branches.length + 2 : 2)}
                    className="px-5 py-8 text-center text-xs text-stone-500"
                  >
                    No products found. Add SKUs in Master Data to track stock.
                  </td>
                </tr>
              ) : (
                products.map((p) => {
                  const visibleCols = isHO ? branches : [activeBranch];
                  const rowTotal = visibleCols.reduce((sum, b) => sum + getQty(b.id, p.id), 0);
                  return (
                    <tr key={p.id} className="hover:bg-[#F8F7F4]/70 transition-colors">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-2">
                          <span className="rounded bg-stone-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-stone-700">
                            {p.sku}
                          </span>
                          <span className="font-semibold text-stone-900">{p.name}</span>
                        </div>
                        <div className="text-[11px] text-stone-500 mt-0.5">
                          {p.weightPerBoxKg} kg/box · ₹{p.defaultRatePerBox.toLocaleString('en-IN')}/box
                        </div>
                      </td>
                      {visibleCols.map((b) => {
                        const qty = getQty(b.id, p.id);
                        return (
                          <td
                            key={b.id}
                            className={`px-3.5 py-3 text-right font-mono tabular-nums ${
                              b.id === activeBranch.id ? 'bg-amber-50/30' : ''
                            }`}
                          >
                            {qty === 0 ? (
                              <span className="text-stone-300">—</span>
                            ) : (
                              <span
                                className={`inline-block rounded-md px-2 py-0.5 text-xs font-semibold ${
                                  qty < 100
                                    ? 'bg-rose-50 text-rose-700 border border-rose-200/70'
                                    : 'bg-emerald-50 text-emerald-800 border border-emerald-200/70'
                                }`}
                              >
                                {qty.toLocaleString('en-IN')}
                              </span>
                            )}
                          </td>
                        );
                      })}
                      {isHO && (
                        <td className="px-5 py-3 text-right font-mono font-bold text-stone-900 tabular-nums bg-stone-50/70">
                          {rowTotal.toLocaleString('en-IN')}
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
            {products.length > 0 && (
              <tfoot className="border-t border-[#E5E2DC] bg-[#F8F7F4] font-mono text-xs font-bold text-stone-900">
                <tr>
                  <td className="px-5 py-2.5 font-sans text-[11px] uppercase tracking-wider text-stone-600">
                    Branch Total (Boxes)
                  </td>
                  {(isHO ? branches : [activeBranch]).map((b) => (
                    <td
                      key={b.id}
                      className={`px-3.5 py-2.5 text-right tabular-nums ${
                        b.id === activeBranch.id ? 'bg-amber-50/50 text-[#C26A1B]' : ''
                      }`}
                    >
                      {getBranchTotal(b.id).toLocaleString('en-IN')}
                    </td>
                  ))}
                  {isHO && (
                    <td className="px-5 py-2.5 text-right tabular-nums bg-stone-200/50">
                      {totalBoxes.toLocaleString('en-IN')}
                    </td>
                  )}
                </tr>
              </tfoot>
            )}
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
