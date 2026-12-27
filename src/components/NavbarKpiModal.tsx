import React from 'react';
import { ArrowRight, TrendingUp, Wallet, X } from 'lucide-react';
import { useErp } from '../context/ErpContext';

interface NavbarKpiModalProps {
  mode: 'sales' | 'due' | null;
  onClose: () => void;
  onNavigate: (tab: string) => void;
}

export const NavbarKpiModal: React.FC<NavbarKpiModalProps> = ({ mode, onClose, onNavigate }) => {
  const { branches, slips, bills, customers } = useErp();

  if (!mode) return null;

  const todayStr = new Date().toDateString();

  // Today's sales breakdown
  const todayBills = bills.filter((b) => new Date(b.createdAt).toDateString() === todayStr);
  const todayPendingSlips = slips.filter(
    (s) => s.status === 'pending' && new Date(s.createdAt).toDateString() === todayStr
  );
  const totalTodayBills = todayBills.reduce((sum, b) => sum + b.totalAmount, 0);
  const totalTodaySlips = todayPendingSlips.reduce((sum, s) => sum + s.totalAmount, 0);
  const totalTodaySales = totalTodayBills + totalTodaySlips;

  // Customer due breakdown
  const pendingSlips = slips.filter((s) => s.status === 'pending');
  const unpaidBills = bills.filter((b) => b.totalAmount - b.paidAmount > 0);
  const totalPendingDue = pendingSlips.reduce((sum, s) => sum + s.totalAmount, 0);
  const totalFinalDue = unpaidBills.reduce((sum, b) => sum + Math.max(0, b.totalAmount - b.paidAmount), 0);
  const totalCustomerDue = totalPendingDue + totalFinalDue;

  const go = (tab: string) => {
    onClose();
    onNavigate(tab);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[85vh] flex flex-col rounded-2xl border border-[#E5E2DC] bg-white shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E5E2DC] bg-[#FAF9F6] px-5 py-4">
          <div className="flex items-center gap-3">
            <span
              className={`rounded-xl p-2 ${
                mode === 'sales'
                  ? 'bg-emerald-100 text-emerald-700'
                  : 'bg-amber-100 text-[#C26A1B]'
              }`}
            >
              {mode === 'sales' ? <TrendingUp className="w-4 h-4" /> : <Wallet className="w-4 h-4" />}
            </span>
            <div>
              <h3 className="text-sm font-bold text-stone-900">
                {mode === 'sales'
                  ? "Today's Sales Breakdown (All Branches)"
                  : 'Customer Due Breakdown (All Branches)'}
              </h3>
              <p className="text-xs text-stone-500">
                {mode === 'sales'
                  ? `Pending Slips (₹${totalTodaySlips.toLocaleString('en-IN')}) + Final Bills (₹${totalTodayBills.toLocaleString('en-IN')})`
                  : `Pending Slips (₹${totalPendingDue.toLocaleString('en-IN')}) + Unpaid Final Bills (₹${totalFinalDue.toLocaleString('en-IN')})`}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span
              className={`rounded-xl px-3 py-1 font-mono text-sm font-bold ${
                mode === 'sales'
                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                  : 'bg-amber-50 text-amber-950 border border-amber-200'
              }`}
            >
              ₹{(mode === 'sales' ? totalTodaySales : totalCustomerDue).toLocaleString('en-IN')}
            </span>
            <button
              onClick={onClose}
              className="rounded-lg p-1 text-stone-400 hover:bg-stone-200/60 hover:text-stone-700 cursor-pointer"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {mode === 'sales' ? (
            <>
              {/* Branch-Wise Today's Sales */}
              <div className="rounded-xl border border-[#E5E2DC] overflow-hidden">
                <div className="bg-[#FAF9F6] border-b border-[#E5E2DC] px-4 py-2.5 text-xs font-bold text-stone-800">
                  Branch-Wise Today&apos;s Sales
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="bg-[#F8F7F4] text-[11px] uppercase tracking-wider text-stone-500 border-b border-[#E5E2DC]">
                      <tr>
                        <th className="px-4 py-2 font-semibold border-r border-[#E5E2DC]">Branch</th>
                        <th className="px-3 py-2 font-semibold text-right border-r border-[#E5E2DC]">
                          Pending Slips Today
                        </th>
                        <th className="px-3 py-2 font-semibold text-right border-r border-[#E5E2DC]">
                          Final Bills Today
                        </th>
                        <th className="px-4 py-2 font-semibold text-right bg-stone-100/70">
                          Total Sales
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E5E2DC]">
                      {branches.map((b) => {
                        const brSlips = todayPendingSlips.filter((s) => s.branchId === b.id);
                        const brBills = todayBills.filter((bill) => bill.branchId === b.id);
                        const slipsAmt = brSlips.reduce((s, x) => s + x.totalAmount, 0);
                        const billsAmt = brBills.reduce((s, x) => s + x.totalAmount, 0);
                        const brTotal = slipsAmt + billsAmt;
                        return (
                          <tr key={b.id} className="hover:bg-[#F8F7F4]/60">
                            <td className="px-4 py-2.5 border-r border-[#E5E2DC]">
                              <span className="font-mono font-bold text-stone-900 mr-1.5">{b.code}</span>
                              <span className="text-stone-600">{b.city}</span>
                            </td>
                            <td className="px-3 py-2.5 text-right font-mono tabular-nums border-r border-[#E5E2DC] text-amber-800">
                              ₹{slipsAmt.toLocaleString('en-IN')}{' '}
                              <span className="text-[10px] text-stone-400">({brSlips.length})</span>
                            </td>
                            <td className="px-3 py-2.5 text-right font-mono tabular-nums border-r border-[#E5E2DC] text-emerald-800">
                              ₹{billsAmt.toLocaleString('en-IN')}{' '}
                              <span className="text-[10px] text-stone-400">({brBills.length})</span>
                            </td>
                            <td className="px-4 py-2.5 text-right font-mono font-bold tabular-nums text-stone-900 bg-stone-50/70">
                              ₹{brTotal.toLocaleString('en-IN')}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Today's Individual Transactions */}
              <div className="rounded-xl border border-[#E5E2DC] overflow-hidden">
                <div className="bg-[#FAF9F6] border-b border-[#E5E2DC] px-4 py-2.5 text-xs font-bold text-stone-800">
                  Today&apos;s Sales Transactions ({todayPendingSlips.length + todayBills.length})
                </div>
                {todayPendingSlips.length === 0 && todayBills.length === 0 ? (
                  <div className="p-6 text-center text-xs text-stone-500">
                    No sales recorded today yet.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead className="bg-[#F8F7F4] text-[11px] uppercase tracking-wider text-stone-500 border-b border-[#E5E2DC]">
                        <tr>
                          <th className="px-4 py-2 font-semibold border-r border-[#E5E2DC]">Doc No</th>
                          <th className="px-3 py-2 font-semibold border-r border-[#E5E2DC]">Branch</th>
                          <th className="px-3 py-2 font-semibold border-r border-[#E5E2DC]">Customer</th>
                          <th className="px-3 py-2 font-semibold border-r border-[#E5E2DC]">Type</th>
                          <th className="px-4 py-2 font-semibold text-right">Amount</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E5E2DC]">
                        {todayPendingSlips.map((s) => {
                          const br = branches.find((b) => b.id === s.branchId);
                          const cust = customers.find((c) => c.id === s.customerId);
                          return (
                            <tr key={s.id} className="hover:bg-[#F8F7F4]/60">
                              <td className="px-4 py-2 font-mono font-semibold text-stone-900 border-r border-[#E5E2DC]">
                                {s.slipNo}
                              </td>
                              <td className="px-3 py-2 font-mono text-stone-700 border-r border-[#E5E2DC]">
                                {br?.code}
                              </td>
                              <td className="px-3 py-2 text-stone-700 border-r border-[#E5E2DC]">
                                {cust?.name || 'Walk-in'}
                              </td>
                              <td className="px-3 py-2 border-r border-[#E5E2DC]">
                                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-900">
                                  Pending Slip
                                </span>
                              </td>
                              <td className="px-4 py-2 text-right font-mono font-bold text-stone-900">
                                ₹{s.totalAmount.toLocaleString('en-IN')}
                              </td>
                            </tr>
                          );
                        })}
                        {todayBills.map((b) => {
                          const br = branches.find((x) => x.id === b.branchId);
                          const cust = customers.find((c) => c.id === b.customerId);
                          return (
                            <tr key={b.id} className="hover:bg-[#F8F7F4]/60">
                              <td className="px-4 py-2 font-mono font-semibold text-stone-900 border-r border-[#E5E2DC]">
                                {b.billNo}
                              </td>
                              <td className="px-3 py-2 font-mono text-stone-700 border-r border-[#E5E2DC]">
                                {br?.code}
                              </td>
                              <td className="px-3 py-2 text-stone-700 border-r border-[#E5E2DC]">
                                {cust?.name || 'Walk-in'}
                              </td>
                              <td className="px-3 py-2 border-r border-[#E5E2DC]">
                                <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
                                  Final Bill
                                </span>
                              </td>
                              <td className="px-4 py-2 text-right font-mono font-bold text-stone-900">
                                ₹{b.totalAmount.toLocaleString('en-IN')}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              {/* Branch-Wise Customer Due */}
              <div className="rounded-xl border border-[#E5E2DC] overflow-hidden">
                <div className="bg-[#FAF9F6] border-b border-[#E5E2DC] px-4 py-2.5 text-xs font-bold text-stone-800">
                  Branch-Wise Customer Due
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="bg-[#F8F7F4] text-[11px] uppercase tracking-wider text-stone-500 border-b border-[#E5E2DC]">
                      <tr>
                        <th className="px-4 py-2 font-semibold border-r border-[#E5E2DC]">Branch</th>
                        <th className="px-3 py-2 font-semibold text-right border-r border-[#E5E2DC]">
                          Pending Slip Due
                        </th>
                        <th className="px-3 py-2 font-semibold text-right border-r border-[#E5E2DC]">
                          Final Bill Due
                        </th>
                        <th className="px-4 py-2 font-semibold text-right bg-stone-100/70">
                          Total Due
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E5E2DC]">
                      {branches.map((b) => {
                        const brPending = pendingSlips
                          .filter((s) => s.branchId === b.id)
                          .reduce((sum, s) => sum + s.totalAmount, 0);
                        const brBillDue = unpaidBills
                          .filter((bill) => bill.branchId === b.id)
                          .reduce((sum, bill) => sum + Math.max(0, bill.totalAmount - bill.paidAmount), 0);
                        const brTotal = brPending + brBillDue;
                        return (
                          <tr key={b.id} className="hover:bg-[#F8F7F4]/60">
                            <td className="px-4 py-2.5 border-r border-[#E5E2DC]">
                              <span className="font-mono font-bold text-stone-900 mr-1.5">{b.code}</span>
                              <span className="text-stone-600">{b.city}</span>
                            </td>
                            <td className="px-3 py-2.5 text-right font-mono tabular-nums border-r border-[#E5E2DC] text-amber-800">
                              ₹{brPending.toLocaleString('en-IN')}
                            </td>
                            <td className="px-3 py-2.5 text-right font-mono tabular-nums border-r border-[#E5E2DC] text-rose-700">
                              ₹{brBillDue.toLocaleString('en-IN')}
                            </td>
                            <td className="px-4 py-2.5 text-right font-mono font-bold tabular-nums text-stone-900 bg-stone-50/70">
                              ₹{brTotal.toLocaleString('en-IN')}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Customer-Wise Outstanding Breakdown */}
              <div className="rounded-xl border border-[#E5E2DC] overflow-hidden">
                <div className="bg-[#FAF9F6] border-b border-[#E5E2DC] px-4 py-2.5 text-xs font-bold text-stone-800">
                  Party-Wise Outstanding Due
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="bg-[#F8F7F4] text-[11px] uppercase tracking-wider text-stone-500 border-b border-[#E5E2DC]">
                      <tr>
                        <th className="px-4 py-2 font-semibold border-r border-[#E5E2DC]">Customer</th>
                        <th className="px-3 py-2 font-semibold border-r border-[#E5E2DC]">Branch</th>
                        <th className="px-3 py-2 font-semibold text-right border-r border-[#E5E2DC]">
                          Pending Slips
                        </th>
                        <th className="px-3 py-2 font-semibold text-right border-r border-[#E5E2DC]">
                          Final Bills
                        </th>
                        <th className="px-4 py-2 font-semibold text-right">Total Due</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E5E2DC]">
                      {customers
                        .map((c) => {
                          const br = branches.find((b) => b.id === c.branchId);
                          const cSlips = pendingSlips
                            .filter((s) => s.customerId === c.id)
                            .reduce((sum, s) => sum + s.totalAmount, 0);
                          const cBills = unpaidBills
                            .filter((b) => b.customerId === c.id)
                            .reduce((sum, b) => sum + Math.max(0, b.totalAmount - b.paidAmount), 0);
                          return { c, br, cSlips, cBills, total: cSlips + cBills };
                        })
                        .filter((row) => row.total > 0)
                        .sort((a, b) => b.total - a.total)
                        .map(({ c, br, cSlips, cBills, total }) => (
                          <tr key={c.id} className="hover:bg-[#F8F7F4]/60">
                            <td className="px-4 py-2 font-semibold text-stone-900 border-r border-[#E5E2DC]">
                              {c.name}
                            </td>
                            <td className="px-3 py-2 font-mono text-stone-600 border-r border-[#E5E2DC]">
                              {br?.code || '—'}
                            </td>
                            <td className="px-3 py-2 text-right font-mono tabular-nums border-r border-[#E5E2DC] text-amber-800">
                              ₹{cSlips.toLocaleString('en-IN')}
                            </td>
                            <td className="px-3 py-2 text-right font-mono tabular-nums border-r border-[#E5E2DC] text-rose-700">
                              ₹{cBills.toLocaleString('en-IN')}
                            </td>
                            <td className="px-4 py-2 text-right font-mono font-bold tabular-nums text-stone-900">
                              ₹{total.toLocaleString('en-IN')}
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[#E5E2DC] bg-[#FAF9F6] px-5 py-3">
          {mode === 'sales' ? (
            <>
              <button
                onClick={() => go('slips')}
                className="inline-flex items-center gap-1 rounded-xl border border-[#E5E2DC] bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-50 cursor-pointer"
              >
                Open Small Slips <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => go('billing')}
                className="inline-flex items-center gap-1 rounded-xl bg-[#C26A1B] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#A85814] cursor-pointer"
              >
                Open Final Billing <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </>
          ) : (
            <>
              <button
                onClick={() => go('ledgers')}
                className="inline-flex items-center gap-1 rounded-xl border border-[#E5E2DC] bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-50 cursor-pointer"
              >
                Open Dual Ledger <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => go('payments')}
                className="inline-flex items-center gap-1 rounded-xl bg-[#C26A1B] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#A85814] cursor-pointer"
              >
                Open Credit &amp; Payments <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
