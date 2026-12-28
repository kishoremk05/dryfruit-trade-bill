import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import {
  ArrowRightLeft,
  BarChart3,
  BookOpenCheck,
  Building2,
  Check,
  CheckCircle2,
  ChevronDown,
  FileCheck2,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  Plus,
  ReceiptText,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  TrendingUp,
  UserPlus,
  Wallet,
  X,
} from 'lucide-react';
import { AddCustomerModal } from './components/AddCustomerModal';
import { AddProductModal } from './components/AddProductModal';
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

interface QuickAction {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  perm: keyof PermissionSet | null;
  tab?: string;
  action?: 'add_product' | 'add_customer';
  hoOnly?: boolean;
  branchOnly?: boolean;
}

interface NavGroup {
  title: string;
  items: {
    id: string;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    perm: keyof PermissionSet | null;
  }[];
  quickActions: QuickAction[];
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
    quickActions: [
      { id: 'qa-add-stock', label: '+ Add / Purchase Stock', icon: Plus, perm: 'admin', tab: 'purchases', hoOnly: true },
      { id: 'qa-add-product-op', label: '+ New Product (SKU)', icon: Plus, perm: 'admin', action: 'add_product', hoOnly: true },
      { id: 'qa-dispatch', label: '+ Dispatch Stock', icon: ArrowRightLeft, perm: 'admin', tab: 'transfers', hoOnly: true },
      { id: 'qa-receive-stock', label: '+ Receive Incoming Stock', icon: ArrowRightLeft, perm: 'stock_transfer', tab: 'transfers', branchOnly: true },
      { id: 'qa-new-customer-op', label: '+ New Customer', icon: UserPlus, perm: 'small_slip', action: 'add_customer' },
      { id: 'qa-new-slip', label: '+ New Small Slip', icon: Plus, perm: 'small_slip', tab: 'slips' },
      { id: 'qa-convert-bill', label: '+ Convert to Final Bill', icon: FileCheck2, perm: 'final_bill', tab: 'billing' },
    ],
  },
  {
    title: 'Accounting',
    items: [
      { id: 'ledgers', label: 'Dual Ledger', icon: BookOpenCheck, perm: null },
      { id: 'payments', label: 'Credit & Payments', icon: Wallet, perm: 'payments' },
      { id: 'reports', label: 'HO Reports', icon: BarChart3, perm: 'reports' },
    ],
    quickActions: [
      { id: 'qa-record-payment', label: '+ Record Payment', icon: Plus, perm: 'payments', tab: 'payments' },
      { id: 'qa-dual-ledger', label: 'View Dual Ledger', icon: BookOpenCheck, perm: null, tab: 'ledgers' },
      { id: 'qa-ho-reports', label: 'Export HO Reports', icon: BarChart3, perm: 'reports', tab: 'reports', hoOnly: true },
    ],
  },
  {
    title: 'System',
    items: [
      { id: 'masters', label: 'New Branch', icon: Building2, perm: 'admin' },
      { id: 'admin', label: 'RBAC & Audit', icon: ShieldCheck, perm: 'admin' },
    ],
    quickActions: [
      { id: 'qa-add-branch', label: '+ Add New Branch', icon: Building2, perm: 'admin', tab: 'masters', hoOnly: true },
      { id: 'qa-add-customer', label: '+ Add Customer', icon: UserPlus, perm: 'admin', tab: 'masters', hoOnly: true },
      { id: 'qa-add-product-sys', label: '+ Add Product (SKU)', icon: Plus, perm: 'admin', action: 'add_product', hoOnly: true },
      { id: 'qa-rbac', label: 'Staff Permissions & Audit', icon: ShieldCheck, perm: 'admin', tab: 'admin', hoOnly: true },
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
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [showAddProductModal, setShowAddProductModal] = useState(false);
  const [showAddCustomerModal, setShowAddCustomerModal] = useState(false);
  const [globalToast, setGlobalToast] = useState<string | null>(null);
  const menuBarRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!globalToast) return;
    const t = setTimeout(() => setGlobalToast(null), 4000);
    return () => clearTimeout(t);
  }, [globalToast]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuBarRef.current && !menuBarRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenMenu(null);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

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
    <div className="min-h-screen flex flex-col bg-[#F8F7F4] text-stone-900">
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

      {/* Windows-Style Top Title Bar + Horizontal Ribbon Menu */}
      <header className="no-print sticky top-0 z-30 shadow-xs">
        {/* Top App Title Bar */}
        <div className="bg-[#18221D] text-white px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden rounded-lg border border-white/15 p-1.5 text-stone-200 hover:bg-white/10 cursor-pointer"
              aria-label="Open navigation"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2.5">
              <BrandIcon className="w-7 h-7 shrink-0" />
              <div className="leading-tight">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold tracking-tight text-white">KishmishFlow</span>
                  <span className="hidden sm:inline-flex items-center gap-1 rounded-md bg-white/10 px-2 py-0.5 text-[10px] font-mono text-amber-200">
                    <MapPin className="w-2.5 h-2.5 text-[#C26A1B]" />
                    {activeBranch.code} · {activeBranch.city}
                  </span>
                </div>
                <div className="text-[10px] text-stone-400 hidden sm:block">
                  Dryfruit Trading &amp; Billing ERP
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setNavbarModal('sales')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/30 bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/25 transition cursor-pointer"
              title="Click to view Today's Sales breakdown across all branches"
            >
              <TrendingUp className="w-3.5 h-3.5 text-emerald-300" />
              <span className="text-emerald-200/90 font-medium">Today&apos;s Sales:</span>
              <span className="text-white">₹{todaySalesAllBranches.toLocaleString('en-IN')}</span>
            </button>

            <button
              type="button"
              onClick={() => setNavbarModal('due')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/30 bg-amber-500/15 px-3 py-1.5 text-xs font-semibold text-amber-200 hover:bg-amber-500/25 transition cursor-pointer"
              title="Click to view Customer Due breakdown across all branches"
            >
              <Wallet className="w-3.5 h-3.5 text-amber-300" />
              <span className="text-amber-200/90 font-medium">Customer Due:</span>
              <span className="text-white">₹{customerDueAllBranches.toLocaleString('en-IN')}</span>
            </button>

            {!isEffectiveOffline && offlineQueueCount > 0 && (
              <button
                onClick={() => syncOfflineQueue()}
                className="inline-flex items-center gap-1 rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-500 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Sync ({offlineQueueCount})
              </button>
            )}

            {supabaseConnected && supabaseUserEmail && (
              <button
                onClick={() => signOutSupabase()}
                className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs font-medium text-stone-200 hover:bg-white/15 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            )}
          </div>
        </div>

        {/* Desktop Windows-Style Dropdown Menu Bar */}
        <nav
          ref={menuBarRef}
          className="hidden lg:flex items-center justify-between border-b border-[#E5E2DC] bg-white px-4 sm:px-6 py-1.5"
        >
          <div className="flex items-center gap-1">
            {NAV_GROUPS.map((group) => {
              const visibleItems = group.items.filter(
                (item) => !item.perm || activeUser.permissions[item.perm]
              );
              if (visibleItems.length === 0) return null;
              const isOpen = openMenu === group.title;
              const hasActiveChild = visibleItems.some((item) => item.id === activeTab);

              return (
                <div
                  key={group.title}
                  className="relative"
                  onMouseEnter={() => setOpenMenu(group.title)}
                  onMouseLeave={() => setOpenMenu(null)}
                >
                  <button
                    type="button"
                    onClick={() => setOpenMenu((prev) => (prev === group.title ? null : group.title))}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                      isOpen
                        ? 'bg-stone-100 text-stone-950'
                        : hasActiveChild
                        ? 'bg-[#C26A1B]/10 text-[#C26A1B]'
                        : 'text-stone-700 hover:bg-stone-100 hover:text-stone-950'
                    }`}
                  >
                    <span>{group.title}</span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                    />
                  </button>

                  {isOpen && (
                    <div className="absolute left-0 top-full pt-1 z-50 min-w-[220px]">
                      <div className="rounded-xl border border-[#E5E2DC] bg-white p-1.5 shadow-xl">
                        <div className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-stone-400">
                          {group.title}
                        </div>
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
                              type="button"
                              onClick={() => {
                                selectTab(item.id);
                                setOpenMenu(null);
                              }}
                              className={`w-full flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-xs font-medium transition cursor-pointer ${
                                active
                                  ? 'bg-[#C26A1B] text-white'
                                  : 'text-stone-800 hover:bg-stone-100 hover:text-stone-950'
                              }`}
                            >
                              <span className="flex items-center gap-2">
                                <Icon className="w-3.5 h-3.5 shrink-0" />
                                <span>{label}</span>
                              </span>
                              {active && <Check className="w-3.5 h-3.5 shrink-0" />}
                            </button>
                          );
                        })}

                        {(() => {
                          const visibleActions = group.quickActions.filter(
                            (qa) =>
                              (!qa.perm || activeUser.permissions[qa.perm]) &&
                              (!qa.hoOnly || activeUser.role === 'ho_admin') &&
                              (!qa.branchOnly || activeUser.role !== 'ho_admin')
                          );
                          if (visibleActions.length === 0) return null;
                          return (
                            <>
                              <div className="my-1.5 border-t border-[#E5E2DC]" />
                              <div className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-stone-400">
                                Quick Actions
                              </div>
                              {visibleActions.map((qa) => {
                                const QaIcon = qa.icon;
                                return (
                                  <button
                                    key={qa.id}
                                    type="button"
                                    onClick={() => {
                                      setOpenMenu(null);
                                      if (qa.action === 'add_product') {
                                        setShowAddProductModal(true);
                                      } else if (qa.action === 'add_customer') {
                                        setShowAddCustomerModal(true);
                                      } else if (qa.tab) {
                                        selectTab(qa.tab);
                                      }
                                    }}
                                    className="w-full flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#9A4E0F] hover:bg-amber-50 transition cursor-pointer"
                                  >
                                    <QaIcon className="w-3.5 h-3.5 shrink-0 text-[#C26A1B]" />
                                    <span>{qa.label}</span>
                                  </button>
                                );
                              })}
                            </>
                          );
                        })()}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Active Module Breadcrumb */}
          <div className="text-xs text-stone-500 flex items-center gap-1.5">
            <span>
              {NAV_GROUPS.find((g) => g.items.some((i) => i.id === activeTab))?.title || 'Operations'}
            </span>
            <span>/</span>
            <span className="font-semibold text-stone-900">
              {activeTab === 'transfers' && activeUser.role !== 'ho_admin'
                ? 'Incoming Stock'
                : NAV_GROUPS.flatMap((g) => g.items).find((i) => i.id === activeTab)?.label ||
                  'Live Stock'}
            </span>
          </div>
        </nav>
      </header>

      {/* Main Content */}
      <main className="flex-1 mx-auto w-full max-w-[1440px] px-4 sm:px-6 py-5">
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

      <NavbarKpiModal
        mode={navbarModal}
        onClose={() => setNavbarModal(null)}
        onNavigate={setActiveTab}
      />

      <AddProductModal
        open={showAddProductModal}
        onClose={() => setShowAddProductModal(false)}
        onCreated={(msg) => setGlobalToast(msg)}
      />

      <AddCustomerModal
        open={showAddCustomerModal}
        onClose={() => setShowAddCustomerModal(false)}
        onCreated={(msg) => setGlobalToast(msg)}
      />

      {globalToast && (
        <div
          role="alert"
          className="fixed top-16 right-5 z-50 flex items-center gap-2.5 rounded-2xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-900 shadow-xl"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{globalToast}</span>
          <button
            type="button"
            onClick={() => setGlobalToast(null)}
            className="ml-1 rounded p-0.5 text-stone-500 hover:bg-black/5 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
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
