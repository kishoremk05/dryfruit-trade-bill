import React, { useState } from 'react';
import { UserPlus, X } from 'lucide-react';
import { useErp } from '../context/ErpContext';

interface AddCustomerModalProps {
  open: boolean;
  onClose: () => void;
  onCreated?: (message: string) => void;
}

export const AddCustomerModal: React.FC<AddCustomerModalProps> = ({ open, onClose, onCreated }) => {
  const { branches, activeBranch, addCustomer } = useErp();

  const defaultBranchId =
    activeBranch.isHeadOffice
      ? branches.find((b) => !b.isHeadOffice)?.id || activeBranch.id
      : activeBranch.id;

  const [branchId, setBranchId] = useState(defaultBranchId);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [gstin, setGstin] = useState('');
  const [creditDays, setCreditDays] = useState(15);
  const [interestRatePa, setInterestRatePa] = useState(18);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!open) return null;

  const effectiveBranchId = branchId || defaultBranchId;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    const selectedBranch = branches.find((b) => b.id === effectiveBranchId);
    const res = await addCustomer({
      branchId: effectiveBranchId,
      name: name.trim(),
      phone: phone.trim(),
      gstin: gstin.trim().toUpperCase(),
      city: selectedBranch?.city || activeBranch.city || '',
      creditDays: Number(creditDays) || 15,
      interestRatePa: Number(interestRatePa) || 18,
      creditLimit: 500000,
    });
    setSubmitting(false);

    if (!res.ok) {
      setError(res.message);
      return;
    }

    setName('');
    setPhone('');
    setGstin('');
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
            <UserPlus className="w-4 h-4 text-[#C26A1B]" />
            Add New Customer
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

        <div>
          <label className="block text-xs font-medium text-stone-600 mb-1">Party / Firm Name *</label>
          <input
            type="text"
            required
            placeholder="e.g. Shree Ganesh Dryfruit Traders"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-stone-600 mb-1">Phone</label>
            <input
              type="text"
              placeholder="e.g. 9839011223"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-stone-600 mb-1">GSTIN (Optional)</label>
            <input
              type="text"
              placeholder="09AAACS1234F1Z5"
              value={gstin}
              onChange={(e) => setGstin(e.target.value)}
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm font-mono uppercase"
            />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-medium text-stone-600 mb-1">Branch</label>
            <select
              value={effectiveBranchId}
              onChange={(e) => setBranchId(e.target.value)}
              disabled={!activeBranch.isHeadOffice}
              className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-2 text-xs disabled:bg-stone-100"
            >
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.code} — {b.city}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-stone-600 mb-1">Credit Days</label>
            <input
              type="number"
              min={0}
              value={creditDays}
              onChange={(e) => setCreditDays(Number(e.target.value))}
              className="w-full rounded-lg border border-stone-300 px-2.5 py-2 text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-stone-600 mb-1">Interest % p.a.</label>
            <input
              type="number"
              min={0}
              value={interestRatePa}
              onChange={(e) => setInterestRatePa(Number(e.target.value))}
              className="w-full rounded-lg border border-stone-300 px-2.5 py-2 text-sm font-mono"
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
            {submitting ? 'Saving...' : 'Save Customer'}
          </button>
        </div>
      </form>
    </div>
  );
};
