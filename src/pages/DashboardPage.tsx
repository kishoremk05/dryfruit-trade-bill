import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowRightLeft,
  Boxes,
  Building2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Crown,
  Download,
  IndianRupee,
  Package,
  PieChart,
  Plus,
  ReceiptText,
  Search,
  TrendingUp,
} from 'lucide-react';
import { useErp } from '../context/ErpContext';
import { getProductImageUrl, PRODUCT_IMAGE_FALLBACK } from '../utils/productImages';

interface DashboardPageProps {
  onNavigate: (tab: string) => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({ onNavigate }) => {
  const { branches, products, inventory, transfers, slips, bills, payments, activeBranch, activeUser } =
    useErp();

  const [viewMode, setViewMode] = useState<'overview' | 'branches' | 'matrix' | 'summary'>('overview');
  const [branchSearch, setBranchSearch] = useState('');
  const [branchSort, setBranchSort] = useState<'stock_desc' | 'stock_asc' | 'name_asc'>('stock_desc');
  const [branchPage, setBranchPage] = useState(1);
  const [skuSearch, setSkuSearch] = useState('');
  const [skuPage, setSkuPage] = useState(1);
  const [transfersPage, setTransfersPage] = useState(1);
  const [slipsPage, setSlipsPage] = useState(1);

  const isHO = activeUser.role === 'ho_admin';
  const totalBoxes = inventory.reduce((sum, i) => sum + i.quantityBoxes, 0);
  const pendingSlips = slips.filter((s) => s.status === 'pending');
  const pendingSlipTotal = pendingSlips.reduce((sum, s) => sum + s.totalAmount, 0);
  const totalReceivable = bills.reduce((sum, b) => sum + (b.totalAmount - b.paidAmount), 0);
  const cashCollected = payments
    .filter((p) => p.paymentMode === 'cash')
    .reduce((sum, p) => sum + p.amount, 0);
  const bankCollected = payments
    .filter((p) => p.paymentMode !== 'cash')
    .reduce((sum, p) => sum + p.amount, 0);

  const pendingTransfers = transfers.filter((t) => t.status === 'dispatched');

  const getQty = (branchId: string, productId: string) =>
    inventory.find((i) => i.branchId === branchId && i.productId === productId)?.quantityBoxes ?? 0;

  const getBranchTotal = (branchId: string) =>
    inventory
      .filter((i) => i.branchId === branchId)
      .reduce((sum, i) => sum + i.quantityBoxes, 0);

  const getBranchSkuCount = (branchId: string) =>
    inventory.filter((i) => i.branchId === branchId && i.quantityBoxes > 0).length;

  const filteredSortedBranches = useMemo(() => {
    const q = branchSearch.trim().toLowerCase();
    const list = branches.filter(
      (b) => !q || b.code.toLowerCase().includes(q) || b.city.toLowerCase().includes(q) || b.name.toLowerCase().includes(q)
    );
    return [...list].sort((a, b) => {
      if (branchSort === 'stock_desc') return getBranchTotal(b.id) - getBranchTotal(a.id);
      if (branchSort === 'stock_asc') return getBranchTotal(a.id) - getBranchTotal(b.id);
      return a.code.localeCompare(b.code);
    });
  }, [branches, branchSearch, branchSort, inventory]);

  const BRANCHES_PER_PAGE = 4;
  const totalBranchPages = Math.max(1, Math.ceil(filteredSortedBranches.length / BRANCHES_PER_PAGE));
  const safeBranchPage = Math.min(branchPage, totalBranchPages);
  const paginatedBranches = filteredSortedBranches.slice(
    (safeBranchPage - 1) * BRANCHES_PER_PAGE,
    safeBranchPage * BRANCHES_PER_PAGE
  );

  const filteredProducts = useMemo(() => {
    const q = skuSearch.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) => p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q)
    );
  }, [products, skuSearch]);

  const TABLE_ROWS_PER_PAGE = 5;
  const totalSkuPages = Math.max(1, Math.ceil(filteredProducts.length / TABLE_ROWS_PER_PAGE));
  const safeSkuPage = Math.min(skuPage, totalSkuPages);
  const paginatedProducts = filteredProducts.slice(
    (safeSkuPage - 1) * TABLE_ROWS_PER_PAGE,
    safeSkuPage * TABLE_ROWS_PER_PAGE
  );

  const totalTransferPages = Math.max(1, Math.ceil(transfers.length / TABLE_ROWS_PER_PAGE));
  const safeTransferPage = Math.min(transfersPage, totalTransferPages);
  const paginatedTransfers = transfers.slice(
    (safeTransferPage - 1) * TABLE_ROWS_PER_PAGE,
    safeTransferPage * TABLE_ROWS_PER_PAGE
  );

  const totalSlipPages = Math.max(1, Math.ceil(slips.length / TABLE_ROWS_PER_PAGE));
  const safeSlipPage = Math.min(slipsPage, totalSlipPages);
  const paginatedSlips = slips.slice(
    (safeSlipPage - 1) * TABLE_ROWS_PER_PAGE,
    safeSlipPage * TABLE_ROWS_PER_PAGE
  );

  const handleExportMatrixCsv = () => {
    const cols = isHO ? branches : [activeBranch];
    const header = ['SKU', 'Product', 'Wt/Box (kg)', 'Rate/Box', ...cols.map((b) => `${b.code} (${b.city})`), ...(isHO ? ['Total'] : [])];
    const rows = filteredProducts.map((p) => {
      const qtys = cols.map((b) => getQty(b.id, p.id));
      const rowTotal = qtys.reduce((s, v) => s + v, 0);
      return [p.sku, `"${p.name}"`, p.weightPerBoxKg, p.defaultRatePerBox, ...qtys, ...(isHO ? [rowTotal] : [])].join(',');
    });
    const csv = [header.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `stock-matrix-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const BRANCH_BADGE_COLORS = [
    'bg-emerald-100 text-emerald-700',
    'bg-sky-100 text-sky-700',
    'bg-violet-100 text-violet-700',
    'bg-indigo-100 text-indigo-700',
    'bg-teal-100 text-teal-700',
    'bg-amber-100 text-amber-700',
  ];

  const ledgerExposureTotal = Math.max(pendingSlipTotal + totalReceivable, 1);
  const pendingPct = Math.round((pendingSlipTotal / ledgerExposureTotal) * 100);

  return (
    <div className="space-y-4">
      {/* Compact Operations Action Strip */}
      <div className="rounded-xl border border-amber-200/80 bg-gradient-to-r from-amber-50/90 via-[#FFFBF4] to-white px-3.5 py-2.5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="inline-flex h-2 w-2 shrink-0 rounded-full bg-[#C26A1B]" />
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
              <span className="text-xs font-bold text-stone-900">
                {isHO ? 'Operations Desk' : `${activeBranch.name}`}
              </span>
              <span className="text-[11px] text-stone-600">
                {pendingTransfers.length > 0
                  ? `${pendingTransfers.length} dispatch(es) awaiting receipt`
                  : 'All dispatches received'}
              </span>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {activeUser.permissions.stock_transfer && (
              <button
                onClick={() => onNavigate('transfers')}
                className="inline-flex items-center gap-1 rounded-lg bg-[#C26A1B] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#A85814] transition cursor-pointer"
              >
                {isHO ? `Transfers (${pendingTransfers.length})` : `Incoming (${pendingTransfers.length})`}
                <ArrowRight className="w-3 h-3" />
              </button>
            )}
            {activeUser.permissions.small_slip && (
              <button
                onClick={() => onNavigate('slips')}
                className="rounded-lg border border-[#E5E2DC] bg-white px-2.5 py-1 text-[11px] font-semibold text-stone-800 hover:bg-stone-50 transition cursor-pointer"
              >
                + Small Slip
              </button>
            )}
            <button
              onClick={() => onNavigate('billing')}
              className="rounded-lg border border-[#E5E2DC] bg-white px-2.5 py-1 text-[11px] font-semibold text-stone-800 hover:bg-stone-50 transition cursor-pointer"
            >
              Final Bill
            </button>
            <button
              onClick={() => onNavigate('ledgers')}
              className="rounded-lg border border-[#E5E2DC] bg-white px-2.5 py-1 text-[11px] font-semibold text-stone-800 hover:bg-stone-50 transition cursor-pointer"
            >
              Ledgers
            </button>
          </div>
        </div>
      </div>

      {/* View Mode Tabs (Stock Overview / Branch View / Stock Matrix) */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          onClick={() => setViewMode('overview')}
          className={`rounded-xl px-4 py-1.5 text-xs font-semibold transition cursor-pointer ${
            viewMode === 'overview'
              ? 'bg-[#C26A1B] text-white shadow-xs'
              : 'border border-[#E5E2DC] bg-white text-stone-700 hover:bg-stone-50'
          }`}
        >
          Stock Overview
        </button>
        {isHO && (
          <button
            onClick={() => setViewMode('branches')}
            className={`rounded-xl px-4 py-1.5 text-xs font-semibold transition cursor-pointer ${
              viewMode === 'branches'
                ? 'bg-[#C26A1B] text-white shadow-xs'
                : 'border border-[#E5E2DC] bg-white text-stone-700 hover:bg-stone-50'
            }`}
          >
            Branch View
          </button>
        )}
        <button
          onClick={() => setViewMode('matrix')}
          className={`rounded-xl px-4 py-1.5 text-xs font-semibold transition cursor-pointer ${
            viewMode === 'matrix'
              ? 'bg-[#C26A1B] text-white shadow-xs'
              : 'border border-[#E5E2DC] bg-white text-stone-700 hover:bg-stone-50'
          }`}
        >
          Stock Matrix
        </button>
        <button
          onClick={() => setViewMode('summary')}
          className={`rounded-xl px-4 py-1.5 text-xs font-semibold transition cursor-pointer ${
            viewMode === 'summary'
              ? 'bg-[#C26A1B] text-white shadow-xs'
              : 'border border-[#E5E2DC] bg-white text-stone-700 hover:bg-stone-50'
          }`}
        >
          Ledger & Summary
        </button>
      </div>

      {/* Branches Section (Image 2 Style — shown in Overview & Branch View for HO Admin) */}
      {isHO && branches.length > 0 && (viewMode === 'overview' || viewMode === 'branches') && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-stone-900">Branches ({branches.length})</h3>
              <p className="text-xs text-stone-500">
                Stock availability and contribution across all locations
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={branchSearch}
                  onChange={(e) => {
                    setBranchSearch(e.target.value);
                    setBranchPage(1);
                  }}
                  placeholder="Search branch..."
                  className="rounded-xl border border-[#E5E2DC] bg-white pl-8 pr-3 py-1.5 text-xs text-stone-800 placeholder:text-stone-400 focus:outline-none focus:border-[#C26A1B]"
                />
              </div>
              <select
                value={branchSort}
                onChange={(e) => {
                  setBranchSort(e.target.value as 'stock_desc' | 'stock_asc' | 'name_asc');
                  setBranchPage(1);
                }}
                className="rounded-xl border border-[#E5E2DC] bg-white px-3 py-1.5 text-xs font-medium text-stone-700 focus:outline-none focus:border-[#C26A1B]"
              >
                <option value="stock_desc">Sort: Stock (High → Low)</option>
                <option value="stock_asc">Sort: Stock (Low → High)</option>
                <option value="name_asc">Sort: Name (A → Z)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {paginatedBranches.map((b, idx) => {
              const brBoxes = getBranchTotal(b.id);
              const pct = totalBoxes > 0 ? Math.round((brBoxes / totalBoxes) * 100) : 0;
              const sharePct = totalBoxes > 0 ? ((brBoxes / totalBoxes) * 100).toFixed(1) : '0.0';
              const skuCount = getBranchSkuCount(b.id);
              const isCurrent = b.id === activeBranch.id;
              const badgeColor = b.isHeadOffice
                ? 'bg-amber-100 text-[#C26A1B]'
                : BRANCH_BADGE_COLORS[idx % BRANCH_BADGE_COLORS.length];

              return (
                <div
                  key={b.id}
                  className={`rounded-2xl border p-4 transition ${
                    isCurrent
                      ? 'border-[#C26A1B]/70 bg-gradient-to-b from-amber-50/50 to-white shadow-xs ring-1 ring-[#C26A1B]/15'
                      : 'border-[#E5E2DC] bg-white hover:border-stone-300 shadow-[0_1px_2px_rgba(24,34,29,0.03)]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${badgeColor}`}>
                        {b.isHeadOffice ? <Crown className="w-4 h-4" /> : <Building2 className="w-4 h-4" />}
                      </span>
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-stone-900 leading-tight">{b.code}</div>
                        <div className="text-xs text-stone-500 truncate">{b.city}</div>
                      </div>
                    </div>
                    <span className="rounded-lg bg-stone-100 px-2 py-0.5 text-[11px] font-mono font-semibold text-stone-600">
                      {pct}%
                    </span>
                  </div>

                  <div className="mt-4 flex items-baseline gap-1.5">
                    <span className="font-mono text-2xl font-bold text-stone-900 tabular-nums">
                      {brBoxes.toLocaleString('en-IN')}
                    </span>
                    <span className="text-xs text-stone-500">boxes</span>
                  </div>

                  <div className="mt-2.5 h-1.5 w-full rounded-full bg-stone-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        isCurrent ? 'bg-[#C26A1B]' : brBoxes > 0 ? 'bg-[#18221D]/80' : 'bg-transparent'
                      }`}
                      style={{ width: `${brBoxes > 0 ? Math.max(pct, 6) : 0}%` }}
                    />
                  </div>

                  <div className="mt-3.5 pt-3 border-t border-stone-100 grid grid-cols-2 gap-2 text-xs">
                    <div className="flex items-center gap-2">
                      <span className="rounded-lg bg-amber-50 p-1.5 text-[#C26A1B]">
                        <Package className="w-3.5 h-3.5" />
                      </span>
                      <div>
                        <div className="text-[10px] text-stone-400 leading-none">SKUs</div>
                        <div className="font-mono font-bold text-stone-800 mt-0.5">{skuCount}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="rounded-lg bg-emerald-50 p-1.5 text-emerald-700">
                        <PieChart className="w-3.5 h-3.5" />
                      </span>
                      <div>
                        <div className="text-[10px] text-stone-400 leading-none">Share</div>
                        <div className="font-mono font-bold text-stone-800 mt-0.5">{sharePct}%</div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {totalBranchPages > 1 && (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <span className="text-xs text-stone-500">
                Showing {(safeBranchPage - 1) * BRANCHES_PER_PAGE + 1}–
                {Math.min(safeBranchPage * BRANCHES_PER_PAGE, filteredSortedBranches.length)} of{' '}
                {filteredSortedBranches.length} branches
              </span>
              <div className="inline-flex items-center gap-1.5">
                <button
                  onClick={() => setBranchPage((p) => Math.max(1, p - 1))}
                  disabled={safeBranchPage === 1}
                  className="inline-flex items-center gap-1 rounded-xl border border-[#E5E2DC] bg-white px-2.5 py-1 text-xs font-semibold text-stone-700 hover:bg-stone-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                >
                  <ChevronLeft className="w-3.5 h-3.5" /> Prev
                </button>
                {Array.from({ length: totalBranchPages }, (_, i) => i + 1).map((pageNum) => (
                  <button
                    key={pageNum}
                    onClick={() => setBranchPage(pageNum)}
                    className={`h-7 w-7 rounded-xl text-xs font-semibold transition cursor-pointer ${
                      pageNum === safeBranchPage
                        ? 'bg-[#C26A1B] text-white shadow-xs'
                        : 'border border-[#E5E2DC] bg-white text-stone-700 hover:bg-stone-50'
                    }`}
                  >
                    {pageNum}
                  </button>
                ))}
                <button
                  onClick={() => setBranchPage((p) => Math.min(totalBranchPages, p + 1))}
                  disabled={safeBranchPage === totalBranchPages}
                  className="inline-flex items-center gap-1 rounded-xl border border-[#E5E2DC] bg-white px-2.5 py-1 text-xs font-semibold text-stone-700 hover:bg-stone-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                >
                  Next <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Ledger & Financial Summary Tab (Detailed KPIs + Branch Breakdown + Overdue & Collections) */}
      {viewMode === 'summary' && (
      <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div
          onClick={() => setViewMode('matrix')}
          className="group rounded-2xl border border-[#E5E2DC] border-t-2 border-t-emerald-600 bg-white p-4 shadow-[0_1px_2px_rgba(24,34,29,0.04)] hover:shadow-sm hover:border-stone-300 transition cursor-pointer flex flex-col justify-between"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                {isHO ? 'Total Network Stock' : `${activeBranch.code} Live Stock`}
              </div>
              <div className="mt-2 font-mono text-2xl font-bold text-stone-900 tabular-nums">
                {(isHO ? totalBoxes : getBranchTotal(activeBranch.id)).toLocaleString('en-IN')}
                <span className="text-xs font-sans font-medium text-stone-400 ml-1.5">boxes</span>
              </div>
            </div>
            <span className="rounded-xl bg-emerald-50 p-2.5 text-emerald-700 border border-emerald-100">
              <Boxes className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-3 pt-2.5 border-t border-stone-100 flex items-center justify-between text-xs">
            <span className="text-stone-500">
              {isHO ? `${branches.length} active locations` : activeBranch.name}
            </span>
            <span className="font-semibold text-emerald-700 group-hover:translate-x-0.5 transition">
              Matrix →
            </span>
          </div>
        </div>

        <div
          onClick={() => onNavigate('ledgers')}
          className="group rounded-2xl border border-[#E5E2DC] border-t-2 border-t-amber-600 bg-white p-4 shadow-[0_1px_2px_rgba(24,34,29,0.04)] hover:shadow-sm hover:border-stone-300 transition cursor-pointer flex flex-col justify-between"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                Pending Slip Ledger
              </div>
              <div className="mt-2 font-mono text-2xl font-bold text-stone-900 tabular-nums">
                ₹{pendingSlipTotal.toLocaleString('en-IN')}
              </div>
            </div>
            <span className="rounded-xl bg-amber-50 p-2.5 text-amber-700 border border-amber-100">
              <Clock className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-3 pt-2.5 border-t border-stone-100 flex items-center justify-between text-xs">
            <span className="text-stone-500">{pendingSlips.length} unconverted slip(s)</span>
            <span className="font-semibold text-amber-700 group-hover:translate-x-0.5 transition">
              Ledger →
            </span>
          </div>
        </div>

        <div
          onClick={() => onNavigate('billing')}
          className="group rounded-2xl border border-[#E5E2DC] border-t-2 border-t-rose-600 bg-white p-4 shadow-[0_1px_2px_rgba(24,34,29,0.04)] hover:shadow-sm hover:border-stone-300 transition cursor-pointer flex flex-col justify-between"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                Final Ledger Receivable
              </div>
              <div className="mt-2 font-mono text-2xl font-bold text-stone-900 tabular-nums">
                ₹{totalReceivable.toLocaleString('en-IN')}
              </div>
            </div>
            <span className="rounded-xl bg-rose-50 p-2.5 text-rose-700 border border-rose-100">
              <IndianRupee className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-3 pt-2.5 border-t border-stone-100 flex items-center justify-between text-xs">
            <span className="text-stone-500">{bills.length} final bill(s) generated</span>
            <span className="font-semibold text-rose-700 group-hover:translate-x-0.5 transition">
              Bills →
            </span>
          </div>
        </div>

        <div
          onClick={() => onNavigate('payments')}
          className="group rounded-2xl border border-[#E5E2DC] border-t-2 border-t-sky-600 bg-white p-4 shadow-[0_1px_2px_rgba(24,34,29,0.04)] hover:shadow-sm hover:border-stone-300 transition cursor-pointer flex flex-col justify-between"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex-1 min-w-0">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                Collections (Cash / Bank)
              </div>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <div className="rounded-lg bg-[#F8F7F4] px-2 py-1">
                  <div className="text-[10px] text-stone-500">Cash</div>
                  <div className="font-mono text-sm font-bold text-stone-900 tabular-nums truncate">
                    ₹{cashCollected.toLocaleString('en-IN')}
                  </div>
                </div>
                <div className="rounded-lg bg-[#F8F7F4] px-2 py-1">
                  <div className="text-[10px] text-stone-500">Bank</div>
                  <div className="font-mono text-sm font-bold text-stone-900 tabular-nums truncate">
                    ₹{bankCollected.toLocaleString('en-IN')}
                  </div>
                </div>
              </div>
            </div>
            <span className="rounded-xl bg-sky-50 p-2.5 text-sky-700 border border-sky-100 shrink-0">
              <TrendingUp className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2.5">
            <div className="h-1.5 w-full rounded-full bg-stone-100 overflow-hidden flex">
              <div
                className="bg-amber-600 h-full"
                style={{ width: `${pendingPct}%` }}
                title="Pending Slip Exposure"
              />
              <div
                className="bg-emerald-600 h-full"
                style={{ width: `${100 - pendingPct}%` }}
                title="Final Ledger Exposure"
              />
            </div>
            <div className="mt-1.5 flex items-center justify-between text-[11px] text-stone-500">
              <span>{pendingPct}% Pending · {100 - pendingPct}% Final</span>
              <span className="font-semibold text-sky-700 group-hover:translate-x-0.5 transition">
                Payments →
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Detailed Branch-Wise Financial Breakdown */}
      <div className="rounded-2xl border border-[#E5E2DC] bg-white shadow-[0_1px_2px_rgba(24,34,29,0.04)] overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E2DC] bg-[#FAF9F6] px-5 py-3.5">
          <div>
            <h3 className="text-sm font-bold text-stone-900">
              Branch-Wise Financial &amp; Collection Summary
            </h3>
            <p className="text-[11px] text-stone-500">
              Pending slips, final bill receivables, and cash/bank collections per location
            </p>
          </div>
          <span className="rounded-full bg-stone-100 px-2.5 py-1 text-[11px] font-semibold text-stone-700">
            Total Due: ₹{(pendingSlipTotal + totalReceivable).toLocaleString('en-IN')}
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F8F7F4] text-[11px] uppercase tracking-wider text-stone-500 border-b border-[#E5E2DC]">
              <tr>
                <th className="px-5 py-2.5 font-semibold">Location</th>
                <th className="px-3.5 py-2.5 font-semibold text-right">Stock (Boxes)</th>
                <th className="px-3.5 py-2.5 font-semibold text-right">Pending Slips</th>
                <th className="px-3.5 py-2.5 font-semibold text-right">Final Receivable</th>
                <th className="px-3.5 py-2.5 font-semibold text-right">Cash Collected</th>
                <th className="px-3.5 py-2.5 font-semibold text-right">Bank Collected</th>
                <th className="px-5 py-2.5 font-semibold text-right bg-stone-100/70 text-stone-800">Total Due</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {(isHO ? branches : [activeBranch]).map((b) => {
                const brPending = slips
                  .filter((s) => s.branchId === b.id && s.status === 'pending')
                  .reduce((sum, s) => sum + s.totalAmount, 0);
                const brReceivable = bills
                  .filter((bill) => bill.branchId === b.id)
                  .reduce((sum, bill) => sum + Math.max(0, bill.totalAmount - bill.paidAmount), 0);
                const brCash = payments
                  .filter((p) => p.branchId === b.id && p.paymentMode === 'cash')
                  .reduce((sum, p) => sum + p.amount, 0);
                const brBank = payments
                  .filter((p) => p.branchId === b.id && p.paymentMode !== 'cash')
                  .reduce((sum, p) => sum + p.amount, 0);
                const brDue = brPending + brReceivable;
                return (
                  <tr key={b.id} className="hover:bg-[#F8F7F4]/60">
                    <td className="px-5 py-3">
                      <span className="font-mono font-bold text-stone-900 mr-1.5">{b.code}</span>
                      <span className="text-stone-600">{b.city}</span>
                    </td>
                    <td className="px-3.5 py-3 text-right font-mono tabular-nums text-stone-700">
                      {getBranchTotal(b.id).toLocaleString('en-IN')}
                    </td>
                    <td className="px-3.5 py-3 text-right font-mono tabular-nums text-amber-800">
                      ₹{brPending.toLocaleString('en-IN')}
                    </td>
                    <td className="px-3.5 py-3 text-right font-mono tabular-nums text-rose-700">
                      ₹{brReceivable.toLocaleString('en-IN')}
                    </td>
                    <td className="px-3.5 py-3 text-right font-mono tabular-nums text-emerald-700">
                      ₹{brCash.toLocaleString('en-IN')}
                    </td>
                    <td className="px-3.5 py-3 text-right font-mono tabular-nums text-sky-700">
                      ₹{brBank.toLocaleString('en-IN')}
                    </td>
                    <td className="px-5 py-3 text-right font-mono font-bold tabular-nums text-stone-900 bg-stone-50/70">
                      ₹{brDue.toLocaleString('en-IN')}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Unpaid / Overdue Bills & Recent Collections */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-[#E5E2DC] bg-white p-5 shadow-[0_1px_2px_rgba(24,34,29,0.04)]">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-stone-900 flex items-center gap-2">
              <Clock className="w-4 h-4 text-rose-600" />
              Open &amp; Overdue Final Bills
            </h3>
            <button
              onClick={() => onNavigate('billing')}
              className="text-xs font-semibold text-[#C26A1B] hover:underline cursor-pointer"
            >
              View All Bills →
            </button>
          </div>
          <div className="space-y-2">
            {bills.filter((b) => b.totalAmount - b.paidAmount > 0).length === 0 ? (
              <div className="text-xs text-stone-500 py-4 text-center">All final bills are settled.</div>
            ) : (
              bills
                .filter((b) => b.totalAmount - b.paidAmount > 0)
                .slice(0, 5)
                .map((b) => {
                  const due = Math.max(0, b.totalAmount - b.paidAmount);
                  const isOverdue = b.dueDate && new Date(b.dueDate) < new Date();
                  return (
                    <div
                      key={b.id}
                      className="flex items-center justify-between rounded-xl border border-stone-100 bg-[#F8F7F4]/70 px-3.5 py-2.5 text-xs"
                    >
                      <div>
                        <span className="font-mono font-semibold text-stone-900">{b.billNo}</span>
                        <span className="text-stone-500 ml-2">Due: {b.dueDate || '—'}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        {isOverdue && (
                          <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-semibold text-rose-700">
                            Overdue
                          </span>
                        )}
                        <span className="font-mono font-bold text-stone-900">
                          ₹{due.toLocaleString('en-IN')}
                        </span>
                      </div>
                    </div>
                  );
                })
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-[#E5E2DC] bg-white p-5 shadow-[0_1px_2px_rgba(24,34,29,0.04)]">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-stone-900 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-emerald-700" />
              Recent Cash &amp; Bank Collections
            </h3>
            <button
              onClick={() => onNavigate('payments')}
              className="text-xs font-semibold text-[#C26A1B] hover:underline cursor-pointer"
            >
              Record Payment →
            </button>
          </div>
          <div className="space-y-2">
            {payments.length === 0 ? (
              <div className="text-xs text-stone-500 py-4 text-center">No collections recorded yet.</div>
            ) : (
              payments.slice(0, 5).map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between rounded-xl border border-stone-100 bg-[#F8F7F4]/70 px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <span className="font-mono font-semibold text-stone-900">{p.paymentNo}</span>
                    <span className="text-stone-500 ml-2 capitalize">
                      {p.paymentMode.replace('_', ' ')}
                    </span>
                  </div>
                  <span className="font-mono font-bold text-emerald-800">
                    +₹{p.amount.toLocaleString('en-IN')}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
      </div>
      )}

      {/* Live Multi-Branch Inventory Matrix (Image 1 Style — shown in Overview & Stock Matrix) */}
      {(viewMode === 'overview' || viewMode === 'matrix') && (
      <div className="rounded-2xl border border-[#E5E2DC] bg-white shadow-[0_1px_2px_rgba(24,34,29,0.04)] overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E2DC] bg-[#FAF9F6] px-5 py-3.5">
          <div className="flex items-center gap-3">
            <span className="rounded-xl bg-amber-100/80 p-2 text-[#C26A1B]">
              <Boxes className="w-4 h-4" />
            </span>
            <div>
              <h3 className="text-sm font-bold text-stone-900">
                Branch-Wise Stock Matrix (Boxes)
              </h3>
              <p className="text-[11px] text-stone-500">
                {products.length} SKU(s) · {isHO ? `Consolidated across ${branches.length} locations` : activeBranch.name}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={skuSearch}
                onChange={(e) => {
                  setSkuSearch(e.target.value);
                  setSkuPage(1);
                }}
                placeholder="Search SKU or product..."
                className="rounded-xl border border-[#E5E2DC] bg-white pl-8 pr-3 py-1.5 text-xs text-stone-800 placeholder:text-stone-400 focus:outline-none focus:border-[#C26A1B]"
              />
            </div>
            <button
              onClick={() => onNavigate(isHO ? 'purchases' : 'transfers')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#C26A1B] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#A85814] transition cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              {isHO ? 'Add / Purchase Stock' : 'Receive Stock'}
            </button>
            <button
              onClick={handleExportMatrixCsv}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#18221D] px-3 py-1.5 text-xs font-semibold text-white hover:bg-stone-800 transition cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Export
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-[#F8F7F4] text-[11px] uppercase tracking-wider text-stone-500 border-b border-[#E5E2DC]">
              <tr>
                <th className="px-5 py-2.5 font-semibold min-w-[260px] border-r border-[#E5E2DC]">
                  SKU / Product
                </th>
                {(isHO ? branches : [activeBranch]).map((b) => (
                  <th
                    key={b.id}
                    className={`px-3.5 py-2.5 font-semibold text-right whitespace-nowrap border-r border-[#E5E2DC] ${
                      b.id === activeBranch.id ? 'bg-amber-50/70 text-[#C26A1B]' : ''
                    }`}
                  >
                    <div>{b.code}</div>
                    <div className="text-[10px] font-normal normal-case text-stone-400">{b.city}</div>
                  </th>
                ))}
                {isHO && (
                  <th className="px-5 py-2.5 font-semibold text-right bg-[#18221D] text-white">
                    Total
                  </th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E2DC]">
              {paginatedProducts.length === 0 ? (
                <tr>
                  <td
                    colSpan={(isHO ? branches.length + 2 : 2)}
                    className="px-5 py-8 text-center text-xs text-stone-500"
                  >
                    No matching products found.
                  </td>
                </tr>
              ) : (
                paginatedProducts.map((p) => {
                  const visibleCols = isHO ? branches : [activeBranch];
                  const rowTotal = visibleCols.reduce((sum, b) => sum + getQty(b.id, p.id), 0);
                  return (
                    <tr key={p.id} className="hover:bg-[#F8F7F4]/70 transition-colors">
                      <td className="px-5 py-3 border-r border-[#E5E2DC]">
                        <div className="flex items-center gap-3">
                          <img
                            src={getProductImageUrl(p.name, p.sku)}
                            alt={p.name}
                            onError={(e) => {
                              e.currentTarget.src = PRODUCT_IMAGE_FALLBACK;
                            }}
                            className="h-10 w-10 shrink-0 rounded-xl object-cover border border-[#E5E2DC] bg-amber-50"
                            loading="lazy"
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="rounded bg-stone-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-stone-700">
                                {p.sku}
                              </span>
                              <span className="font-semibold text-stone-900">{p.name}</span>
                            </div>
                            <div className="text-[11px] text-stone-500 mt-0.5">
                              {p.weightPerBoxKg} kg/box · ₹{p.defaultRatePerBox.toLocaleString('en-IN')}/box
                            </div>
                          </div>
                        </div>
                      </td>
                      {visibleCols.map((b) => {
                        const qty = getQty(b.id, p.id);
                        return (
                          <td
                            key={b.id}
                            className={`px-3.5 py-3 text-right font-mono tabular-nums border-r border-[#E5E2DC] ${
                              b.id === activeBranch.id ? 'bg-amber-50/30' : ''
                            }`}
                          >
                            {qty === 0 ? (
                              <span className="text-stone-300">—</span>
                            ) : (
                              <span
                                className={`inline-block rounded-lg px-2.5 py-1 text-xs font-semibold ${
                                  qty < 100
                                    ? 'bg-rose-50 text-rose-700 border border-rose-200/70'
                                    : 'bg-emerald-50 text-emerald-800 border border-emerald-200/70'
                                }`}
                              >
                                {qty.toLocaleString('en-IN')}
                              </span>
                            )}
                          </td>
                        );
                      })}
                      {isHO && (
                        <td className="px-5 py-3 text-right font-mono font-bold text-stone-900 tabular-nums bg-stone-50/70">
                          {rowTotal.toLocaleString('en-IN')}
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
            {filteredProducts.length > 0 && (
              <tfoot className="border-t border-[#E5E2DC] bg-[#F8F7F4] font-mono text-xs font-bold text-stone-900">
                <tr>
                  <td className="px-5 py-2.5 font-sans text-[11px] uppercase tracking-wider text-stone-600 border-r border-[#E5E2DC]">
                    Branch Total (Boxes)
                  </td>
                  {(isHO ? branches : [activeBranch]).map((b) => (
                    <td
                      key={b.id}
                      className={`px-3.5 py-2.5 text-right tabular-nums border-r border-[#E5E2DC] ${
                        b.id === activeBranch.id ? 'bg-amber-50/70 text-[#C26A1B]' : ''
                      }`}
                    >
                      {getBranchTotal(b.id).toLocaleString('en-IN')}
                    </td>
                  ))}
                  {isHO && (
                    <td className="px-5 py-2.5 text-right tabular-nums bg-[#18221D] text-white">
                      {totalBoxes.toLocaleString('en-IN')}
                    </td>
                  )}
                </tr>
              </tfoot>
            )}
          </table>
        </div>
        {totalSkuPages > 1 && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E5E2DC] bg-[#FAF9F6] px-5 py-2.5">
            <span className="text-xs text-stone-500">
              Showing {(safeSkuPage - 1) * TABLE_ROWS_PER_PAGE + 1}–
              {Math.min(safeSkuPage * TABLE_ROWS_PER_PAGE, filteredProducts.length)} of{' '}
              {filteredProducts.length} SKUs
            </span>
            <div className="inline-flex items-center gap-1.5">
              <button
                onClick={() => setSkuPage((p) => Math.max(1, p - 1))}
                disabled={safeSkuPage === 1}
                className="inline-flex items-center gap-1 rounded-xl border border-[#E5E2DC] bg-white px-2.5 py-1 text-xs font-semibold text-stone-700 hover:bg-stone-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              >
                <ChevronLeft className="w-3.5 h-3.5" /> Prev
              </button>
              {Array.from({ length: totalSkuPages }, (_, i) => i + 1).map((pageNum) => (
                <button
                  key={pageNum}
                  onClick={() => setSkuPage(pageNum)}
                  className={`h-7 w-7 rounded-xl text-xs font-semibold transition cursor-pointer ${
                    pageNum === safeSkuPage
                      ? 'bg-[#C26A1B] text-white shadow-xs'
                      : 'border border-[#E5E2DC] bg-white text-stone-700 hover:bg-stone-50'
                  }`}
                >
                  {pageNum}
                </button>
              ))}
              <button
                onClick={() => setSkuPage((p) => Math.min(totalSkuPages, p + 1))}
                disabled={safeSkuPage === totalSkuPages}
                className="inline-flex items-center gap-1 rounded-xl border border-[#E5E2DC] bg-white px-2.5 py-1 text-xs font-semibold text-stone-700 hover:bg-stone-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              >
                Next <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
      )}

      {/* Recent Activity (Table Style matching Stock Matrix) */}
      {viewMode === 'overview' && (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-[#E5E2DC] bg-white shadow-[0_1px_2px_rgba(24,34,29,0.04)] overflow-hidden">
          <div className="flex items-center justify-between border-b border-[#E5E2DC] bg-[#FAF9F6] px-5 py-3.5">
            <h3 className="text-sm font-bold text-stone-900 flex items-center gap-2">
              <ArrowRightLeft className="w-4 h-4 text-[#C26A1B]" />
              Recent Stock Transfers
            </h3>
            <button
              onClick={() => onNavigate('transfers')}
              className="text-xs font-semibold text-[#C26A1B] hover:underline cursor-pointer"
            >
              Manage Transfers →
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-[#F8F7F4] text-[11px] uppercase tracking-wider text-stone-500 border-b border-[#E5E2DC]">
                <tr>
                  <th className="px-4 py-2.5 font-semibold border-r border-[#E5E2DC]">Transfer No</th>
                  <th className="px-3 py-2.5 font-semibold border-r border-[#E5E2DC]">Route &amp; SKU</th>
                  <th className="px-3 py-2.5 font-semibold text-right border-r border-[#E5E2DC]">Boxes</th>
                  <th className="px-4 py-2.5 font-semibold text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E2DC]">
                {paginatedTransfers.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-6 text-center text-stone-500">
                      No stock transfers yet.
                    </td>
                  </tr>
                ) : (
                  paginatedTransfers.map((t) => {
                    const from = branches.find((b) => b.id === t.fromBranchId);
                    const to = branches.find((b) => b.id === t.toBranchId);
                    const prod = products.find((p) => p.id === t.productId);
                    return (
                      <tr key={t.id} className="hover:bg-[#F8F7F4]/70 transition-colors">
                        <td className="px-4 py-3 font-mono font-semibold text-stone-900 whitespace-nowrap border-r border-[#E5E2DC]">
                          {t.transferNo}
                        </td>
                        <td className="px-3 py-3 text-stone-600 border-r border-[#E5E2DC]">
                          <span className="font-semibold text-stone-800">
                            {from?.code} → {to?.code}
                          </span>
                          <span className="text-stone-400 mx-1">·</span>
                          <span className="font-mono text-[11px]">{prod?.sku}</span>
                        </td>
                        <td className="px-3 py-3 text-right font-mono font-semibold tabular-nums text-stone-900 border-r border-[#E5E2DC]">
                          {t.quantityBoxes.toLocaleString('en-IN')}
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                              t.status === 'received'
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-amber-100 text-amber-900'
                            }`}
                          >
                            {t.status === 'received' ? (
                              <>
                                <CheckCircle2 className="w-3 h-3" /> Received
                              </>
                            ) : (
                              'In Transit'
                            )}
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
          {totalTransferPages > 1 && (
            <div className="flex items-center justify-between border-t border-[#E5E2DC] bg-[#FAF9F6] px-4 py-2 text-xs">
              <span className="text-stone-500">
                Page {safeTransferPage} / {totalTransferPages} ({transfers.length})
              </span>
              <div className="inline-flex items-center gap-1">
                <button
                  onClick={() => setTransfersPage((p) => Math.max(1, p - 1))}
                  disabled={safeTransferPage === 1}
                  className="inline-flex items-center rounded-lg border border-[#E5E2DC] bg-white px-2 py-1 font-semibold text-stone-700 hover:bg-stone-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => setTransfersPage((p) => Math.min(totalTransferPages, p + 1))}
                  disabled={safeTransferPage === totalTransferPages}
                  className="inline-flex items-center rounded-lg border border-[#E5E2DC] bg-white px-2 py-1 font-semibold text-stone-700 hover:bg-stone-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-[#E5E2DC] bg-white shadow-[0_1px_2px_rgba(24,34,29,0.04)] overflow-hidden">
          <div className="flex items-center justify-between border-b border-[#E5E2DC] bg-[#FAF9F6] px-5 py-3.5">
            <h3 className="text-sm font-bold text-stone-900 flex items-center gap-2">
              <ReceiptText className="w-4 h-4 text-sky-700" />
              Recent Small Slips
            </h3>
            <button
              onClick={() => onNavigate('slips')}
              className="text-xs font-semibold text-[#C26A1B] hover:underline cursor-pointer"
            >
              Create Slip →
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-[#F8F7F4] text-[11px] uppercase tracking-wider text-stone-500 border-b border-[#E5E2DC]">
                <tr>
                  <th className="px-4 py-2.5 font-semibold border-r border-[#E5E2DC]">Slip No</th>
                  <th className="px-3 py-2.5 font-semibold border-r border-[#E5E2DC]">Branch</th>
                  <th className="px-3 py-2.5 font-semibold text-right border-r border-[#E5E2DC]">Boxes</th>
                  <th className="px-3 py-2.5 font-semibold text-right border-r border-[#E5E2DC]">Amount</th>
                  <th className="px-4 py-2.5 font-semibold text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E2DC]">
                {paginatedSlips.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-6 text-center text-stone-500">
                      No small slips yet.
                    </td>
                  </tr>
                ) : (
                  paginatedSlips.map((s) => {
                    const branch = branches.find((b) => b.id === s.branchId);
                    return (
                      <tr key={s.id} className="hover:bg-[#F8F7F4]/70 transition-colors">
                        <td className="px-4 py-3 font-mono font-semibold text-stone-900 whitespace-nowrap border-r border-[#E5E2DC]">
                          {s.slipNo}
                        </td>
                        <td className="px-3 py-3 font-mono text-stone-700 border-r border-[#E5E2DC]">
                          {branch?.code}
                        </td>
                        <td className="px-3 py-3 text-right font-mono tabular-nums text-stone-700 border-r border-[#E5E2DC]">
                          {s.quantityBoxes}
                        </td>
                        <td className="px-3 py-3 text-right font-mono font-semibold tabular-nums text-stone-900 border-r border-[#E5E2DC]">
                          ₹{s.totalAmount.toLocaleString('en-IN')}
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                              s.status === 'converted'
                                ? 'bg-emerald-100 text-emerald-800'
                                : s.status === 'cancelled'
                                ? 'bg-rose-100 text-rose-700'
                                : 'bg-amber-100 text-amber-900'
                            }`}
                          >
                            {s.status}
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
          {totalSlipPages > 1 && (
            <div className="flex items-center justify-between border-t border-[#E5E2DC] bg-[#FAF9F6] px-4 py-2 text-xs">
              <span className="text-stone-500">
                Page {safeSlipPage} / {totalSlipPages} ({slips.length})
              </span>
              <div className="inline-flex items-center gap-1">
                <button
                  onClick={() => setSlipsPage((p) => Math.max(1, p - 1))}
                  disabled={safeSlipPage === 1}
                  className="inline-flex items-center rounded-lg border border-[#E5E2DC] bg-white px-2 py-1 font-semibold text-stone-700 hover:bg-stone-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => setSlipsPage((p) => Math.min(totalSlipPages, p + 1))}
                  disabled={safeSlipPage === totalSlipPages}
                  className="inline-flex items-center rounded-lg border border-[#E5E2DC] bg-white px-2 py-1 font-semibold text-stone-700 hover:bg-stone-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
      )}
    </div>
  );
};
