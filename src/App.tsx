import React, { Suspense, lazy, useEffect, useState } from 'react';
import {
  ArrowRightLeft,
  BarChart3,
  BookOpenCheck,
  Building2,
  FileCheck2,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  ReceiptText,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  TrendingUp,
  Wallet,
  X,
} from 'lucide-react';
import { AuthGate } from './components/AuthGate';
import { BrandIcon } from './components/BrandIcon';
import { NavbarKpiModal } from './components/NavbarKpiModal';
import { ErpProvider, useErp } from './context/ErpContext';
import type { PermissionSet } from './types/erp';

const DashboardPage = lazy(() => import('./pages/DashboardPage').then((m) => ({ default: m.DashboardPage })));
const DualLedgerPage = lazy(() => import('./pages/DualLedgerPage').then((m) => ({ default: m.DualLedgerPage })));
const FinalBillingPage = lazy(() => import('./pages/FinalBillingPage').then((m) => ({ default: m.FinalBillingPage })));
const HoPurchasesPage = lazy(() => import('./pages/HoPurchasesPage').then((m) => ({ default: m.HoPurchasesPage })));
const AdminRbacPage = lazy(() => import('./pages/AdminRbacPage').then((m) => ({ default: m.AdminRbacPage })));
const MastersPage = lazy(() => import('./pages/MastersPage').then((m) => ({ default: m.MastersPage })));
const PaymentsCreditPage = lazy(() => import('./pages/PaymentsCreditPage').then((m) => ({ default: m.PaymentsCreditPage })));
const ReportsPage = lazy(() => import('./pages/ReportsPage').then((m) => ({ default: m.ReportsPage })));
const SmallSlipsPage = lazy(() => import('./pages/SmallSlipsPage').then((m) => ({ default: m.SmallSlipsPage })));
const StockTransferPage = lazy(() => import('./pages/StockTransferPage').then((m) => ({ default: m.StockTransferPage })));

interface NavGroup {
  title: string;
  items: {
    id: string;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    perm: keyof PermissionSet | null;
  }[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    title: 'Operations',
    items: [
      { id: 'dashboard', label: 'Live Stock', icon: LayoutDashboard, perm: null },
      { id: 'purchases', label: 'Stock Purchases', icon: ShoppingBag, perm: 'admin' },
      { id: 'transfers', label: 'Stock Transfer', icon: ArrowRightLeft, perm: 'stock_transfer' },
      { id: 'slips', label: 'Small Slips', icon: ReceiptText, perm: 'small_slip' },
      { id: 'billing', label: 'Final Billing', icon: FileCheck2, perm: 'final_bill' },
    ],
  },
  {
    title: 'Accounting',
    items: [
      { id: 'ledgers', label: 'Dual Ledger', icon: BookOpenCheck, perm: null },
      { id: 'payments', label: 'Credit & Payments', icon: Wallet, perm: 'payments' },
      { id: 'reports', label: 'HO Reports', icon: BarChart3, perm: 'reports' },
    ],
  },
  {
    title: 'System',
    items: [
      { id: 'masters', label: 'New Branch', icon: Building2, perm: 'admin' },
      { id: 'admin', label: 'RBAC & Audit', icon: ShieldCheck, perm: 'admin' },
    ],
  },
];

const ErpShell: React.FC = () => {
  const {
    branches,
    slips,
    bills,
    activeUser,
    activeBranch,
    isEffectiveOffline,
    offlineQueueCount,
    syncOfflineQueue,
    supabaseConnected,
    supabaseUserEmail,
    isLoadingData,
    signOutSupabase,
  } = useErp();

  const todayStr = new Date().toDateString();
  const todayBillsSales = bills
    .filter((b) => new Date(b.createdAt).toDateString() === todayStr)
    .reduce((sum, b) => sum + b.totalAmount, 0);
  const todayPendingSlipsSales = slips
    .filter((s) => s.status === 'pending' && new Date(s.createdAt).toDateString() === todayStr)
    .reduce((sum, s) => sum + s.totalAmount, 0);
  const todaySalesAllBranches = todayBillsSales + todayPendingSlipsSales;

  const pendingSlipDue = slips
    .filter((s) => s.status === 'pending')
    .reduce((sum, s) => sum + s.totalAmount, 0);
  const finalBillsDue = bills.reduce((sum, b) => sum + Math.max(0, b.totalAmount - b.paidAmount), 0);
  const customerDueAllBranches = pendingSlipDue + finalBillsDue;

  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [navbarModal, setNavbarModal] = useState<'sales' | 'due' | null>(null);

  useEffect(() => {
    if (supabaseConnected && !supabaseUserEmail) {
      setActiveTab('dashboard');
      return;
    }
    const currentItem = NAV_GROUPS.flatMap((g) => g.items).find((i) => i.id === activeTab);
    if (currentItem?.perm && !activeUser.permissions[currentItem.perm]) {
      setActiveTab('dashboard');
    }
  }, [supabaseConnected, supabaseUserEmail, activeTab, activeUser.permissions]);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  if (supabaseConnected && !supabaseUserEmail) {
    return <AuthGate />;
  }

  const selectTab = (id: string) => {
    setActiveTab(id);
    setMobileMenuOpen(false);
  };

  const SidebarContent = (
    <div className="flex h-full flex-col bg-[#18221D] text-stone-200">
      <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
        <div className="flex items-center gap-2.5">
          <BrandIcon className="w-8 h-8 shrink-0" />
          <div>
            <h1 className="text-sm font-bold text-white tracking-tight">KishmishFlow</h1>
            <p className="text-[11px] text-stone-400">Dryfruit Trading ERP</p>
          </div>
        </div>
        <button
          onClick={() => setMobileMenuOpen(false)}
          className="lg:hidden rounded-lg p-1 text-stone-400 hover:bg-white/10 hover:text-white"
          aria-label="Close menu"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {NAV_GROUPS.map((group) => {
          const visibleItems = group.items.filter(
            (item) => !item.perm || activeUser.permissions[item.perm]
          );
          if (visibleItems.length === 0) return null;
          return (
            <div key={group.title}>
              <div className="px-3 mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-stone-400">
                {group.title}
              </div>
              <div className="space-y-0.5">
                {visibleItems.map((item) => {
                  const Icon = item.icon;
                  const active = activeTab === item.id;
                  const label =
                    item.id === 'transfers' && activeUser.role !== 'ho_admin'
                      ? 'Incoming Stock'
                      : item.label;
                  return (
                    <button
                      key={item.id}
                      onClick={() => selectTab(item.id)}
                      className={`w-full flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-medium transition cursor-pointer ${
                        active
                          ? 'bg-[#C26A1B] text-white shadow-sm'
                          : 'text-stone-300 hover:bg-white/8 hover:text-white'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      <div className="border-t border-white/10 p-4 space-y-2">
        <div className="rounded-xl bg-white/5 px-3 py-2.5 text-xs">
          <div className="flex items-center gap-1.5 text-stone-400 text-[10px] uppercase tracking-wider">
            <MapPin className="w-3 h-3 text-[#C26A1B]" />
            Active Location
          </div>
          <div className="mt-0.5 font-semibold text-white truncate">{activeBranch.name}</div>
          <div className="text-[11px] text-stone-400 font-mono">{activeBranch.code} · {activeBranch.city}</div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F8F7F4] text-stone-900">
      {/* Desktop Left Sidebar */}
      <aside className="no-print hidden lg:block w-60 shrink-0 sticky top-0 h-screen">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="no-print fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-64 max-w-[80vw] h-full shadow-2xl">
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="no-print sticky top-0 z-20 border-b border-[#E5E2DC] bg-white/95 backdrop-blur">
          <div className="px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <button
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden rounded-xl border border-[#E5E2DC] p-2 text-stone-700 hover:bg-stone-100"
                aria-label="Open navigation"
              >
                <Menu className="w-4 h-4" />
              </button>
              <div>
                <div className="text-xs font-semibold text-stone-900 sm:text-sm">
                  {activeTab === 'transfers' && activeUser.role !== 'ho_admin'
                    ? 'Incoming Stock'
                    : NAV_GROUPS.flatMap((g) => g.items).find((i) => i.id === activeTab)?.label || 'Dashboard'}
                </div>
                <div className="text-[11px] text-stone-500 hidden sm:block">
                  {branches.map((b) => b.city).join(' · ') || 'Multi-Branch Network'}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setNavbarModal('sales')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-900 hover:bg-emerald-100/70 transition cursor-pointer"
                title="Click to view Today's Sales breakdown across all branches"
              >
                <TrendingUp className="w-3.5 h-3.5 text-emerald-700" />
                <span className="text-emerald-700 font-medium">Today&apos;s Sales:</span>
                <span>₹{todaySalesAllBranches.toLocaleString('en-IN')}</span>
              </button>

              <button
                type="button"
                onClick={() => setNavbarModal('due')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-950 hover:bg-amber-100/70 transition cursor-pointer"
                title="Click to view Customer Due breakdown across all branches"
              >
                <Wallet className="w-3.5 h-3.5 text-[#C26A1B]" />
                <span className="text-amber-800 font-medium">Customer Due:</span>
                <span>₹{customerDueAllBranches.toLocaleString('en-IN')}</span>
              </button>

              {!isEffectiveOffline && offlineQueueCount > 0 && (
                <button
                  onClick={() => syncOfflineQueue()}
                  className="inline-flex items-center gap-1 rounded-xl bg-sky-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-800 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> Sync ({offlineQueueCount})
                </button>
              )}

              {supabaseConnected && supabaseUserEmail && (
                <button
                  onClick={() => signOutSupabase()}
                  className="inline-flex items-center gap-1 rounded-xl border border-[#E5E2DC] px-2.5 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-100 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Sign Out</span>
                </button>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 mx-auto w-full max-w-7xl px-4 sm:px-6 py-6">
          {isLoadingData && branches.length === 0 ? (
            <div className="py-16 text-center text-xs font-medium text-stone-500">
              Syncing live branch data...
            </div>
          ) : (
            <Suspense
              fallback={
                <div className="py-16 text-center text-xs font-medium text-stone-500">
                  Loading module...
                </div>
              }
            >
            {activeTab === 'dashboard' && <DashboardPage onNavigate={setActiveTab} />}
            {activeTab === 'purchases' && <HoPurchasesPage />}
            {activeTab === 'transfers' && <StockTransferPage />}
            {activeTab === 'slips' && <SmallSlipsPage />}
            {activeTab === 'billing' && <FinalBillingPage />}
            {activeTab === 'ledgers' && <DualLedgerPage />}
            {activeTab === 'payments' && <PaymentsCreditPage />}
            {activeTab === 'reports' && <ReportsPage />}
            {activeTab === 'masters' && <MastersPage />}
            {activeTab === 'admin' && <AdminRbacPage />}
            </Suspense>
          )}
        </main>
      </div>

      <NavbarKpiModal
        mode={navbarModal}
        onClose={() => setNavbarModal(null)}
        onNavigate={setActiveTab}
      />
    </div>
  );
};

export function App() {
  return (
    <ErpProvider>
      <ErpShell />
    </ErpProvider>
  );
}

export default App;
