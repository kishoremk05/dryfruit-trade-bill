import React, { Suspense, lazy, useState } from 'react';
import {
  ArrowRightLeft,
  BarChart3,
  BookOpenCheck,
  Cloud,
  CloudOff,
  FileCheck2,
  LayoutDashboard,
  LogOut,
  Package,
  ReceiptText,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
import { AuthGate } from './components/AuthGate';
import { ErpProvider, useErp } from './context/ErpContext';

const AdminRbacPage = lazy(() => import('./pages/AdminRbacPage').then((m) => ({ default: m.AdminRbacPage })));
const DashboardPage = lazy(() => import('./pages/DashboardPage').then((m) => ({ default: m.DashboardPage })));
const DualLedgerPage = lazy(() => import('./pages/DualLedgerPage').then((m) => ({ default: m.DualLedgerPage })));
const FinalBillingPage = lazy(() => import('./pages/FinalBillingPage').then((m) => ({ default: m.FinalBillingPage })));
const MastersPage = lazy(() => import('./pages/MastersPage').then((m) => ({ default: m.MastersPage })));
const PaymentsCreditPage = lazy(() => import('./pages/PaymentsCreditPage').then((m) => ({ default: m.PaymentsCreditPage })));
const ReportsPage = lazy(() => import('./pages/ReportsPage').then((m) => ({ default: m.ReportsPage })));
const SmallSlipsPage = lazy(() => import('./pages/SmallSlipsPage').then((m) => ({ default: m.SmallSlipsPage })));
const StockTransferPage = lazy(() => import('./pages/StockTransferPage').then((m) => ({ default: m.StockTransferPage })));

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Live Stock', icon: LayoutDashboard, perm: null },
  { id: 'transfers', label: 'Stock Transfer', icon: ArrowRightLeft, perm: 'stock_transfer' as const },
  { id: 'slips', label: 'Small Slips', icon: ReceiptText, perm: 'small_slip' as const },
  { id: 'billing', label: 'Final Billing', icon: FileCheck2, perm: 'final_bill' as const },
  { id: 'ledgers', label: 'Dual Ledger', icon: BookOpenCheck, perm: null },
  { id: 'payments', label: 'Credit & Payments', icon: Wallet, perm: 'payments' as const },
  { id: 'reports', label: 'HO Reports', icon: BarChart3, perm: 'reports' as const },
  { id: 'masters', label: 'Masters', icon: Package, perm: null },
  { id: 'admin', label: 'RBAC & Audit', icon: ShieldCheck, perm: 'admin' as const },
] as const;

const ErpShell: React.FC = () => {
  const {
    users,
    activeUser,
    setActiveUserId,
    isOfflineSimulated,
    setOfflineSimulated,
    isEffectiveOffline,
    offlineQueueCount,
    syncOfflineQueue,
    supabaseConnected,
    supabaseUserEmail,
    signOutSupabase,
    resetDemoData,
  } = useErp();

  const [activeTab, setActiveTab] = useState<string>('dashboard');

  if (supabaseConnected && !supabaseUserEmail) {
    return <AuthGate />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-stone-50 text-stone-900">
      <header className="no-print sticky top-0 z-20 border-b border-stone-200 bg-white/95 backdrop-blur">
        <div className="mx-auto max-w-7xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-lg bg-amber-700 text-white flex items-center justify-center font-bold text-sm shadow-xs">
              KF
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-sm font-bold text-stone-900">KishmishFlow ERP</h1>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                    supabaseConnected
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-stone-100 text-stone-600'
                  }`}
                >
                  {supabaseConnected ? 'Supabase Live' : 'Demo Mode (Supabase Ready)'}
                </span>
              </div>
              <p className="text-[11px] text-stone-500">
                HO · Kanpur · Gorakhpur · Delhi · Banaras
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setOfflineSimulated(!isOfflineSimulated)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                isEffectiveOffline
                  ? 'border-amber-300 bg-amber-100 text-amber-900'
                  : 'border-emerald-200 bg-emerald-50 text-emerald-800'
              }`}
              title="Toggle offline simulation to test Offline-to-Online Slip Sync"
            >
              {isEffectiveOffline ? (
                <>
                  <CloudOff className="w-3.5 h-3.5" /> Offline ({offlineQueueCount} queued)
                </>
              ) : (
                <>
                  <Cloud className="w-3.5 h-3.5" /> Online
                </>
              )}
            </button>

            {!isEffectiveOffline && offlineQueueCount > 0 && (
              <button
                onClick={() => syncOfflineQueue()}
                className="inline-flex items-center gap-1 rounded-lg bg-sky-700 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-sky-800"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Sync ({offlineQueueCount})
              </button>
            )}

            <select
              value={activeUser.id}
              onChange={(e) => setActiveUserId(e.target.value)}
              className="rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-medium text-stone-800"
            >
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  [{u.branchCode}] {u.name}
                </option>
              ))}
            </select>

            {supabaseConnected && supabaseUserEmail ? (
              <button
                onClick={() => signOutSupabase()}
                className="inline-flex items-center gap-1 rounded-lg border border-stone-200 px-2.5 py-1.5 text-xs text-stone-600 hover:bg-stone-100"
              >
                <LogOut className="w-3.5 h-3.5" /> Sign Out
              </button>
            ) : (
              <button
                onClick={() => resetDemoData()}
                className="inline-flex items-center gap-1 rounded-lg border border-stone-200 px-2.5 py-1.5 text-xs text-stone-600 hover:bg-stone-100"
                title="Reset demo data to initial state"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Reset
              </button>
            )}
          </div>
        </div>

        <nav className="mx-auto max-w-7xl px-4 flex gap-1 overflow-x-auto border-t border-stone-100">
          {NAV_ITEMS.filter((item) => !item.perm || activeUser.permissions[item.perm]).map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-2.5 text-xs font-medium border-b-2 whitespace-nowrap transition ${
                  active
                    ? 'border-amber-700 text-amber-800 bg-amber-50/40'
                    : 'border-transparent text-stone-600 hover:text-stone-900 hover:bg-stone-50'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {item.label}
              </button>
            );
          })}
        </nav>
      </header>

      <main className="flex-1 mx-auto w-full max-w-7xl px-4 py-6">
        <Suspense
          fallback={
            <div className="py-12 text-center text-xs text-stone-500">Loading module...</div>
          }
        >
          {activeTab === 'dashboard' && <DashboardPage onNavigate={setActiveTab} />}
          {activeTab === 'transfers' && <StockTransferPage />}
          {activeTab === 'slips' && <SmallSlipsPage />}
          {activeTab === 'billing' && <FinalBillingPage />}
          {activeTab === 'ledgers' && <DualLedgerPage />}
          {activeTab === 'payments' && <PaymentsCreditPage />}
          {activeTab === 'reports' && <ReportsPage />}
          {activeTab === 'masters' && <MastersPage />}
          {activeTab === 'admin' && <AdminRbacPage />}
        </Suspense>
      </main>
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
