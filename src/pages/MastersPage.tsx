import React, { useState } from 'react';
import { Building2, PackagePlus, UserPlus } from 'lucide-react';
import { useErp } from '../context/ErpContext';

export const MastersPage: React.FC = () => {
  const {
    branches,
    products,
    customers,
    activeUser,
    addBranch,
    addProduct,
    updateProduct,
    addCustomer,
    updateCustomer,
  } = useErp();
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  // Branch form (Admin)
  const [bCode, setBCode] = useState('');
  const [bName, setBName] = useState('');
  const [bCity, setBCity] = useState('');
  const [bGstin, setBGstin] = useState('');

  // Product form
  const [sku, setSku] = useState('');
  const [pName, setPName] = useState('');
  const [grade, setGrade] = useState('A');
  const [weight, setWeight] = useState(15);
  const [rate, setRate] = useState(4000);
  const [editingProductId, setEditingProductId] = useState<string | null>(null);

  // Customer form
  const [cBranchId, setCBranchId] = useState('');
  const [cName, setCName] = useState('');
  const [cPhone, setCPhone] = useState('');
  const [cGstin, setCGstin] = useState('');
  const [cCity, setCCity] = useState('Gorakhpur');
  const [cCreditDays, setCCreditDays] = useState(15);
  const [cInterest, setCInterest] = useState(18);
  const [editingCustomerId, setEditingCustomerId] = useState<string | null>(null);

  const effectiveCBranchId = cBranchId || branches.find((b) => !b.isHeadOffice)?.id || branches[0]?.id || '';

  if (!activeUser.permissions.admin) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm font-medium text-rose-800">
        Access restricted: Only Head Office Administrators can manage branches, product SKUs, and customer masters.
      </div>
    );
  }

  const handleAddBranch = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await addBranch({
      code: bCode,
      name: bName,
      city: bCity,
      gstin: bGstin,
    });
    setFeedback({ ok: res.ok, text: res.message });
    if (res.ok) {
      setBCode('');
      setBName('');
      setBCity('');
      setBGstin('');
    }
  };

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = editingProductId
      ? await updateProduct(editingProductId, {
          name: pName.trim(),
          grade,
          weightPerBoxKg: weight,
          defaultRatePerBox: rate,
        })
      : await addProduct({
          sku: sku.trim().toUpperCase(),
          name: pName.trim(),
          grade,
          weightPerBoxKg: weight,
          hsnCode: '08062010',
          gstRate: 5,
          defaultRatePerBox: rate,
        });
    setFeedback({ ok: res.ok, text: res.message });
    if (res.ok) {
      setEditingProductId(null);
      setSku('');
      setPName('');
    }
  };

  const handleAddCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = editingCustomerId
      ? await updateCustomer(editingCustomerId, {
          name: cName.trim(),
          phone: cPhone.trim(),
          gstin: cGstin.trim().toUpperCase(),
          city: cCity.trim(),
          creditDays: cCreditDays,
          interestRatePa: cInterest,
        })
      : await addCustomer({
          branchId: effectiveCBranchId,
          name: cName.trim(),
          phone: cPhone.trim(),
          gstin: cGstin.trim().toUpperCase(),
          city: cCity.trim(),
          creditDays: cCreditDays,
          interestRatePa: cInterest,
          creditLimit: 500000,
        });
    setFeedback({ ok: res.ok, text: res.message });
    if (res.ok) {
      setEditingCustomerId(null);
      setCName('');
      setCPhone('');
      setCGstin('');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-stone-900">
          Master Data: Raisin SKUs & Customer Credit Profiles
        </h2>
        <p className="text-xs text-stone-500">
          Manage dryfruit varieties, box weights, HSN/GST rates, and customer-specific credit days
          and overdue interest rates.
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

      {activeUser.permissions.admin && (
        <form
          onSubmit={handleAddBranch}
          className="rounded-2xl border border-[#E5E2DC] bg-white p-5 shadow-[0_1px_2px_rgba(24,34,29,0.04)] space-y-3"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-stone-900 flex items-center gap-2">
              <Building2 className="w-4 h-4 text-[#C26A1B]" /> Add New Branch Location (Admin)
            </h3>
            <span className="text-xs text-stone-500">
              {branches.length} active location(s)
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <input
              type="text"
              placeholder="Code (e.g. LKO)"
              maxLength={6}
              value={bCode}
              onChange={(e) => setBCode(e.target.value)}
              className="rounded-xl border border-stone-300 px-3 py-2 text-xs font-mono uppercase"
            />
            <input
              type="text"
              placeholder="Branch Name (e.g. Lucknow Branch)"
              value={bName}
              onChange={(e) => setBName(e.target.value)}
              className="lg:col-span-2 rounded-xl border border-stone-300 px-3 py-2 text-xs"
            />
            <input
              type="text"
              placeholder="City (e.g. Lucknow)"
              value={bCity}
              onChange={(e) => setBCity(e.target.value)}
              className="rounded-xl border border-stone-300 px-3 py-2 text-xs"
            />
            <input
              type="text"
              placeholder="GSTIN (Optional)"
              value={bGstin}
              onChange={(e) => setBGstin(e.target.value)}
              className="rounded-xl border border-stone-300 px-3 py-2 text-xs font-mono uppercase"
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="flex flex-wrap gap-1.5">
              {branches.map((b) => (
                <span
                  key={b.id}
                  className="rounded-lg bg-[#F8F7F4] border border-[#E5E2DC] px-2 py-0.5 text-[11px] font-mono text-stone-700"
                >
                  {b.code} · {b.city}
                </span>
              ))}
            </div>
            <button
              type="submit"
              className="rounded-xl bg-[#18221D] px-4 py-2 text-xs font-semibold text-white hover:bg-stone-800 cursor-pointer"
            >
              + Add Branch
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Add Product */}
        <form
          onSubmit={handleAddProduct}
          className="rounded-2xl border border-[#E5E2DC] bg-white p-5 shadow-[0_1px_2px_rgba(24,34,29,0.04)] space-y-3"
        >
          <h3 className="text-sm font-semibold text-stone-900 flex items-center gap-2">
            <PackagePlus className="w-4 h-4 text-amber-700" /> Add Raisin / Dryfruit SKU
          </h3>
          <div className="grid grid-cols-2 gap-3">
            <input
              type="text"
              placeholder="SKU (e.g. KSM-ZAF-A)"
              value={sku}
              onChange={(e) => setSku(e.target.value)}
              className="rounded-lg border border-stone-300 px-3 py-2 text-xs font-mono"
            />
            <input
              type="text"
              placeholder="Grade (e.g. A+)"
              value={grade}
              onChange={(e) => setGrade(e.target.value)}
              className="rounded-lg border border-stone-300 px-3 py-2 text-xs"
            />
          </div>
          <input
            type="text"
            placeholder="Product Name (e.g. Nashik Black Raisin)"
            value={pName}
            onChange={(e) => setPName(e.target.value)}
            className="w-full rounded-lg border border-stone-300 px-3 py-2 text-xs"
          />
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] text-stone-500 mb-1">Box Weight (kg)</label>
              <input
                type="number"
                value={weight}
                onChange={(e) => setWeight(Number(e.target.value))}
                className="w-full rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-mono"
              />
            </div>
            <div>
              <label className="block text-[11px] text-stone-500 mb-1">Default Rate / Box (₹)</label>
              <input
                type="number"
                value={rate}
                onChange={(e) => setRate(Number(e.target.value))}
                className="w-full rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-mono"
              />
            </div>
          </div>
          <button
            type="submit"
            className="w-full rounded-lg bg-amber-700 py-2 text-xs font-medium text-white hover:bg-amber-800"
          >
            {editingProductId ? 'Update Product SKU' : 'Add Product SKU'}
          </button>
        </form>

        {/* Add Customer */}
        <form
          onSubmit={handleAddCustomer}
          className="rounded-2xl border border-[#E5E2DC] bg-white p-5 shadow-[0_1px_2px_rgba(24,34,29,0.04)] space-y-3"
        >
          <h3 className="text-sm font-semibold text-stone-900 flex items-center gap-2">
            <UserPlus className="w-4 h-4 text-emerald-700" /> Add Customer & Credit Terms
          </h3>
          <div className="grid grid-cols-2 gap-3">
            <select
              value={effectiveCBranchId}
              onChange={(e) => setCBranchId(e.target.value)}
              className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs"
            >
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.code} — {b.city}
                </option>
              ))}
            </select>
            <input
              type="text"
              placeholder="City"
              value={cCity}
              onChange={(e) => setCCity(e.target.value)}
              className="rounded-lg border border-stone-300 px-3 py-2 text-xs"
            />
          </div>
          <input
            type="text"
            placeholder="Party / Firm Name"
            value={cName}
            onChange={(e) => setCName(e.target.value)}
            className="w-full rounded-lg border border-stone-300 px-3 py-2 text-xs"
          />
          <div className="grid grid-cols-2 gap-3">
            <input
              type="text"
              placeholder="Phone"
              value={cPhone}
              onChange={(e) => setCPhone(e.target.value)}
              className="rounded-lg border border-stone-300 px-3 py-2 text-xs font-mono"
            />
            <input
              type="text"
              placeholder="GSTIN (Optional)"
              value={cGstin}
              onChange={(e) => setCGstin(e.target.value)}
              className="rounded-lg border border-stone-300 px-3 py-2 text-xs font-mono"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] text-stone-500 mb-1">Credit Days</label>
              <input
                type="number"
                value={cCreditDays}
                onChange={(e) => setCCreditDays(Number(e.target.value))}
                className="w-full rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-mono"
              />
            </div>
            <div>
              <label className="block text-[11px] text-stone-500 mb-1">Overdue Interest (% p.a.)</label>
              <input
                type="number"
                value={cInterest}
                onChange={(e) => setCInterest(Number(e.target.value))}
                className="w-full rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-mono"
              />
            </div>
          </div>
          <button
            type="submit"
            className="w-full rounded-lg bg-emerald-700 py-2 text-xs font-medium text-white hover:bg-emerald-800"
          >
            {editingCustomerId ? 'Update Customer' : 'Add Customer'}
          </button>
        </form>
      </div>

      {/* Tables */}
      {activeUser.permissions.admin && (
        <form
          onSubmit={handleAddBranch}
          className="rounded-2xl border border-[#E5E2DC] bg-white p-5 shadow-[0_1px_2px_rgba(24,34,29,0.04)] space-y-3"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-stone-900 flex items-center gap-2">
              <Building2 className="w-4 h-4 text-[#C26A1B]" /> Add New Branch Location (Admin)
            </h3>
            <span className="text-xs text-stone-500">
              {branches.length} active location(s)
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <input
              type="text"
              placeholder="Code (e.g. LKO)"
              maxLength={6}
              value={bCode}
              onChange={(e) => setBCode(e.target.value)}
              className="rounded-xl border border-stone-300 px-3 py-2 text-xs font-mono uppercase"
            />
            <input
              type="text"
              placeholder="Branch Name (e.g. Lucknow Branch)"
              value={bName}
              onChange={(e) => setBName(e.target.value)}
              className="lg:col-span-2 rounded-xl border border-stone-300 px-3 py-2 text-xs"
            />
            <input
              type="text"
              placeholder="City (e.g. Lucknow)"
              value={bCity}
              onChange={(e) => setBCity(e.target.value)}
              className="rounded-xl border border-stone-300 px-3 py-2 text-xs"
            />
            <input
              type="text"
              placeholder="GSTIN (Optional)"
              value={bGstin}
              onChange={(e) => setBGstin(e.target.value)}
              className="rounded-xl border border-stone-300 px-3 py-2 text-xs font-mono uppercase"
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="flex flex-wrap gap-1.5">
              {branches.map((b) => (
                <span
                  key={b.id}
                  className="rounded-lg bg-[#F8F7F4] border border-[#E5E2DC] px-2 py-0.5 text-[11px] font-mono text-stone-700"
                >
                  {b.code} · {b.city}
                </span>
              ))}
            </div>
            <button
              type="submit"
              className="rounded-xl bg-[#18221D] px-4 py-2 text-xs font-semibold text-white hover:bg-stone-800 cursor-pointer"
            >
              + Add Branch
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-[#E5E2DC] bg-white shadow-[0_1px_2px_rgba(24,34,29,0.04)] overflow-hidden">
          <div className="border-b border-[#E5E2DC] px-4 py-3 text-xs font-bold text-stone-900">
            Active Raisin & Dryfruit SKUs ({products.length})
          </div>
          <div className="divide-y divide-stone-100">
            {products.map((p) => (
              <div key={p.id} className="px-4 py-2.5 flex items-center justify-between text-xs">
                <div>
                  <div className="font-medium text-stone-900">{p.name}</div>
                  <div className="font-mono text-[11px] text-stone-500">
                    {p.sku} · HSN {p.hsnCode} · {p.weightPerBoxKg}kg
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="font-mono font-bold">₹{p.defaultRatePerBox.toLocaleString('en-IN')}</div>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingProductId(p.id);
                      setSku(p.sku);
                      setPName(p.name);
                      setGrade(p.grade);
                      setWeight(p.weightPerBoxKg);
                      setRate(p.defaultRatePerBox);
                    }}
                    className="text-[11px] font-semibold text-[#C26A1B] hover:underline"
                  >
                    Edit
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-[#E5E2DC] bg-white shadow-[0_1px_2px_rgba(24,34,29,0.04)] overflow-hidden">
          <div className="border-b border-[#E5E2DC] px-4 py-3 text-xs font-bold text-stone-900">
            Registered Customers ({customers.length})
          </div>
          <div className="divide-y divide-stone-100">
            {customers.map((c) => {
              const br = branches.find((b) => b.id === c.branchId);
              return (
                <div key={c.id} className="px-4 py-2.5 flex items-center justify-between text-xs">
                  <div>
                    <div className="font-medium text-stone-900">{c.name}</div>
                    <div className="text-[11px] text-stone-500">
                      {br?.code} · {c.city} · {c.gstin || 'Unregistered'}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-right font-mono text-[11px]">
                      <div className="font-semibold text-amber-800">{c.creditDays}d credit</div>
                      <div className="text-stone-500">{c.interestRatePa}% p.a.</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingCustomerId(c.id);
                        setCBranchId(c.branchId);
                        setCName(c.name);
                        setCPhone(c.phone);
                        setCGstin(c.gstin);
                        setCCity(c.city);
                        setCCreditDays(c.creditDays);
                        setCInterest(c.interestRatePa);
                      }}
                      className="text-[11px] font-semibold text-emerald-700 hover:underline"
                    >
                      Edit
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
