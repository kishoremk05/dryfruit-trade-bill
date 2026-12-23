import React, { useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRightLeft,
  Banknote,
  Boxes,
  Landmark,
  MapPin,
  Monitor,
  ReceiptText,
} from 'lucide-react';
import { useErp } from '../context/ErpContext';

export const AdminMonitorPage: React.FC = () => {
  const {
    branches,
    products,
    inventory,
    transfers,
    slips,
    bills,
    payments,
    auditLogs,
    users,
  } = useErp();

  const [selectedBranchId, setSelectedBranchId] = useState<string>('all');

  const filteredLogs =
    selectedBranchId === 'all'
      ? auditLogs
      : auditLogs.filter((l) => {
          const br = branches.find((b) => b.id === selectedBranchId);
          return l.branchCode === br?.code;
        });

  const pendingTransfersCount = transfers.filter((t) => t.status === 'dispatched').length;
  const offlineQueuedSlips = slips.filter((s) => !s.synced).length;
  const overdueBillsCount = bills.filter(
    (b) => b.totalAmount > b.paidAmount && new Date(b.dueDate).getTime() < Date.now()
  ).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-stone-900 flex items-center gap-2 tracking-tight">
            <Monitor className="w-5 h-5 text-[#C26A1B]" />
            Head Office Live Monitor
          </h2>
          <p className="text-xs text-stone-500 mt-0.5">
            Real-time command center monitoring all branches (HO, Kanpur, Gorakhpur, Delhi,
            Banaras), stock levels, slips, collections, and staff activity.
          </p>
        </div>

        <select
          value={selectedBranchId}
          onChange={(e) => setSelectedBranchId(e.target.value)}
          className="rounded-xl border border-[#E5E2DC] bg-white px-3 py-2 text-xs font-semibold text-stone-800"
        >
          <option value="all">All Locations (Consolidated)</option>
          {branches.map((b) => (
            <option key={b.id} value={b.id}>
              {b.code} — {b.name}
            </option>
          ))}
        </select>
      </div>

      {/* System Health / Alert Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-2xl border border-[#E5E2DC] bg-white p-4 flex items-center justify-between">
          <div>
            <div className="text-xs text-stone-500 font-medium">In-Transit Dispatches</div>
            <div className="font-mono text-xl font-bold text-stone-900 mt-1">
              {pendingTransfersCount}
            </div>
          </div>
          <span className="rounded-xl bg-amber-50 p-2.5 text-amber-700">
            <ArrowRightLeft className="w-5 h-5" />
          </span>
        </div>

        <div className="rounded-2xl border border-[#E5E2DC] bg-white p-4 flex items-center justify-between">
          <div>
            <div className="text-xs text-stone-500 font-medium">Overdue Credit Bills</div>
            <div className="font-mono text-xl font-bold text-rose-700 mt-1">
              {overdueBillsCount}
            </div>
          </div>
          <span className="rounded-xl bg-rose-50 p-2.5 text-rose-700">
            <AlertTriangle className="w-5 h-5" />
          </span>
        </div>

        <div className="rounded-2xl border border-[#E5E2DC] bg-white p-4 flex items-center justify-between">
          <div>
            <div className="text-xs text-stone-500 font-medium">Pending Offline Slips</div>
            <div className="font-mono text-xl font-bold text-stone-900 mt-1">
              {offlineQueuedSlips}
            </div>
          </div>
          <span className="rounded-xl bg-sky-50 p-2.5 text-sky-700">
            <ReceiptText className="w-5 h-5" />
          </span>
        </div>
      </div>

      {/* Branch-by-Branch Live Monitor Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {branches
          .filter((b) => selectedBranchId === 'all' || b.id === selectedBranchId)
          .map((b) => {
            const brBoxes = inventory
              .filter((i) => i.branchId === b.id)
              .reduce((sum, i) => sum + i.quantityBoxes, 0);
            const brPendingSlips = slips.filter(
              (s) => s.branchId === b.id && s.status === 'pending'
            );
            const brPendingAmt = brPendingSlips.reduce((sum, s) => sum + s.totalAmount, 0);
            const brCash = payments
              .filter((p) => p.branchId === b.id && p.paymentMode === 'cash')
              .reduce((sum, p) => sum + p.amount, 0);
            const brBank = payments
              .filter((p) => p.branchId === b.id && p.paymentMode !== 'cash')
              .reduce((sum, p) => sum + p.amount, 0);
            const brManager = users.find((u) => u.branchId === b.id);

            return (
              <div
                key={b.id}
                className="rounded-2xl border border-[#E5E2DC] bg-white p-5 shadow-[0_1px_2px_rgba(24,34,29,0.04)] space-y-4"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#C26A1B]" />
                      <span className="font-bold text-sm text-stone-900">{b.name}</span>
                    </div>
                    <div className="text-[11px] text-stone-500 mt-0.5">
                      {b.code} · {b.city} · Staff: {brManager?.name.split('(')[0].trim() || 'Assigned'}
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    Active
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  <div className="rounded-xl bg-[#F8F7F4] p-3">
                    <div className="flex items-center gap-1 text-stone-500 text-[11px]">
                      <Boxes className="w-3.5 h-3.5 text-emerald-700" /> Live Stock
                    </div>
                    <div className="font-mono font-bold text-base text-stone-900 mt-1">
                      {brBoxes.toLocaleString('en-IN')}{' '}
                      <span className="text-[10px] font-sans font-normal text-stone-500">boxes</span>
                    </div>
                  </div>

                  <div className="rounded-xl bg-[#F8F7F4] p-3">
                    <div className="flex items-center gap-1 text-stone-500 text-[11px]">
                      <ReceiptText className="w-3.5 h-3.5 text-amber-700" /> Pending Slips
                    </div>
                    <div className="font-mono font-bold text-base text-amber-800 mt-1">
                      ₹{brPendingAmt.toLocaleString('en-IN')}
                    </div>
                  </div>

                  <div className="rounded-xl bg-[#F8F7F4] p-3">
                    <div className="flex items-center gap-1 text-stone-500 text-[11px]">
                      <Banknote className="w-3.5 h-3.5 text-emerald-700" /> Cash
                    </div>
                    <div className="font-mono font-semibold text-sm text-stone-900 mt-1">
                      ₹{brCash.toLocaleString('en-IN')}
                    </div>
                  </div>

                  <div className="rounded-xl bg-[#F8F7F4] p-3">
                    <div className="flex items-center gap-1 text-stone-500 text-[11px]">
                      <Landmark className="w-3.5 h-3.5 text-sky-700" /> Bank / UPI
                    </div>
                    <div className="font-mono font-semibold text-sm text-stone-900 mt-1">
                      ₹{brBank.toLocaleString('en-IN')}
                    </div>
                  </div>
                </div>

                {/* Top SKUs at this branch */}
                <div className="border-t border-stone-100 pt-2.5 space-y-1">
                  {products.map((p) => {
                    const q =
                      inventory.find((i) => i.branchId === b.id && i.productId === p.id)
                        ?.quantityBoxes ?? 0;
                    if (q === 0) return null;
                    return (
                      <div key={p.id} className="flex justify-between text-[11px] text-stone-600">
                        <span className="truncate pr-2">{p.name}</span>
                        <span className="font-mono font-semibold text-stone-900">
                          {q.toLocaleString('en-IN')}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
      </div>

      {/* Live Transaction & Activity Stream */}
      <div className="rounded-2xl border border-[#E5E2DC] bg-white shadow-[0_1px_2px_rgba(24,34,29,0.04)] overflow-hidden">
        <div className="border-b border-[#E5E2DC] px-5 py-3.5 flex items-center justify-between">
          <h3 className="text-sm font-bold text-stone-900 flex items-center gap-2">
            <Activity className="w-4 h-4 text-[#C26A1B]" />
            Live Branch Activity Stream ({filteredLogs.length} events)
          </h3>
        </div>
        <div className="divide-y divide-stone-100 max-h-80 overflow-y-auto">
          {filteredLogs.map((log) => (
            <div key={log.id} className="px-5 py-3 flex items-center justify-between text-xs">
              <div>
                <span className="inline-block rounded bg-stone-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-stone-700 mr-2">
                  {log.branchCode}
                </span>
                <span className="font-mono font-semibold text-[#C26A1B] mr-2">[{log.action}]</span>
                <span className="text-stone-800">{log.details}</span>
              </div>
              <div className="text-right text-stone-500 shrink-0 ml-4">
                <div className="font-medium text-stone-700">{log.performedBy.split('(')[0].trim()}</div>
                <div className="text-[11px] font-mono">
                  {new Date(log.createdAt).toLocaleTimeString('en-IN')}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
