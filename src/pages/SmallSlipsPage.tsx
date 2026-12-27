import React, { useState } from 'react';
import { CloudOff, Eye, Plus, Printer, ReceiptText, UserPlus, XCircle } from 'lucide-react';
import { AddProductModal } from '../components/AddProductModal';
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
    activeUser,
    isEffectiveOffline,
    createSmallSlip,
    cancelSmallSlip,
    addCustomer,
  } = useErp();

  const canAddCustomer = activeUser.role === 'ho_admin' || activeUser.role === 'branch_manager';
  const canAddProduct = activeUser.role === 'ho_admin';
  const [showAddProduct, setShowAddProduct] = useState(false);

  const [branchId, setBranchId] = useState(
    activeBranch.isHeadOffice ? '' : activeBranch.id
  );
  const [customerId, setCustomerId] = useState('');
  const [productId, setProductId] = useState('');
  const [quantityBoxes, setQuantityBoxes] = useState(1);
  const [weightPerBoxKg, setWeightPerBoxKg] = useState<number | null>(null);
  const [priceMode, setPriceMode] = useState<'per_kg' | 'per_box'>('per_kg');
  const [rateValue, setRateValue] = useState<number | null>(null);
  const [saleType, setSaleType] = useState<'cash' | 'credit'>('credit');
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [cancelTargetId, setCancelTargetId] = useState<string | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [previewSlip, setPreviewSlip] = useState<SmallSlip | null>(null);

  const [showNewCustomer, setShowNewCustomer] = useState(false);
  const [newCustName, setNewCustName] = useState('');
  const [newCustPhone, setNewCustPhone] = useState('');
  const [newCustGstin, setNewCustGstin] = useState('');
  const [newCustCreditDays, setNewCustCreditDays] = useState(15);
  const [newCustInterest, setNewCustInterest] = useState(18);

  const effectiveBranchId =
    branchId || branches.find((b) => !b.isHeadOffice)?.id || branches[0]?.id || '';
  const effectiveProductId = productId || products[0]?.id || '';
  const activeProduct = products.find((p) => p.id === effectiveProductId);
  const effectiveWeight = weightPerBoxKg ?? activeProduct?.weightPerBoxKg ?? 15;
  const totalWeightKg = Number((quantityBoxes * effectiveWeight).toFixed(2));
  const defaultPerKg = activeProduct
    ? Number((activeProduct.defaultRatePerBox / (activeProduct.weightPerBoxKg || 15)).toFixed(2))
    : 280;
  const effectiveRateInput =
    rateValue ?? (priceMode === 'per_kg' ? defaultPerKg : activeProduct?.defaultRatePerBox ?? 4200);
  const effectiveRatePerBox =
    priceMode === 'per_kg'
      ? Number((effectiveRateInput * effectiveWeight).toFixed(2))
      : effectiveRateInput;
  const effectiveSlipTotal = Number((quantityBoxes * effectiveRatePerBox).toFixed(2));

  const selectedStock =
    inventory.find((i) => i.branchId === effectiveBranchId && i.productId === effectiveProductId)
      ?.quantityBoxes ?? 0;

  const effectiveCustomerId = customers.some((c) => c.id === customerId)
    ? customerId
    : customers[0]?.id || '';

  const handleProductChange = (newProdId: string) => {
    setProductId(newProdId);
    const p = products.find((x) => x.id === newProdId);
    if (p) {
      setWeightPerBoxKg(p.weightPerBoxKg);
      if (priceMode === 'per_box') {
        setRateValue(p.defaultRatePerBox);
      } else {
        setRateValue(Number((p.defaultRatePerBox / (p.weightPerBoxKg || 15)).toFixed(2)));
      }
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await createSmallSlip({
      branchId: effectiveBranchId,
      customerId: effectiveCustomerId,
      productId: effectiveProductId,
      quantityBoxes,
      weightPerBoxKg: effectiveWeight,
      ratePerBox: effectiveRatePerBox,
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

  const handleQuickAddCustomer = async () => {
    const selectedBranchObj = branches.find((b) => b.id === effectiveBranchId);
    const res = await addCustomer({
      branchId: effectiveBranchId,
      name: newCustName.trim(),
      phone: newCustPhone.trim(),
      gstin: newCustGstin.trim().toUpperCase(),
      city: selectedBranchObj?.city || activeBranch.city,
      creditDays: newCustCreditDays,
      interestRatePa: newCustInterest,
      creditLimit: 500000,
    });
    setFeedback({ ok: res.ok, text: res.message });
    if (res.ok) {
      setNewCustName('');
      setNewCustPhone('');
      setNewCustGstin('');
      setShowNewCustomer(false);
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
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-medium text-stone-600">Customer</label>
              {canAddCustomer && (
                <button
                  type="button"
                  onClick={() => setShowNewCustomer((prev) => !prev)}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#C26A1B] hover:underline cursor-pointer"
                >
                  <UserPlus className="w-3 h-3" />
                  {showNewCustomer ? 'Close' : '+ New Customer'}
                </button>
              )}
            </div>
            <select
              value={effectiveCustomerId}
              onChange={(e) => setCustomerId(e.target.value)}
              className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm"
            >
              {customers.length === 0 ? (
                <option value="">No customers registered yet</option>
              ) : (
                customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.creditDays}d credit)
                  </option>
                ))
              )}
            </select>
          </div>

          <div className="md:col-span-2">
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-medium text-stone-600">Raisin / Dryfruit</label>
              {canAddProduct && (
                <button
                  type="button"
                  onClick={() => setShowAddProduct(true)}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#C26A1B] hover:underline cursor-pointer"
                >
                  <Plus className="w-3 h-3" /> New Product
                </button>
              )}
            </div>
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

        <div className="grid grid-cols-2 md:grid-cols-6 gap-4 items-end">
          <div>
            <label className="block text-xs font-medium text-stone-600 mb-1">Quantity (Boxes)</label>
            <input
              type="number"
              min={1}
              value={quantityBoxes || ''}
              onChange={(e) =>
                setQuantityBoxes(e.target.value === '' ? 0 : Math.max(1, Number(e.target.value)))
              }
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-stone-600 mb-1">Wt / Box (kg)</label>
            <input
              type="number"
              min={0.1}
              step="0.1"
              value={effectiveWeight}
              onChange={(e) => setWeightPerBoxKg(Number(e.target.value))}
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-stone-600 mb-1">Price By</label>
            <select
              value={priceMode}
              onChange={(e) => {
                const next = e.target.value as 'per_kg' | 'per_box';
                setPriceMode(next);
                if (next === 'per_box') {
                  setRateValue(Number((effectiveRateInput * effectiveWeight).toFixed(2)));
                } else {
                  setRateValue(Number((effectiveRateInput / (effectiveWeight || 1)).toFixed(2)));
                }
              }}
              className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-2 text-xs"
            >
              <option value="per_kg">Rate / kg (₹)</option>
              <option value="per_box">Rate / Box (₹)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-stone-600 mb-1">
              {priceMode === 'per_kg' ? 'Rate / kg (₹)' : 'Rate / Box (₹)'}
            </label>
            <input
              type="number"
              min={0.01}
              step="0.01"
              value={effectiveRateInput || ''}
              onChange={(e) => setRateValue(Number(e.target.value))}
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm font-mono"
            />
          </div>
          <div className="rounded-lg bg-stone-50 border border-stone-200 px-3 py-2">
            <div className="text-[11px] text-stone-500">
              Total: <span className="font-mono font-semibold">{totalWeightKg} kg</span>
            </div>
            <div className="font-mono text-base font-bold text-stone-900">
              ₹{effectiveSlipTotal.toLocaleString('en-IN')}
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

        {canAddCustomer && showNewCustomer && (
          <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-4 space-y-3">
            <div className="text-xs font-bold text-stone-900 flex items-center gap-1.5">
              <UserPlus className="w-3.5 h-3.5 text-[#C26A1B]" />
              Quick Add Customer for {branches.find((b) => b.id === effectiveBranchId)?.code}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
              <input
                type="text"
                placeholder="Party / Firm Name *"
                value={newCustName}
                onChange={(e) => setNewCustName(e.target.value)}
                className="lg:col-span-2 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs"
              />
              <input
                type="text"
                placeholder="Phone"
                value={newCustPhone}
                onChange={(e) => setNewCustPhone(e.target.value)}
                className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-mono"
              />
              <input
                type="text"
                placeholder="GSTIN (Optional)"
                value={newCustGstin}
                onChange={(e) => setNewCustGstin(e.target.value)}
                className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-mono uppercase"
              />
              <div className="flex gap-2">
                <input
                  type="number"
                  min={0}
                  title="Credit Days"
                  placeholder="Days"
                  value={newCustCreditDays}
                  onChange={(e) => setNewCustCreditDays(Number(e.target.value))}
                  className="w-1/2 rounded-lg border border-stone-300 bg-white px-2 py-1.5 text-xs font-mono"
                />
                <input
                  type="number"
                  min={0}
                  title="Interest % p.a."
                  placeholder="Int %"
                  value={newCustInterest}
                  onChange={(e) => setNewCustInterest(Number(e.target.value))}
                  className="w-1/2 rounded-lg border border-stone-300 bg-white px-2 py-1.5 text-xs font-mono"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowNewCustomer(false)}
                className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium text-stone-700"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleQuickAddCustomer}
                className="rounded-lg bg-emerald-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 cursor-pointer"
              >
                Save Customer
              </button>
            </div>
          </div>
        )}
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
                    <td className="px-4 py-3 text-right font-mono tabular-nums">
                      {s.quantityBoxes}
                      <div className="text-[10px] text-stone-400">
                        {s.totalWeightKg ?? s.quantityBoxes * (prod?.weightPerBoxKg ?? 15)} kg
                      </div>
                    </td>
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
                  {previewSlip.quantityBoxes} boxes ({previewSlip.totalWeightKg ?? previewSlip.quantityBoxes * 15} kg) × ₹{previewSlip.ratePerBox.toLocaleString('en-IN')}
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

      <AddProductModal
        open={showAddProduct}
        onClose={() => setShowAddProduct(false)}
        onCreated={(msg) => setFeedback({ ok: true, text: msg })}
      />
    </div>
  );
};
