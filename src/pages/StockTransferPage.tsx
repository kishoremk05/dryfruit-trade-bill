import React, { useState } from 'react';
import { ArrowRightLeft, CheckCircle2, PackagePlus, Send, Truck } from 'lucide-react';
import { useErp } from '../context/ErpContext';

export const StockTransferPage: React.FC = () => {
  const {
    branches,
    products,
    inventory,
    transfers,
    activeBranch,
    activeUser,
    dispatchStockTransfer,
    receiveStockTransfer,
    addHoStockInward,
  } = useErp();

  const isHoAdmin = activeUser.role === 'ho_admin';

  const [inwardProductId, setInwardProductId] = useState('');
  const [inwardQty, setInwardQty] = useState(1000);
  const [inwardNotes, setInwardNotes] = useState('');

  const [fromBranchId, setFromBranchId] = useState('');
  const [toBranchId, setToBranchId] = useState('');
  const [productId, setProductId] = useState('');
  const [quantityBoxes, setQuantityBoxes] = useState(1);
  const [notes, setNotes] = useState('');
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const effectiveFromId =
    fromBranchId || branches.find((b) => b.isHeadOffice)?.id || branches[0]?.id || '';
  const effectiveToId =
    toBranchId || branches.find((b) => !b.isHeadOffice)?.id || branches[1]?.id || '';
  const effectiveProductId = productId || products[0]?.id || '';
  const effectiveInwardProductId = inwardProductId || products[0]?.id || '';

  const availableInSource =
    inventory.find((i) => i.branchId === effectiveFromId && i.productId === effectiveProductId)
      ?.quantityBoxes ?? 0;

  const handleDispatch = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await dispatchStockTransfer({
      fromBranchId: effectiveFromId,
      toBranchId: effectiveToId,
      productId: effectiveProductId,
      quantityBoxes,
      notes,
    });
    setFeedback({ ok: res.ok, text: res.message });
    if (res.ok) setNotes('');
  };

  const handleReceive = async (transferId: string) => {
    const res = await receiveStockTransfer(transferId);
    setFeedback({ ok: res.ok, text: res.message });
  };

  const handleInward = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await addHoStockInward({
      productId: effectiveInwardProductId,
      quantityBoxes: inwardQty,
      notes: inwardNotes,
    });
    setFeedback({ ok: res.ok, text: res.message });
    if (res.ok) setInwardNotes('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold text-stone-900 tracking-tight">
            {isHoAdmin ? 'Inter-Branch Stock Transfer' : 'Incoming Stock Receipts'}
          </h2>
          <p className="text-xs text-stone-500 mt-0.5">
            {isHoAdmin
              ? 'Dispatch stock from Head Office to branches. Receiving branch inventory updates upon confirmation of receipt.'
              : 'Confirm receipt of incoming stock dispatches from Head Office to update your branch inventory.'}
          </p>
        </div>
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

      {isHoAdmin && (
        <>
          {/* Dispatch Form (HO Admin Only) */}
          <form
            onSubmit={handleDispatch}
            className="rounded-2xl border border-[#E5E2DC] bg-white p-5 shadow-[0_1px_2px_rgba(24,34,29,0.04)] space-y-4"
          >
        <h3 className="text-sm font-bold text-stone-900 flex items-center gap-2">
          <Send className="w-4 h-4 text-[#C26A1B]" />
          New Stock Dispatch
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          <div>
            <label className="block text-xs font-medium text-stone-600 mb-1">From Branch</label>
            <select
              value={effectiveFromId}
              onChange={(e) => setFromBranchId(e.target.value)}
              className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm"
            >
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.code} — {b.city}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-stone-600 mb-1">To Branch</label>
            <select
              value={effectiveToId}
              onChange={(e) => setToBranchId(e.target.value)}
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
            <label className="block text-xs font-medium text-stone-600 mb-1">
              Product (Available: <span className="font-mono font-bold">{availableInSource}</span> boxes)
            </label>
            <select
              value={effectiveProductId}
              onChange={(e) => setProductId(e.target.value)}
              className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm"
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.sku})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-stone-600 mb-1">Boxes</label>
            <input
              type="number"
              min={1}
              placeholder="1"
              value={quantityBoxes || ''}
              onChange={(e) =>
                setQuantityBoxes(e.target.value === '' ? 0 : Math.max(1, Number(e.target.value)))
              }
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm font-mono"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <input
            type="text"
            placeholder="Transport / Lorry / Bilty notes (optional)"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="flex-1 min-w-[240px] rounded-lg border border-stone-300 px-3 py-2 text-sm"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-xl bg-[#C26A1B] px-4 py-2 text-sm font-semibold text-white hover:bg-[#A85814] transition cursor-pointer"
          >
            <ArrowRightLeft className="w-4 h-4" />
            Dispatch Stock
          </button>
        </div>
      </form>

      {/* Head Office Stock Inward */}
      <form
        onSubmit={handleInward}
        className="rounded-xl border border-stone-200 bg-stone-50/70 p-4 flex flex-wrap items-end gap-3"
      >
        <div className="flex items-center gap-2 text-xs font-semibold text-stone-800 mr-2 self-center">
          <PackagePlus className="w-4 h-4 text-emerald-700" />
          HO Stock Inward (Purchase):
        </div>
        <select
          value={effectiveInwardProductId}
          onChange={(e) => setInwardProductId(e.target.value)}
          className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs"
        >
          {products.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
        <input
          type="number"
          min={1}
          value={inwardQty}
          onChange={(e) => setInwardQty(Number(e.target.value))}
          className="w-28 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-mono"
        />
        <input
          type="text"
          placeholder="Supplier / Lot notes"
          value={inwardNotes}
          onChange={(e) => setInwardNotes(e.target.value)}
          className="flex-1 min-w-[180px] rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs"
        />
        <button
          type="submit"
          className="rounded-lg bg-emerald-700 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-emerald-800"
        >
          + Add to HO Stock
        </button>
      </form>
        </>
      )}

      {/* Transfer List */}
      <div className="rounded-2xl border border-[#E5E2DC] bg-white shadow-[0_1px_2px_rgba(24,34,29,0.04)] overflow-hidden">
        <div className="border-b border-[#E5E2DC] px-5 py-3.5 flex items-center justify-between">
          <h3 className="text-sm font-bold text-stone-900 flex items-center gap-2">
            <Truck className="w-4 h-4 text-stone-600" />
            Transfer Register
          </h3>
          <span className="text-xs text-stone-500">
            Active branch: <strong>{activeBranch.code}</strong>
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F8F7F4] text-[11px] uppercase tracking-wider text-stone-500 border-b border-[#E5E2DC]">
              <tr>
                <th className="px-4 py-3">Transfer No</th>
                <th className="px-4 py-3">Route</th>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3 text-right">Boxes</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {transfers.map((t) => {
                const from = branches.find((b) => b.id === t.fromBranchId);
                const to = branches.find((b) => b.id === t.toBranchId);
                const prod = products.find((p) => p.id === t.productId);
                return (
                  <tr key={t.id} className="hover:bg-stone-50/70">
                    <td className="px-4 py-3">
                      <div className="font-mono font-semibold text-stone-900">{t.transferNo}</div>
                      {t.notes && <div className="text-xs text-stone-500">{t.notes}</div>}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <span className="font-semibold">{from?.code}</span> →{' '}
                      <span className="font-semibold text-amber-800">{to?.code}</span>
                    </td>
                    <td className="px-4 py-3">{prod?.name}</td>
                    <td className="px-4 py-3 text-right font-mono font-bold tabular-nums">
                      {t.quantityBoxes.toLocaleString('en-IN')}
                    </td>
                    <td className="px-4 py-3">
                      {t.status === 'received' ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-800">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Received
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-800">
                          In Transit
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {t.status === 'dispatched' ? (
                        <button
                          onClick={() => handleReceive(t.id)}
                          className="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-800 transition"
                        >
                          Confirm Receipt (+{t.quantityBoxes})
                        </button>
                      ) : (
                        <span className="text-xs text-stone-400">
                          By {t.receivedBy?.split(' ')[0]}
                        </span>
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
