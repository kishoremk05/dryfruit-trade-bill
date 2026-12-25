import React, { useState } from 'react';
import { CloudOff, Eye, Printer, ReceiptText, XCircle } from 'lucide-react';
import { useErp } from '../context/ErpContext';
import type { SmallSlip } from '../types/erp';

export const SmallSlipsPage: React.FC = () => {
  const {
    branches,
    products,
    customers,
    inventory,
    slips,
    activeBranch,
    isEffectiveOffline,
    createSmallSlip,
    cancelSmallSlip,
  } = useErp();

  const [branchId, setBranchId] = useState(
    activeBranch.isHeadOffice ? '' : activeBranch.id
  );
  const [customerId, setCustomerId] = useState('');
  const [productId, setProductId] = useState('');
  const [quantityBoxes, setQuantityBoxes] = useState(10);
  const [ratePerBox, setRatePerBox] = useState<number | null>(null);
  const [saleType, setSaleType] = useState<'cash' | 'credit'>('credit');
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [cancelTargetId, setCancelTargetId] = useState<string | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [previewSlip, setPreviewSlip] = useState<SmallSlip | null>(null);

  const effectiveBranchId =
    branchId || branches.find((b) => !b.isHeadOffice)?.id || branches[0]?.id || '';
  const effectiveProductId = productId || products[0]?.id || '';
  const activeProduct = products.find((p) => p.id === effectiveProductId);
  const effectiveRate = ratePerBox ?? activeProduct?.defaultRatePerBox ?? 0;

  const selectedStock =
    inventory.find((i) => i.branchId === effectiveBranchId && i.productId === effectiveProductId)
      ?.quantityBoxes ?? 0;

  const branchCustomers = customers.filter((c) => c.branchId === effectiveBranchId);
  const effectiveCustomerId = branchCustomers.some((c) => c.id === customerId)
    ? customerId
    : branchCustomers[0]?.id || '';

  const handleProductChange = (newProdId: string) => {
    setProductId(newProdId);
    const p = products.find((x) => x.id === newProdId);
    if (p) setRatePerBox(p.defaultRatePerBox);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await createSmallSlip({
      branchId: effectiveBranchId,
      customerId: effectiveCustomerId,
      productId: effectiveProductId,
      quantityBoxes,
      ratePerBox: effectiveRate,
      saleType,
    });
    setFeedback({ ok: res.ok, text: res.message });
  };

  const handleCancelSubmit = async () => {
    if (!cancelTargetId) return;
    const res = await cancelSmallSlip(cancelTargetId, cancelReason);
    setFeedback({ ok: res.ok, text: res.message });
    if (res.ok) {
      setCancelTargetId(null);
      setCancelReason('');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold text-stone-900">
            Small Slip / Delivery Challan
          </h2>
          <p className="text-xs text-stone-500">
            Immediate delivery slip (Cash or Credit). Deducts branch stock instantly and posts to
            Pending Slip Ledger. Works offline & auto-syncs when reconnected.
          </p>
        </div>
        {isEffectiveOffline && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 border border-amber-300 px-3 py-1 text-xs font-semibold text-amber-900">
            <CloudOff className="w-3.5 h-3.5" />
            Offline Mode Active — Slips queued locally in IndexedDB
          </span>
        )}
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

      {/* Create Slip Form */}
      <form
        onSubmit={handleCreate}
        className="rounded-2xl border border-[#E5E2DC] bg-white p-5 shadow-[0_1px_2px_rgba(24,34,29,0.04)] space-y-4"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-stone-900 flex items-center gap-2">
            <ReceiptText className="w-4 h-4 text-amber-600" />
            Generate Delivery Slip
          </h3>
          <span className="text-xs text-stone-500">
            Live Branch Stock:{' '}
            <strong className="font-mono text-emerald-700">{selectedStock.toLocaleString('en-IN')} boxes</strong>
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-6 gap-4">
          <div>
            <label className="block text-xs font-medium text-stone-600 mb-1">Branch</label>
            <select
              value={effectiveBranchId}
              onChange={(e) => setBranchId(e.target.value)}
              className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm"
            >
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.code} — {b.city}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-stone-600 mb-1">Customer</label>
            <select
              value={effectiveCustomerId}
              onChange={(e) => setCustomerId(e.target.value)}
              className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm"
            >
              {branchCustomers.length === 0 ? (
                <option value="">No customers registered for this branch</option>
              ) : (
                branchCustomers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.creditDays}d credit)
                  </option>
                ))
              )}
            </select>
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-stone-600 mb-1">Raisin / Dryfruit</label>
            <select
              value={effectiveProductId}
              onChange={(e) => handleProductChange(e.target.value)}
              className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm"
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-stone-600 mb-1">Sale Type</label>
            <select
              value={saleType}
              onChange={(e) => setSaleType(e.target.value as 'cash' | 'credit')}
              className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm"
            >
              <option value="credit">Credit</option>
              <option value="cash">Cash</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
          <div>
            <label className="block text-xs font-medium text-stone-600 mb-1">Quantity (Boxes)</label>
            <input
              type="number"
              min={1}
              value={quantityBoxes}
              onChange={(e) => setQuantityBoxes(Number(e.target.value))}
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-stone-600 mb-1">Rate / Box (₹)</label>
            <input
              type="number"
              min={1}
              value={effectiveRate}
              onChange={(e) => setRatePerBox(Number(e.target.value))}
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm font-mono"
            />
          </div>
          <div className="rounded-lg bg-stone-50 border border-stone-200 px-3 py-2">
            <div className="text-[11px] text-stone-500">Slip Amount</div>
            <div className="font-mono text-base font-bold text-stone-900">
              ₹{(quantityBoxes * effectiveRate).toLocaleString('en-IN')}
            </div>
          </div>
          <button
            type="submit"
            disabled={!effectiveCustomerId}
            className="rounded-xl bg-[#C26A1B] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#A85814] disabled:opacity-40 transition cursor-pointer"
          >
            {isEffectiveOffline ? 'Save Offline Slip' : 'Generate Small Slip'}
          </button>
        </div>
      </form>

      {/* Cancel Modal */}
      {cancelTargetId && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 flex flex-wrap items-center gap-3">
          <span className="text-xs font-semibold text-rose-900">
            Cancel Slip (Audit Trail Preserved — Never Permanently Deleted):
          </span>
          <input
            type="text"
            placeholder="Enter mandatory cancellation reason..."
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
            className="flex-1 min-w-[220px] rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-sm"
          />
          <button
            onClick={handleCancelSubmit}
            className="rounded-lg bg-rose-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-rose-800"
          >
            Confirm Cancel
          </button>
          <button
            onClick={() => setCancelTargetId(null)}
            className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium text-stone-700"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Slips Table */}
      <div className="rounded-2xl border border-[#E5E2DC] bg-white shadow-[0_1px_2px_rgba(24,34,29,0.04)] overflow-hidden">
        <div className="border-b border-[#E5E2DC] px-5 py-3.5 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-stone-900">Small Slips Register</h3>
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
                <th className="px-4 py-3">Slip No</th>
                <th className="px-4 py-3">Branch</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3 text-right">Boxes</th>
                <th className="px-4 py-3 text-right">Amount</th>
                <th className="px-4 py-3">Sync / Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {slips.map((s) => {
                const branch = branches.find((b) => b.id === s.branchId);
                const cust = customers.find((c) => c.id === s.customerId);
                const prod = products.find((p) => p.id === s.productId);
                return (
                  <tr key={s.id} className="hover:bg-stone-50/70">
                    <td className="px-4 py-3 font-mono font-semibold text-stone-900">
                      {s.slipNo}
                      <div className="text-[11px] font-sans font-normal text-stone-500 uppercase">
                        {s.saleType}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs font-semibold">{branch?.code}</td>
                    <td className="px-4 py-3 text-xs">{cust?.name}</td>
                    <td className="px-4 py-3 text-xs">{prod?.name}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">{s.quantityBoxes}</td>
                    <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums">
                      ₹{s.totalAmount.toLocaleString('en-IN')}
                    </td>
                    <td className="px-4 py-3 space-x-1">
                      <span
                        className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium capitalize ${
                          s.status === 'converted'
                            ? 'bg-emerald-100 text-emerald-800'
                            : s.status === 'cancelled'
                            ? 'bg-rose-100 text-rose-700'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {s.status}
                      </span>
                      {!s.synced && (
                        <span className="inline-block rounded-full bg-stone-200 px-2 py-0.5 text-[11px] font-medium text-stone-700">
                          Queued
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right space-x-2">
                      <button
                        onClick={() => setPreviewSlip(s)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-stone-700 hover:underline"
                      >
                        <Eye className="w-3.5 h-3.5" /> Slip
                      </button>
                      {s.status === 'pending' ? (
                        <button
                          onClick={() => setCancelTargetId(s.id)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-rose-600 hover:underline"
                        >
                          <XCircle className="w-3.5 h-3.5" /> Cancel
                        </button>
                      ) : (
                        <span className="text-xs text-stone-400">Locked</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Thermal 80mm Slip Preview Modal */}
      {previewSlip && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-sm w-full p-5 shadow-xl space-y-3 font-mono text-xs">
            <div className="text-center border-b border-dashed border-stone-300 pb-2">
              <div className="font-bold text-sm">KISHMISHFLOW TRADERS</div>
              <div className="text-stone-500">
                {branches.find((b) => b.id === previewSlip.branchId)?.name}
              </div>
              <div className="mt-1 font-semibold">DELIVERY CHALLAN / SMALL SLIP</div>
            </div>
            <div className="space-y-1">
              <div className="flex justify-between">
                <span>Slip No:</span>
                <span className="font-bold">{previewSlip.slipNo}</span>
              </div>
              <div className="flex justify-between">
                <span>Type:</span>
                <span className="uppercase">{previewSlip.saleType}</span>
              </div>
              <div className="flex justify-between">
                <span>Party:</span>
                <span>{customers.find((c) => c.id === previewSlip.customerId)?.name}</span>
              </div>
              <div className="flex justify-between">
                <span>Date:</span>
                <span>{new Date(previewSlip.createdAt).toLocaleString('en-IN')}</span>
              </div>
            </div>
            <div className="border-y border-dashed border-stone-300 py-2">
              <div className="font-semibold">
                {products.find((p) => p.id === previewSlip.productId)?.name}
              </div>
              <div className="flex justify-between mt-1">
                <span>
                  {previewSlip.quantityBoxes} boxes × ₹{previewSlip.ratePerBox.toLocaleString('en-IN')}
                </span>
                <span className="font-bold">₹{previewSlip.totalAmount.toLocaleString('en-IN')}</span>
              </div>
            </div>
            <div className="no-print flex justify-end gap-2 pt-2 font-sans">
              <button
                onClick={() => window.print()}
                className="rounded-lg bg-amber-700 px-3 py-1.5 text-xs font-medium text-white"
              >
                Print 80mm Slip
              </button>
              <button
                onClick={() => setPreviewSlip(null)}
                className="rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-medium text-stone-700"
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
