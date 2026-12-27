import React, { useState } from 'react';
import { Boxes, Download, PackagePlus, Plus, ShoppingBag } from 'lucide-react';
import { AddProductModal } from '../components/AddProductModal';
import { useErp } from '../context/ErpContext';
import { formatInr } from '../utils/erpCalculations';

export const HoPurchasesPage: React.FC = () => {
  const { branches, products, inventory, hoPurchases, recordHoPurchase } = useErp();

  const hoBranch = branches.find((b) => b.isHeadOffice) || branches[0];
  const [supplierName, setSupplierName] = useState('');
  const [supplierBillNo, setSupplierBillNo] = useState('');
  const [productId, setProductId] = useState('');
  const [quantityBoxes, setQuantityBoxes] = useState(100);
  const [weightPerBoxKg, setWeightPerBoxKg] = useState<number | null>(null);
  const [priceMode, setPriceMode] = useState<'per_kg' | 'per_box'>('per_kg');
  const [rateValue, setRateValue] = useState<number>(280);
  const [notes, setNotes] = useState('');
  const [showAddProduct, setShowAddProduct] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const effectiveProductId = productId || products[0]?.id || '';
  const activeProduct = products.find((p) => p.id === effectiveProductId);
  const effectiveWeight = weightPerBoxKg ?? activeProduct?.weightPerBoxKg ?? 15;
  const totalWeightKg = Number((quantityBoxes * effectiveWeight).toFixed(2));
  const ratePerBox =
    priceMode === 'per_kg'
      ? Number((rateValue * effectiveWeight).toFixed(2))
      : rateValue;
  const totalAmount = Number((quantityBoxes * ratePerBox).toFixed(2));

  const handleProductChange = (id: string) => {
    setProductId(id);
    const p = products.find((x) => x.id === id);
    if (p) {
      setWeightPerBoxKg(p.weightPerBoxKg);
      if (priceMode === 'per_box') {
        setRateValue(p.defaultRatePerBox);
      } else {
        setRateValue(Number((p.defaultRatePerBox / (p.weightPerBoxKg || 15)).toFixed(2)));
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await recordHoPurchase({
      supplierName,
      supplierBillNo,
      productId: effectiveProductId,
      quantityBoxes,
      weightPerBoxKg: effectiveWeight,
      ratePerBox,
      notes,
    });
    setFeedback({ ok: res.ok, text: res.message });
    if (res.ok) {
      setSupplierName('');
      setSupplierBillNo('');
      setNotes('');
    }
  };

  const exportCsv = () => {
    const rows = [
      ['Purchase No', 'Date', 'Supplier', 'Bill No', 'Product', 'Boxes', 'Wt/Box (kg)', 'Total (kg)', 'Total Amount'],
    ];
    hoPurchases.forEach((p) => {
      const prod = products.find((x) => x.id === p.productId);
      rows.push([
        p.purchaseNo,
        p.purchasedAt.slice(0, 10),
        p.supplierName,
        p.supplierBillNo || '',
        prod?.name || '',
        String(p.quantityBoxes),
        String(p.weightPerBoxKg),
        String(p.totalWeightKg),
        String(p.totalAmount),
      ]);
    });
    const csv = rows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ho-purchases.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold text-stone-900 flex items-center gap-2 tracking-tight">
            <ShoppingBag className="w-5 h-5 text-[#C26A1B]" />
            Head Office Purchases & Stock Inventory
          </h2>
          <p className="text-xs text-stone-500 mt-0.5">
            Record supplier purchases with exact box weights and automatically update Head Office stock.
          </p>
        </div>
        <button
          onClick={exportCsv}
          className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-stone-800 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" /> Export Purchases CSV
        </button>
      </div>

      {/* Live HO Stock Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {products.map((p) => {
          const qty =
            inventory.find((i) => i.branchId === hoBranch?.id && i.productId === p.id)
              ?.quantityBoxes ?? 0;
          return (
            <div
              key={p.id}
              className="rounded-2xl border border-[#E5E2DC] bg-white p-3.5 shadow-[0_1px_2px_rgba(24,34,29,0.04)]"
            >
              <div className="flex items-center justify-between text-[11px] text-stone-500">
                <span className="font-mono font-semibold">{p.sku}</span>
                <Boxes className="w-3.5 h-3.5 text-emerald-700" />
              </div>
              <div className="text-xs font-semibold text-stone-900 truncate mt-1">{p.name}</div>
              <div className="mt-2 font-mono text-lg font-bold text-stone-900 tabular-nums">
                {qty.toLocaleString('en-IN')}{' '}
                <span className="text-[10px] font-sans font-normal text-stone-400">boxes</span>
              </div>
              <div className="text-[10px] text-stone-500 font-mono">
                Std {p.weightPerBoxKg} kg/box
              </div>
            </div>
          );
        })}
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

      {/* Record Supplier Purchase */}
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-[#E5E2DC] bg-white p-5 shadow-[0_1px_2px_rgba(24,34,29,0.04)] space-y-4"
      >
        <h3 className="text-sm font-bold text-stone-900 flex items-center gap-2">
          <PackagePlus className="w-4 h-4 text-emerald-700" />
          Record Supplier Purchase (Adds to HO Stock)
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-stone-600 mb-1">Supplier / Mandi Party *</label>
            <input
              type="text"
              required
              placeholder="e.g. Sangli Kishmish Growers Co-op"
              value={supplierName}
              onChange={(e) => setSupplierName(e.target.value)}
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-stone-600 mb-1">Supplier Bill / Lot No</label>
            <input
              type="text"
              placeholder="e.g. SNG-8821"
              value={supplierBillNo}
              onChange={(e) => setSupplierBillNo(e.target.value)}
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm font-mono"
            />
          </div>
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-medium text-stone-600">Product / SKU</label>
              <button
                type="button"
                onClick={() => setShowAddProduct(true)}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#C26A1B] hover:underline cursor-pointer"
              >
                <Plus className="w-3 h-3" /> New Product
              </button>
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
        </div>

        <div className="grid grid-cols-2 md:grid-cols-6 gap-4 items-end">
          <div>
            <label className="block text-xs font-medium text-stone-600 mb-1">Boxes</label>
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
            <label className="block text-xs font-medium text-stone-600 mb-1">Weight / Box (kg)</label>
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
            <label className="block text-xs font-medium text-stone-600 mb-1">Pricing Mode</label>
            <select
              value={priceMode}
              onChange={(e) => {
                const next = e.target.value as 'per_kg' | 'per_box';
                setPriceMode(next);
                if (next === 'per_box') {
                  setRateValue(Number((rateValue * effectiveWeight).toFixed(2)));
                } else {
                  setRateValue(Number((rateValue / (effectiveWeight || 1)).toFixed(2)));
                }
              }}
              className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-2 text-xs"
            >
              <option value="per_kg">Rate per kg (₹/kg)</option>
              <option value="per_box">Rate per Box (₹/box)</option>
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
              value={rateValue || ''}
              onChange={(e) => setRateValue(Number(e.target.value))}
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm font-mono"
            />
          </div>
          <div className="rounded-lg bg-[#F8F7F4] border border-[#E5E2DC] px-3 py-2">
            <div className="text-[11px] text-stone-500">
              Total: <span className="font-mono font-semibold">{totalWeightKg} kg</span>
            </div>
            <div className="font-mono text-sm font-bold text-stone-900">
              {formatInr(totalAmount)}
            </div>
          </div>
          <button
            type="submit"
            className="rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 cursor-pointer"
          >
            + Record Purchase
          </button>
        </div>

        <input
          type="text"
          placeholder="Purchase / Quality / Transport notes (optional)"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          className="w-full rounded-lg border border-stone-300 px-3 py-2 text-xs"
        />
      </form>

      {/* Purchase Register */}
      <div className="rounded-2xl border border-[#E5E2DC] bg-white shadow-[0_1px_2px_rgba(24,34,29,0.04)] overflow-hidden">
        <div className="border-b border-[#E5E2DC] px-5 py-3.5">
          <h3 className="text-sm font-bold text-stone-900">
            HO Purchase Register ({hoPurchases.length})
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F8F7F4] text-[11px] uppercase tracking-wider text-stone-500 border-b border-[#E5E2DC]">
              <tr>
                <th className="px-4 py-3">Purchase No</th>
                <th className="px-4 py-3">Supplier</th>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3 text-right">Boxes</th>
                <th className="px-4 py-3 text-right">Total Weight</th>
                <th className="px-4 py-3 text-right">Total Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {hoPurchases.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-xs text-stone-500">
                    No supplier purchases recorded yet.
                  </td>
                </tr>
              ) : (
                hoPurchases.map((p) => {
                  const prod = products.find((x) => x.id === p.productId);
                  return (
                    <tr key={p.id} className="hover:bg-stone-50/70">
                      <td className="px-4 py-3 font-mono text-xs font-semibold text-stone-900">
                        {p.purchaseNo}
                        <div className="text-[11px] font-normal text-stone-500">
                          {p.purchasedAt.slice(0, 10)}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <div className="font-medium text-stone-900">{p.supplierName}</div>
                        {p.supplierBillNo && (
                          <div className="font-mono text-[11px] text-stone-500">
                            Bill: {p.supplierBillNo}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs">{prod?.name}</td>
                      <td className="px-4 py-3 text-right font-mono">{p.quantityBoxes}</td>
                      <td className="px-4 py-3 text-right font-mono text-xs">
                        {p.totalWeightKg} kg
                        <div className="text-[10px] text-stone-400">({p.weightPerBoxKg} kg/box)</div>
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-bold text-emerald-800">
                        {formatInr(p.totalAmount)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <AddProductModal
        open={showAddProduct}
        onClose={() => setShowAddProduct(false)}
        onCreated={(msg) => setFeedback({ ok: true, text: msg })}
      />
    </div>
  );
};
