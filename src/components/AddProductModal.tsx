import React, { useState } from 'react';
import { PackagePlus, X } from 'lucide-react';
import { useErp } from '../context/ErpContext';

interface AddProductModalProps {
  open: boolean;
  onClose: () => void;
  onCreated?: (message: string) => void;
}

export const AddProductModal: React.FC<AddProductModalProps> = ({ open, onClose, onCreated }) => {
  const { addProduct } = useErp();

  const [sku, setSku] = useState('');
  const [name, setName] = useState('');
  const [grade, setGrade] = useState('A');
  const [weightPerBoxKg, setWeightPerBoxKg] = useState(10);
  const [defaultRatePerBox, setDefaultRatePerBox] = useState(3500);
  const [hsnCode, setHsnCode] = useState('08062010');
  const [gstRate, setGstRate] = useState(5);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    const res = await addProduct({
      sku: sku.trim().toUpperCase(),
      name: name.trim(),
      grade: grade.trim() || 'A',
      weightPerBoxKg: Number(weightPerBoxKg) || 10,
      defaultRatePerBox: Number(defaultRatePerBox) || 0,
      hsnCode: hsnCode.trim() || '08062010',
      gstRate: Number(gstRate) || 5,
    });
    setSubmitting(false);

    if (!res.ok) {
      setError(res.message);
      return;
    }

    setSku('');
    setName('');
    setGrade('A');
    setWeightPerBoxKg(10);
    setDefaultRatePerBox(3500);
    onCreated?.(res.message);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-2xl border border-[#E5E2DC] bg-white p-5 shadow-xl space-y-4"
      >
        <div className="flex items-center justify-between border-b border-stone-100 pb-3">
          <h3 className="text-sm font-bold text-stone-900 flex items-center gap-2">
            <PackagePlus className="w-4 h-4 text-[#C26A1B]" />
            Add New Product (SKU)
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-stone-400 hover:bg-stone-100 hover:text-stone-700 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {error && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800">
            {error}
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-stone-600 mb-1">SKU Code *</label>
            <input
              type="text"
              required
              placeholder="e.g. PMP-SED-A"
              value={sku}
              onChange={(e) => setSku(e.target.value)}
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm font-mono uppercase"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-stone-600 mb-1">Grade</label>
            <input
              type="text"
              placeholder="e.g. A+"
              value={grade}
              onChange={(e) => setGrade(e.target.value)}
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-stone-600 mb-1">Product Name *</label>
          <input
            type="text"
            required
            placeholder="e.g. Pumpkin Seeds (Roasted)"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-stone-600 mb-1">Box Weight (kg) *</label>
            <input
              type="number"
              min={1}
              step="0.1"
              required
              value={weightPerBoxKg || ''}
              onChange={(e) => setWeightPerBoxKg(Number(e.target.value))}
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-stone-600 mb-1">Default Rate / Box (₹) *</label>
            <input
              type="number"
              min={1}
              required
              value={defaultRatePerBox || ''}
              onChange={(e) => setDefaultRatePerBox(Number(e.target.value))}
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm font-mono"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-stone-600 mb-1">HSN Code</label>
            <input
              type="text"
              value={hsnCode}
              onChange={(e) => setHsnCode(e.target.value)}
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-stone-600 mb-1">GST %</label>
            <input
              type="number"
              min={0}
              max={28}
              value={gstRate}
              onChange={(e) => setGstRate(Number(e.target.value))}
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm font-mono"
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-stone-300 px-4 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-xl bg-[#C26A1B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#A85814] disabled:opacity-60 cursor-pointer"
          >
            {submitting ? 'Saving...' : 'Save Product'}
          </button>
        </div>
      </form>
    </div>
  );
};
