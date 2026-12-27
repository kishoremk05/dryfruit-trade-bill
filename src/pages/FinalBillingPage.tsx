import React, { useState } from 'react';
import { Eye, FileCheck2, FileText, Pencil, Printer } from 'lucide-react';
import { useErp } from '../context/ErpContext';
import type { BillType, FinalBill, PaymentMode } from '../types/erp';
import { calculateBillTotals, formatInr, splitCgstSgst } from '../utils/erpCalculations';

export const FinalBillingPage: React.FC = () => {
  const {
    slips,
    bills,
    branches,
    customers,
    convertSlipsToFinalBill,
    updateFinalBill,
    generateEWayBill,
  } = useErp();

  const pendingSlips = slips.filter((s) => s.status === 'pending');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [billType, setBillType] = useState<BillType>('tax_invoice');
  const [customSubtotal, setCustomSubtotal] = useState<number | null>(null);
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('bank_transfer');
  const [payAmount, setPayAmount] = useState<number>(0);
  const [referenceNo, setReferenceNo] = useState('');
  const [eWayBillNo, setEWayBillNo] = useState('');
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [previewBill, setPreviewBill] = useState<FinalBill | null>(null);
  const [editingBill, setEditingBill] = useState<FinalBill | null>(null);
  const [editSubtotal, setEditSubtotal] = useState<number>(0);

  const toggleSlip = (id: string) => {
    setSelectedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      setCustomSubtotal(null);
      return next;
    });
  };

  const selectedSlips = pendingSlips.filter((s) => selectedIds.includes(s.id));
  const slipSubtotal = selectedSlips.reduce((sum, s) => sum + s.totalAmount, 0);
  const subtotal = customSubtotal ?? slipSubtotal;
  const { gstAmount: gst, totalAmount: grandTotal } = calculateBillTotals(subtotal, billType);

  const handleConvert = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await convertSlipsToFinalBill({
      slipIds: selectedIds,
      billType,
      customSubtotal: subtotal !== slipSubtotal ? subtotal : undefined,
      paymentMode: payAmount > 0 ? paymentMode : undefined,
      payAmount,
      referenceNo,
      eWayBillNo,
    });
    setFeedback({ ok: res.ok, text: res.message });
    if (res.ok) {
      setSelectedIds([]);
      setCustomSubtotal(null);
      setPayAmount(0);
      setReferenceNo('');
      setEWayBillNo('');
    }
  };

  const handleSaveEditBill = async () => {
    if (!editingBill) return;
    const res = await updateFinalBill(editingBill.id, editSubtotal);
    setFeedback({ ok: res.ok, text: res.message });
    if (res.ok) setEditingBill(null);
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-stone-900">
          Final Billing (Small Slip → Cash Bill / Tax Invoice)
        </h2>
        <p className="text-xs text-stone-500">
          Convert one or more pending small slips into a Final Bill. Reverses Pending Slip Ledger
          and posts to Final Ledger automatically.
        </p>
      </div>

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

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Select Pending Slips */}
        <div className="lg:col-span-2 rounded-2xl border border-[#E5E2DC] bg-white shadow-[0_1px_2px_rgba(24,34,29,0.04)] overflow-hidden">
          <div className="border-b border-[#E5E2DC] px-5 py-3.5">
            <h3 className="text-sm font-semibold text-stone-900">
              1. Select Pending Small Slips to Convert ({pendingSlips.length} available)
            </h3>
          </div>
          {pendingSlips.length === 0 ? (
            <div className="p-6 text-center text-sm text-stone-500">
              No pending slips right now. Create a Small Slip first to convert it here.
            </div>
          ) : (
            <div className="divide-y divide-stone-100">
              {pendingSlips.map((s) => {
                const branch = branches.find((b) => b.id === s.branchId);
                const cust = customers.find((c) => c.id === s.customerId);
                const checked = selectedIds.includes(s.id);
                return (
                  <label
                    key={s.id}
                    className={`flex items-center justify-between px-5 py-3 cursor-pointer hover:bg-stone-50 ${
                      checked ? 'bg-amber-50/60' : ''
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleSlip(s.id)}
                        className="h-4 w-4 accent-amber-700"
                      />
                      <div>
                        <div className="font-mono text-sm font-semibold text-stone-900">
                          {s.slipNo}{' '}
                          <span className="font-sans text-xs font-normal text-stone-500">
                            ({branch?.code})
                          </span>
                        </div>
                        <div className="text-xs text-stone-600">
                          {cust?.name} · {s.quantityBoxes} boxes ({s.saleType})
                        </div>
                      </div>
                    </div>
                    <div className="font-mono font-bold text-stone-900 tabular-nums">
                      ₹{s.totalAmount.toLocaleString('en-IN')}
                    </div>
                  </label>
                );
              })}
            </div>
          )}
        </div>

        {/* Conversion Form */}
        <form
          onSubmit={handleConvert}
          className="rounded-2xl border border-[#E5E2DC] bg-white p-5 shadow-[0_1px_2px_rgba(24,34,29,0.04)] space-y-4"
        >
          <h3 className="text-sm font-semibold text-stone-900 flex items-center gap-2">
            <FileCheck2 className="w-4 h-4 text-emerald-600" />
            2. Generate Final Bill
          </h3>

          <div>
            <label className="block text-xs font-medium text-stone-600 mb-1">Bill Type</label>
            <select
              value={billType}
              onChange={(e) => setBillType(e.target.value as BillType)}
              className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm"
            >
              <option value="tax_invoice">GST Tax Invoice (5% GST)</option>
              <option value="cash_bill">Cash Bill (No GST)</option>
            </select>
          </div>

          {billType === 'tax_invoice' && (
            <div>
              <label className="block text-xs font-medium text-stone-600 mb-1">
                E-Way Bill No (Optional)
              </label>
              <input
                type="text"
                placeholder="e.g. EWB-141098223499"
                value={eWayBillNo}
                onChange={(e) => setEWayBillNo(e.target.value)}
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm font-mono"
              />
            </div>
          )}

          <div className="rounded-lg bg-stone-50 border border-stone-200 p-3 space-y-2 text-xs">
            <div className="flex justify-between items-center gap-2">
              <span className="text-stone-600 font-medium">Invoice Taxable Amount (₹):</span>
              <input
                type="number"
                min={0}
                step="0.01"
                disabled={selectedIds.length === 0}
                value={subtotal || ''}
                onChange={(e) => setCustomSubtotal(e.target.value === '' ? 0 : Number(e.target.value))}
                className="w-28 rounded border border-stone-300 bg-white px-2 py-1 text-right font-mono font-semibold"
              />
            </div>
            <div className="flex justify-between">
              <span className="text-stone-500">GST (5%):</span>
              <span className="font-mono">{formatInr(gst)}</span>
            </div>
            <div className="flex justify-between border-t border-stone-200 pt-1 text-sm font-bold text-stone-900">
              <span>Grand Total:</span>
              <span className="font-mono">{formatInr(grandTotal)}</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-medium text-stone-600 mb-1">Payment Mode</label>
              <select
                value={paymentMode}
                onChange={(e) => {
                  const next = e.target.value as PaymentMode;
                  setPaymentMode(next);
                  if (next === 'cash') setReferenceNo('');
                }}
                className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-2 text-xs"
              >
                <option value="bank_transfer">Bank Transfer</option>
                <option value="cash">Cash</option>
                <option value="upi">UPI</option>
                <option value="cheque">Cheque</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-600 mb-1">
                Paid Now (₹)
              </label>
              <input
                type="number"
                min={0}
                step="0.01"
                max={grandTotal}
                value={payAmount}
                onChange={(e) => setPayAmount(Number(e.target.value))}
                className="w-full rounded-lg border border-stone-300 px-2.5 py-2 text-xs font-mono"
              />
            </div>
          </div>

          {payAmount > 0 && paymentMode !== 'cash' && (
            <input
              type="text"
              placeholder="UTR / Cheque / UPI Ref No."
              value={referenceNo}
              onChange={(e) => setReferenceNo(e.target.value)}
              className="w-full rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-mono"
            />
          )}

          <button
            type="submit"
            disabled={selectedIds.length === 0}
            className="w-full rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-medium text-white hover:bg-emerald-800 disabled:opacity-40 transition"
          >
            Convert to Final Bill
          </button>
        </form>
      </div>

      {/* Final Bills Register */}
      <div className="rounded-2xl border border-[#E5E2DC] bg-white shadow-[0_1px_2px_rgba(24,34,29,0.04)] overflow-hidden">
        <div className="border-b border-[#E5E2DC] px-5 py-3.5 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-stone-900 flex items-center gap-2">
            <FileText className="w-4 h-4 text-stone-600" />
            Final Bills & Tax Invoices
          </h3>
          <button
            onClick={() => window.print()}
            className="no-print inline-flex items-center gap-1.5 rounded-lg border border-stone-300 px-2.5 py-1 text-xs font-medium text-stone-700 hover:bg-stone-50"
          >
            <Printer className="w-3.5 h-3.5" /> Print
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F8F7F4] text-[11px] uppercase tracking-wider text-stone-500 border-b border-[#E5E2DC]">
              <tr>
                <th className="px-4 py-3">Bill No</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3 text-right">Total</th>
                <th className="px-4 py-3 text-right">Paid</th>
                <th className="px-4 py-3 text-right">Balance</th>
                <th className="px-4 py-3">Due Date</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Invoice</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {bills.map((b) => {
                const cust = customers.find((c) => c.id === b.customerId);
                const balance = b.totalAmount - b.paidAmount;
                return (
                  <tr key={b.id} className="hover:bg-stone-50/70">
                    <td className="px-4 py-3 font-mono font-semibold text-stone-900">
                      {b.billNo}
                      {b.eWayBillNo && (
                        <div className="text-[11px] font-normal text-stone-500">{b.eWayBillNo}</div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs">{cust?.name}</td>
                    <td className="px-4 py-3 text-xs uppercase">{b.billType.replace('_', ' ')}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">
                      {formatInr(b.totalAmount)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-emerald-700 tabular-nums">
                      {formatInr(b.paidAmount)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-bold text-rose-700 tabular-nums">
                      {formatInr(balance)}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs">{b.dueDate}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-medium capitalize ${
                          b.status === 'paid'
                            ? 'bg-emerald-100 text-emerald-800'
                            : b.status === 'partial'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-rose-100 text-rose-700'
                        }`}
                      >
                        {b.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right space-x-2">
                      {b.billType === 'tax_invoice' && !b.eWayBillNo && (
                        <button
                          onClick={async () => {
                            const res = await generateEWayBill(b.id);
                            setFeedback({ ok: res.ok, text: res.message });
                          }}
                          className="inline-flex items-center gap-1 text-xs font-medium text-sky-700 hover:underline"
                        >
                          + E-Way Bill
                        </button>
                      )}
                      <button
                        onClick={() => {
                          setEditingBill(b);
                          setEditSubtotal(b.subtotal);
                        }}
                        className="inline-flex items-center gap-1 text-xs font-medium text-stone-700 hover:underline"
                      >
                        <Pencil className="w-3 h-3" /> Edit
                      </button>
                      <button
                        onClick={() => setPreviewBill(b)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-amber-800 hover:underline"
                      >
                        <Eye className="w-3.5 h-3.5" /> View
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit Final Bill Modal */}
      {editingBill && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 shadow-xl space-y-4">
            <div className="text-sm font-bold text-stone-900">
              Edit Invoice Amount — {editingBill.billNo}
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-600 mb-1">
                New Taxable Amount (₹)
              </label>
              <input
                type="number"
                min={1}
                step="0.01"
                value={editSubtotal || ''}
                onChange={(e) => setEditSubtotal(Number(e.target.value))}
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm font-mono"
              />
              {editingBill.billType === 'tax_invoice' && (
                <p className="text-[11px] text-stone-500 mt-1">
                  New Total with 5% GST:{' '}
                  <strong className="font-mono">
                    {formatInr(calculateBillTotals(editSubtotal, 'tax_invoice').totalAmount)}
                  </strong>
                </p>
              )}
            </div>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setEditingBill(null)}
                className="rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-medium text-stone-700"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveEditBill}
                className="rounded-lg bg-[#C26A1B] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#A85814]"
              >
                Save Invoice
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Printable A4 GST Tax Invoice / Cash Bill Modal */}
      {previewBill && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-2xl w-full p-6 shadow-xl space-y-4 text-xs">
            <div className="flex justify-between items-start border-b border-stone-200 pb-3">
              <div>
                <div className="text-base font-bold text-stone-900">
                  {previewBill.billType === 'tax_invoice' ? 'TAX INVOICE (GST)' : 'CASH BILL'}
                </div>
                <div className="text-stone-600">
                  {branches.find((b) => b.id === previewBill.branchId)?.name} · GSTIN:{' '}
                  {branches.find((b) => b.id === previewBill.branchId)?.gstin}
                </div>
              </div>
              <div className="text-right font-mono">
                <div className="font-bold text-sm">{previewBill.billNo}</div>
                <div>Date: {new Date(previewBill.createdAt).toLocaleDateString('en-IN')}</div>
                {previewBill.eWayBillNo && <div>EWB: {previewBill.eWayBillNo}</div>}
              </div>
            </div>

            <div className="rounded-lg bg-stone-50 p-3">
              <div className="font-semibold text-stone-900">
                Bill To: {customers.find((c) => c.id === previewBill.customerId)?.name}
              </div>
              <div className="text-stone-600">
                GSTIN: {customers.find((c) => c.id === previewBill.customerId)?.gstin || 'N/A'} ·
                Due Date: {previewBill.dueDate}
              </div>
            </div>

            <div className="border-t border-b border-stone-200 py-2 space-y-1">
              <div className="flex justify-between">
                <span>Taxable Value ({previewBill.slipIds.length} converted slip(s))</span>
                <span className="font-mono">{formatInr(previewBill.subtotal)}</span>
              </div>
              {previewBill.gstAmount > 0 && (() => {
                const { cgst, sgst } = splitCgstSgst(previewBill.gstAmount);
                return (
                  <>
                    <div className="flex justify-between text-stone-600">
                      <span>CGST (2.5%)</span>
                      <span className="font-mono">{formatInr(cgst)}</span>
                    </div>
                    <div className="flex justify-between text-stone-600">
                      <span>SGST (2.5%)</span>
                      <span className="font-mono">{formatInr(sgst)}</span>
                    </div>
                  </>
                );
              })()}
              <div className="flex justify-between font-bold text-sm pt-1 border-t border-stone-200">
                <span>Grand Total</span>
                <span className="font-mono">{formatInr(previewBill.totalAmount)}</span>
              </div>
            </div>

            <div className="no-print flex justify-end gap-2">
              <button
                onClick={() => window.print()}
                className="rounded-lg bg-emerald-700 px-3.5 py-1.5 font-medium text-white"
              >
                Print Invoice
              </button>
              <button
                onClick={() => setPreviewBill(null)}
                className="rounded-lg border border-stone-300 px-3.5 py-1.5 font-medium text-stone-700"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
