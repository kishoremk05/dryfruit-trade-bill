import React, { useState } from 'react';
import { BarChart3, Download } from 'lucide-react';
import { useErp } from '../context/ErpContext';

type ReportTab = 'stock' | 'sales' | 'pending' | 'cash' | 'bank' | 'daily';

export const ReportsPage: React.FC = () => {
  const { branches, products, inventory, slips, bills, payments, customers } = useErp();
  const [reportTab, setReportTab] = useState<ReportTab>('stock');
  const [branchFilter, setBranchFilter] = useState<string>('all');

  const downloadCsv = (filename: string, rows: string[][]) => {
    const csv = rows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExport = () => {
    if (reportTab === 'stock') {
      const rows = [['Branch', 'SKU', 'Product', 'Boxes']];
      inventory
        .filter((i) => branchFilter === 'all' || i.branchId === branchFilter)
        .forEach((i) => {
          const b = branches.find((x) => x.id === i.branchId);
          const p = products.find((x) => x.id === i.productId);
          rows.push([b?.code || '', p?.sku || '', p?.name || '', String(i.quantityBoxes)]);
        });
      downloadCsv('stock-report.csv', rows);
    } else if (reportTab === 'pending') {
      const rows = [['Slip No', 'Branch', 'Customer', 'Boxes', 'Amount']];
      slips
        .filter((s) => s.status === 'pending' && (branchFilter === 'all' || s.branchId === branchFilter))
        .forEach((s) => {
          const b = branches.find((x) => x.id === s.branchId);
          const c = customers.find((x) => x.id === s.customerId);
          rows.push([s.slipNo, b?.code || '', c?.name || '', String(s.quantityBoxes), String(s.totalAmount)]);
        });
      downloadCsv('pending-slips-report.csv', rows);
    } else if (reportTab === 'cash' || reportTab === 'bank') {
      const rows = [['Payment No', 'Branch', 'Customer', 'Mode', 'Reference', 'Amount', 'Date']];
      payments
        .filter(
          (p) =>
            (reportTab === 'cash' ? p.paymentMode === 'cash' : p.paymentMode !== 'cash') &&
            (branchFilter === 'all' || p.branchId === branchFilter)
        )
        .forEach((p) => {
          const br = branches.find((x) => x.id === p.branchId);
          const c = customers.find((x) => x.id === p.customerId);
          rows.push([
            p.paymentNo,
            br?.code || '',
            c?.name || '',
            p.paymentMode,
            p.referenceNo || '',
            String(p.amount),
            p.receivedAt.slice(0, 10),
          ]);
        });
      downloadCsv(`${reportTab}-report.csv`, rows);
    } else if (reportTab === 'daily') {
      const rows = [['Date', 'Type', 'Ref No', 'Branch', 'Customer', 'Amount']];
      bills
        .filter((b) => branchFilter === 'all' || b.branchId === branchFilter)
        .forEach((b) => {
          const br = branches.find((x) => x.id === b.branchId);
          const c = customers.find((x) => x.id === b.customerId);
          rows.push([
            b.createdAt.slice(0, 10),
            b.billType,
            b.billNo,
            br?.code || '',
            c?.name || '',
            String(b.totalAmount),
          ]);
        });
      payments
        .filter((p) => branchFilter === 'all' || p.branchId === branchFilter)
        .forEach((p) => {
          const br = branches.find((x) => x.id === p.branchId);
          const c = customers.find((x) => x.id === p.customerId);
          rows.push([
            p.receivedAt.slice(0, 10),
            `payment (${p.paymentMode})`,
            p.paymentNo,
            br?.code || '',
            c?.name || '',
            String(p.amount),
          ]);
        });
      downloadCsv('daily-report.csv', rows);
    } else {
      const rows = [['Bill No', 'Branch', 'Customer', 'Total', 'Paid', 'Status']];
      bills
        .filter((b) => branchFilter === 'all' || b.branchId === branchFilter)
        .forEach((b) => {
          const br = branches.find((x) => x.id === b.branchId);
          const c = customers.find((x) => x.id === b.customerId);
          rows.push([b.billNo, br?.code || '', c?.name || '', String(b.totalAmount), String(b.paidAmount), b.status]);
        });
      downloadCsv(`${reportTab}-report.csv`, rows);
    }
  };

  const handleExportGstr1 = () => {
    const taxInvoices = bills
      .filter((b) => b.billType === 'tax_invoice' && (branchFilter === 'all' || b.branchId === branchFilter))
      .map((b) => {
        const c = customers.find((x) => x.id === b.customerId);
        return {
          inum: b.billNo,
          idt: b.createdAt.slice(0, 10),
          ctin: c?.gstin || 'UNREGISTERED',
          val: b.totalAmount,
          txval: b.subtotal,
          igst: 0,
          cgst: Math.round(b.gstAmount / 2),
          sgst: Math.round(b.gstAmount / 2),
          ewb: b.eWayBillNo || null,
        };
      });
    const blob = new Blob([JSON.stringify({ version: 'GSTR1-1.0', b2b: taxInvoices }, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'gstr1-export.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const tabs: { id: ReportTab; label: string }[] = [
    { id: 'stock', label: 'Stock Report' },
    { id: 'sales', label: 'Sales Report' },
    { id: 'pending', label: 'Pending Slip Report' },
    { id: 'cash', label: 'Cash Collection' },
    { id: 'bank', label: 'Bank Collection' },
    { id: 'daily', label: 'Daily Transactions' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-stone-900 flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-amber-700" />
            Head Office Centralized Reports
          </h2>
          <p className="text-xs text-stone-500">
            1-click consolidated or branch-wise reports across Kanpur, Gorakhpur, Delhi & Banaras.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={branchFilter}
            onChange={(e) => setBranchFilter(e.target.value)}
            className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs"
          >
            <option value="all">Consolidated (All Branches)</option>
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.code} — {b.city}
              </option>
            ))}
          </select>
          <button
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-stone-800"
          >
            <Download className="w-3.5 h-3.5" /> Export CSV
          </button>
          <button
            onClick={handleExportGstr1}
            className="inline-flex items-center gap-1.5 rounded-lg bg-amber-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-amber-800"
          >
            <Download className="w-3.5 h-3.5" /> GSTR-1 JSON
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-stone-200 pb-3">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setReportTab(t.id)}
            className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
              reportTab === t.id
                ? 'bg-[#C26A1B] text-white shadow-xs'
                : 'bg-white border border-[#E5E2DC] text-stone-700 hover:bg-stone-50'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="rounded-2xl border border-[#E5E2DC] bg-white shadow-[0_1px_2px_rgba(24,34,29,0.04)] overflow-hidden">
        {reportTab === 'stock' && (
          <table className="w-full text-left text-sm">
            <thead className="bg-stone-50 text-xs uppercase text-stone-500 border-b border-stone-200">
              <tr>
                <th className="px-4 py-3">Branch</th>
                <th className="px-4 py-3">SKU</th>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3 text-right">Boxes Available</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {inventory
                .filter((i) => branchFilter === 'all' || i.branchId === branchFilter)
                .map((i, idx) => {
                  const b = branches.find((x) => x.id === i.branchId);
                  const p = products.find((x) => x.id === i.productId);
                  return (
                    <tr key={idx}>
                      <td className="px-4 py-2.5 text-xs font-semibold">{b?.name}</td>
                      <td className="px-4 py-2.5 font-mono text-xs">{p?.sku}</td>
                      <td className="px-4 py-2.5 text-xs">{p?.name}</td>
                      <td className="px-4 py-2.5 text-right font-mono font-bold">
                        {i.quantityBoxes.toLocaleString('en-IN')}
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        )}

        {(reportTab === 'sales' || reportTab === 'daily') && (
          <table className="w-full text-left text-sm">
            <thead className="bg-stone-50 text-xs uppercase text-stone-500 border-b border-stone-200">
              <tr>
                <th className="px-4 py-3">Bill No</th>
                <th className="px-4 py-3">Branch</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3 text-right">Amount</th>
                <th className="px-4 py-3 text-right">Paid</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {bills
                .filter((b) => branchFilter === 'all' || b.branchId === branchFilter)
                .map((b) => {
                  const br = branches.find((x) => x.id === b.branchId);
                  const c = customers.find((x) => x.id === b.customerId);
                  return (
                    <tr key={b.id}>
                      <td className="px-4 py-2.5 font-mono text-xs font-semibold">{b.billNo}</td>
                      <td className="px-4 py-2.5 text-xs">{br?.code}</td>
                      <td className="px-4 py-2.5 text-xs">{c?.name}</td>
                      <td className="px-4 py-2.5 text-right font-mono">
                        ₹{b.totalAmount.toLocaleString('en-IN')}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono text-emerald-700">
                        ₹{b.paidAmount.toLocaleString('en-IN')}
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        )}

        {reportTab === 'pending' && (
          <table className="w-full text-left text-sm">
            <thead className="bg-stone-50 text-xs uppercase text-stone-500 border-b border-stone-200">
              <tr>
                <th className="px-4 py-3">Slip No</th>
                <th className="px-4 py-3">Branch</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3 text-right">Boxes</th>
                <th className="px-4 py-3 text-right">Pending Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {slips
                .filter(
                  (s) =>
                    s.status === 'pending' &&
                    (branchFilter === 'all' || s.branchId === branchFilter)
                )
                .map((s) => {
                  const br = branches.find((x) => x.id === s.branchId);
                  const c = customers.find((x) => x.id === s.customerId);
                  return (
                    <tr key={s.id}>
                      <td className="px-4 py-2.5 font-mono text-xs font-semibold">{s.slipNo}</td>
                      <td className="px-4 py-2.5 text-xs">{br?.code}</td>
                      <td className="px-4 py-2.5 text-xs">{c?.name}</td>
                      <td className="px-4 py-2.5 text-right font-mono">{s.quantityBoxes}</td>
                      <td className="px-4 py-2.5 text-right font-mono font-bold text-amber-700">
                        ₹{s.totalAmount.toLocaleString('en-IN')}
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        )}

        {(reportTab === 'cash' || reportTab === 'bank') && (
          <table className="w-full text-left text-sm">
            <thead className="bg-stone-50 text-xs uppercase text-stone-500 border-b border-stone-200">
              <tr>
                <th className="px-4 py-3">Payment No</th>
                <th className="px-4 py-3">Branch</th>
                <th className="px-4 py-3">Mode</th>
                <th className="px-4 py-3">Reference</th>
                <th className="px-4 py-3 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {payments
                .filter(
                  (p) =>
                    (reportTab === 'cash'
                      ? p.paymentMode === 'cash'
                      : p.paymentMode !== 'cash') &&
                    (branchFilter === 'all' || p.branchId === branchFilter)
                )
                .map((p) => {
                  const br = branches.find((x) => x.id === p.branchId);
                  return (
                    <tr key={p.id}>
                      <td className="px-4 py-2.5 font-mono text-xs font-semibold">{p.paymentNo}</td>
                      <td className="px-4 py-2.5 text-xs">{br?.code}</td>
                      <td className="px-4 py-2.5 text-xs uppercase">{p.paymentMode}</td>
                      <td className="px-4 py-2.5 font-mono text-xs">{p.referenceNo || '—'}</td>
                      <td className="px-4 py-2.5 text-right font-mono font-bold text-emerald-700">
                        ₹{p.amount.toLocaleString('en-IN')}
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};
