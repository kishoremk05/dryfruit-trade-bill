import React, { useEffect, useState } from 'react';
import { AlertTriangle, Banknote, CheckCircle2, Landmark, X } from 'lucide-react';
import { useErp } from '../context/ErpContext';
import type { PaymentMode } from '../types/erp';

export const PaymentsCreditPage: React.FC = () => {
  const { bills, payments, customers, branches, recordPayment, applyOverdueInterest } = useErp();

  const unpaidBills = bills.filter((b) => b.status !== 'paid');
  const [selectedBillId, setSelectedBillId] = useState(unpaidBills[0]?.id || '');
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('cash');
  const [amount, setAmount] = useState<number>(0);
  const [referenceNo, setReferenceNo] = useState('');
  const [showSettled, setShowSettled] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    if (!feedback) return;
    const timer = setTimeout(() => setFeedback(null), 5000);
    return () => clearTimeout(timer);
  }, [feedback]);

  const cashPayments = payments.filter((p) => p.paymentMode === 'cash');
  const bankPayments = payments.filter((p) => p.paymentMode !== 'cash');
  const totalCash = cashPayments.reduce((s, p) => s + p.amount, 0);
  const totalBank = bankPayments.reduce((s, p) => s + p.amount, 0);

  const todayMs = Date.now();

  const handlePay = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetId = selectedBillId || unpaidBills[0]?.id;
    if (!targetId) return;
    const res = await recordPayment({ billId: targetId, paymentMode, amount, referenceNo });
    setFeedback({ ok: res.ok, text: res.message });
    if (res.ok) {
      setAmount(0);
      setReferenceNo('');
      setSelectedBillId('');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-stone-900">
          Credit Management & Payment Collections
        </h2>
        <p className="text-xs text-stone-500">
          Customer-specific credit days, overdue interest tracking, and separate Cash vs Bank
          collection accounting.
        </p>
      </div>

      {feedback && (
        <div
          role="alert"
          className={`fixed top-16 right-5 z-50 w-full max-w-sm rounded-2xl border p-4 shadow-xl transition-all ${
            feedback.ok
              ? 'border-emerald-300 bg-emerald-50 text-emerald-950'
              : 'border-rose-300 bg-rose-50 text-rose-950'
          }`}
        >
          <div className="flex items-start gap-3">
            {feedback.ok ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            ) : (
              <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            )}
            <div className="flex-1 min-w-0">
              <div className="text-xs font-bold uppercase tracking-wider">
                {feedback.ok ? 'Payment Updated' : 'Action Failed'}
              </div>
              <div className="text-sm font-medium mt-0.5">{feedback.text}</div>
            </div>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="rounded-lg p-1 text-stone-500 hover:bg-black/5 cursor-pointer"
              aria-label="Close alert"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {feedback && (
        <div
          className={`rounded-lg border px-4 py-2.5 text-sm font-medium ${
            feedback.ok
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-rose-200 bg-rose-50 text-rose-800'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Cash vs Bank Summary + Record Payment */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-[#E5E2DC] bg-white p-4 shadow-[0_1px_2px_rgba(24,34,29,0.04)]">
          <div className="flex items-center justify-between text-xs font-medium text-stone-500">
            <span>Cash Collection Register</span>
            <Banknote className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold text-emerald-700 tabular-nums">
            ₹{totalCash.toLocaleString('en-IN')}
          </div>
          <p className="mt-1 text-xs text-stone-500">{cashPayments.length} cash receipt(s)</p>
        </div>

        <div className="rounded-2xl border border-[#E5E2DC] bg-white p-4 shadow-[0_1px_2px_rgba(24,34,29,0.04)]">
          <div className="flex items-center justify-between text-xs font-medium text-stone-500">
            <span>Bank / UPI / Cheque Register</span>
            <Landmark className="w-4 h-4 text-sky-600" />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold text-sky-700 tabular-nums">
            ₹{totalBank.toLocaleString('en-IN')}
          </div>
          <p className="mt-1 text-xs text-stone-500">{bankPayments.length} bank receipt(s)</p>
        </div>

        <form
          onSubmit={handlePay}
          className="rounded-2xl border border-[#E5E2DC] bg-white p-4 shadow-[0_1px_2px_rgba(24,34,29,0.04)] space-y-2.5"
        >
          <div className="flex items-center justify-between">
            <div className="text-xs font-semibold text-stone-900">Record Bill Settlement</div>
            {unpaidBills.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  const target =
                    unpaidBills.find((b) => b.id === (selectedBillId || unpaidBills[0]?.id)) ||
                    unpaidBills[0];
                  if (target) {
                    const bal = Math.round((target.totalAmount - target.paidAmount) * 100) / 100;
                    setAmount(bal);
                  }
                }}
                className="text-[11px] font-semibold text-[#C26A1B] hover:underline cursor-pointer"
              >
                Pay Full Balance
              </button>
            )}
          </div>
          <select
            value={selectedBillId || unpaidBills[0]?.id || ''}
            onChange={(e) => setSelectedBillId(e.target.value)}
            className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
          >
            {unpaidBills.length === 0 ? (
              <option value="">All bills settled</option>
            ) : (
              unpaidBills.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.billNo} — Bal ₹{(b.totalAmount - b.paidAmount).toLocaleString('en-IN')}
                </option>
              ))
            )}
          </select>
          <div className="grid grid-cols-2 gap-2">
            <select
              value={paymentMode}
              onChange={(e) => {
                const next = e.target.value as PaymentMode;
                setPaymentMode(next);
                if (next === 'cash') setReferenceNo('');
              }}
              className="rounded-lg border border-stone-300 bg-white px-2 py-1.5 text-xs"
            >
              <option value="cash">Cash</option>
              <option value="bank_transfer">Bank Transfer</option>
              <option value="upi">UPI</option>
              <option value="cheque">Cheque</option>
            </select>
            <input
              type="number"
              min={0.01}
              step="0.01"
              placeholder="Amount ₹"
              value={amount || ''}
              onChange={(e) => setAmount(Number(e.target.value))}
              className="rounded-lg border border-stone-300 px-2 py-1.5 text-xs font-mono"
            />
          </div>
          {paymentMode !== 'cash' && (
            <input
              type="text"
              placeholder="NEFT / UTR / Cheque Ref"
              value={referenceNo}
              onChange={(e) => setReferenceNo(e.target.value)}
              className="w-full rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs font-mono"
            />
          )}
          <button
            type="submit"
            disabled={unpaidBills.length === 0}
            className="w-full rounded-lg bg-amber-700 py-1.5 text-xs font-medium text-white hover:bg-amber-800 disabled:opacity-40"
          >
            Post Payment to Final Ledger
          </button>
        </form>
      </div>

      {/* Overdue & Credit Interest Table */}
      <div className="rounded-2xl border border-[#E5E2DC] bg-white shadow-[0_1px_2px_rgba(24,34,29,0.04)] overflow-hidden">
        <div className="border-b border-[#E5E2DC] px-5 py-3.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600" />
            <h3 className="text-sm font-semibold text-stone-900">
              Credit Ageing & Overdue Interest Monitor
            </h3>
          </div>
          <label className="inline-flex items-center gap-1.5 text-xs text-stone-600 cursor-pointer">
            <input
              type="checkbox"
              checked={showSettled}
              onChange={(e) => setShowSettled(e.target.checked)}
              className="accent-amber-700"
            />
            Show settled
          </label>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F8F7F4] text-[11px] uppercase tracking-wider text-stone-500 border-b border-[#E5E2DC]">
              <tr>
                <th className="px-4 py-3">Bill No</th>
                <th className="px-4 py-3">Customer (Credit Terms)</th>
                <th className="px-4 py-3">Due Date</th>
                <th className="px-4 py-3 text-right">Outstanding</th>
                <th className="px-4 py-3 text-right">Overdue Days</th>
                <th className="px-4 py-3 text-right">Accrued Interest</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {bills
                .filter((b) => showSettled || Math.round((b.totalAmount - b.paidAmount) * 100) > 0)
                .map((b) => {
                const cust = customers.find((c) => c.id === b.customerId);
                const br = branches.find((x) => x.id === b.branchId);
                const outstanding = b.totalAmount - b.paidAmount;
                const dueMs = new Date(b.dueDate).getTime();
                const overdueDays =
                  outstanding > 0 && todayMs > dueMs
                    ? Math.floor((todayMs - dueMs) / 86400000)
                    : 0;
                const rate = cust?.interestRatePa ?? 18;
                const interest = Math.round((outstanding * (rate / 100) * overdueDays) / 365);

                return (
                  <tr key={b.id} className="hover:bg-stone-50/70">
                    <td className="px-4 py-3 font-mono font-semibold text-stone-900">
                      {b.billNo}{' '}
                      <span className="font-sans text-xs font-normal text-stone-500">
                        ({br?.code})
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <div className="font-medium text-stone-900">{cust?.name}</div>
                      <div className="text-stone-500">
                        {cust?.creditDays} days · {rate}% p.a.
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs">{b.dueDate}</td>
                    <td className="px-4 py-3 text-right font-mono font-bold tabular-nums">
                      ₹{outstanding.toLocaleString('en-IN')}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">
                      {overdueDays > 0 ? (
                        <span className="rounded-full bg-rose-100 px-2 py-0.5 text-xs font-semibold text-rose-700">
                          {overdueDays}d overdue
                        </span>
                      ) : (
                        <span className="text-xs text-emerald-700">On time</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-semibold text-rose-700 tabular-nums">
                      ₹{interest.toLocaleString('en-IN')}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {interest > 0 ? (
                        <button
                          onClick={async () => {
                            const res = await applyOverdueInterest(b.id);
                            setFeedback({ ok: res.ok, text: res.message });
                          }}
                          className="rounded bg-rose-50 border border-rose-200 px-2 py-1 text-[11px] font-medium text-rose-700 hover:bg-rose-100"
                        >
                          Post Interest
                        </button>
                      ) : (
                        <span className="text-xs text-stone-400">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
