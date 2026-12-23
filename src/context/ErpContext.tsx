import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  INITIAL_AUDIT_LOGS,
  INITIAL_BILLS,
  INITIAL_BRANCHES,
  INITIAL_CUSTOMERS,
  INITIAL_FINAL_LEDGER,
  INITIAL_INVENTORY,
  INITIAL_PAYMENTS,
  INITIAL_PENDING_LEDGER,
  INITIAL_PRODUCTS,
  INITIAL_SLIPS,
  INITIAL_TRANSFERS,
  INITIAL_USERS,
} from '../data/initialData';
import { offlineDb } from '../lib/offlineDb';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type {
  AuditLog,
  BillType,
  Branch,
  BranchInventory,
  BranchUser,
  Customer,
  FinalBill,
  FinalLedgerEntry,
  Payment,
  PaymentMode,
  PendingSlipLedgerEntry,
  PermissionSet,
  Product,
  SaleType,
  SmallSlip,
  StockTransfer,
} from '../types/erp';

const STORAGE_KEY = 'kishmishflow_erp_state_v1';

interface PersistedState {
  branches: Branch[];
  products: Product[];
  users: BranchUser[];
  inventory: BranchInventory[];
  customers: Customer[];
  transfers: StockTransfer[];
  slips: SmallSlip[];
  bills: FinalBill[];
  payments: Payment[];
  pendingLedger: PendingSlipLedgerEntry[];
  finalLedger: FinalLedgerEntry[];
  auditLogs: AuditLog[];
  activeUserId: string;
}

function getDefaultState(): PersistedState {
  return {
    branches: INITIAL_BRANCHES,
    products: INITIAL_PRODUCTS,
    users: INITIAL_USERS,
    inventory: INITIAL_INVENTORY,
    customers: INITIAL_CUSTOMERS,
    transfers: INITIAL_TRANSFERS,
    slips: INITIAL_SLIPS,
    bills: INITIAL_BILLS,
    payments: INITIAL_PAYMENTS,
    pendingLedger: INITIAL_PENDING_LEDGER,
    finalLedger: INITIAL_FINAL_LEDGER,
    auditLogs: INITIAL_AUDIT_LOGS,
    activeUserId: INITIAL_USERS[0].id,
  };
}

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultState();
    return { ...getDefaultState(), ...JSON.parse(raw) };
  } catch {
    return getDefaultState();
  }
}

interface ActionResult {
  ok: boolean;
  message: string;
}

interface ErpContextValue extends PersistedState {
  activeUser: BranchUser;
  activeBranch: Branch;
  isOfflineSimulated: boolean;
  isBrowserOnline: boolean;
  isEffectiveOffline: boolean;
  offlineQueueCount: number;
  supabaseConnected: boolean;
  setActiveUserId: (userId: string) => void;
  setOfflineSimulated: (val: boolean) => void;
  syncOfflineQueue: () => Promise<number>;
  dispatchStockTransfer: (params: {
    fromBranchId: string;
    toBranchId: string;
    productId: string;
    quantityBoxes: number;
    notes?: string;
  }) => ActionResult;
  receiveStockTransfer: (transferId: string) => ActionResult;
  createSmallSlip: (params: {
    branchId: string;
    customerId: string;
    productId: string;
    quantityBoxes: number;
    ratePerBox: number;
    saleType: SaleType;
  }) => Promise<ActionResult>;
  cancelSmallSlip: (slipId: string, reason: string) => ActionResult;
  convertSlipsToFinalBill: (params: {
    slipIds: string[];
    billType: BillType;
    paymentMode?: PaymentMode;
    payAmount?: number;
    referenceNo?: string;
    eWayBillNo?: string;
  }) => ActionResult;
  recordPayment: (params: {
    billId: string;
    paymentMode: PaymentMode;
    amount: number;
    referenceNo?: string;
  }) => ActionResult;
  toggleUserPermission: (userId: string, key: keyof PermissionSet) => void;
  addHoStockInward: (params: { productId: string; quantityBoxes: number; notes?: string }) => ActionResult;
  addBranch: (params: { code: string; name: string; city: string; gstin: string }) => Promise<ActionResult>;
  addProduct: (params: Omit<Product, 'id'>) => ActionResult;
  addCustomer: (params: Omit<Customer, 'id'>) => ActionResult;
  applyOverdueInterest: (billId: string) => ActionResult;
  generateEWayBill: (billId: string) => Promise<ActionResult>;
  supabaseUserEmail: string | null;
  signInWithSupabase: (email: string, password: string) => Promise<ActionResult>;
  signOutSupabase: () => Promise<void>;
  resetDemoData: () => Promise<void>;
}

const ErpContext = createContext<ErpContextValue | null>(null);

export const ErpProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<PersistedState>(loadInitialState);
  const [isOfflineSimulated, setOfflineSimulated] = useState(false);
  const [isBrowserOnline, setIsBrowserOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [offlineQueueCount, setOfflineQueueCount] = useState(0);
  const [supabaseUserEmail, setSupabaseUserEmail] = useState<string | null>(null);
  const [authenticatedUser, setAuthenticatedUser] = useState<BranchUser | null>(null);

  const syncProfileFromSupabase = useCallback(
    async (userId: string, email: string) => {
      if (!supabase) return;
      const { data } = await supabase
        .from('profiles')
        .select('id, full_name, branch_id, role, permissions, is_active')
        .eq('id', userId)
        .single();

      if (data) {
        const br = state.branches.find((b) => b.id === data.branch_id);
        const mappedBranch =
          br ||
          (data.role === 'ho_admin'
            ? state.branches[0]
            : state.branches.find((b) => b.code === 'GKP') || state.branches[0]);

        setAuthenticatedUser({
          id: data.id,
          name: data.full_name,
          email,
          branchId: mappedBranch.id,
          branchCode: mappedBranch.code,
          role: data.role,
          permissions: {
            stock_transfer: Boolean(data.permissions?.stock_transfer),
            small_slip: Boolean(data.permissions?.small_slip),
            final_bill: Boolean(data.permissions?.final_bill),
            payments: Boolean(data.permissions?.payments),
            reports: Boolean(data.permissions?.reports),
            admin: Boolean(data.permissions?.admin ?? data.role === 'ho_admin'),
          },
          active: data.is_active,
        });
      }
    },
    [state.branches]
  );

  const hydrateBranchesFromSupabase = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) return;
    const { data, error } = await supabase
      .from('branches')
      .select('id, code, name, city, gstin, is_head_office')
      .order('created_at', { ascending: true });

    if (error || !data || data.length === 0) return;

    const codeToDemoId: Record<string, string> = {
      HO: 'br-ho',
      KNP: 'br-knp',
      GKP: 'br-gkp',
      DEL: 'br-del',
      BNS: 'br-bns',
    };

    const mappedBranches: Branch[] = data.map((row) => ({
      id: codeToDemoId[row.code] || row.id,
      code: row.code,
      name: row.name,
      city: row.city,
      gstin: row.gstin || '',
      isHeadOffice: Boolean(row.is_head_office),
    }));

    setState((prev) => {
      const byCode = new Map<string, Branch>();
      for (const b of INITIAL_BRANCHES) byCode.set(b.code, b);
      for (const b of mappedBranches) byCode.set(b.code, b);
      return {
        ...prev,
        branches: Array.from(byCode.values()),
      };
    });
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase || !supabaseUserEmail) return;

    hydrateBranchesFromSupabase();

    const channel = supabase
      .channel('erp-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'branches' }, () => {
        hydrateBranchesFromSupabase();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'branch_inventory' }, () => {
        // Triggered on live multi-branch stock updates
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'stock_transfers' }, () => {})
      .on('postgres_changes', { event: '*', schema: 'public', table: 'small_slips' }, () => {})
      .subscribe();

    return () => {
      supabase?.removeChannel(channel);
    };
  }, [supabaseUserEmail, hydrateBranchesFromSupabase]);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      const user = data.session?.user;
      setSupabaseUserEmail(user?.email ?? null);
      if (user?.id && user.email) {
        syncProfileFromSupabase(user.id, user.email);
      } else {
        setAuthenticatedUser(null);
      }
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      const user = session?.user;
      setSupabaseUserEmail(user?.email ?? null);
      if (user?.id && user.email) {
        syncProfileFromSupabase(user.id, user.email);
      } else {
        setAuthenticatedUser(null);
      }
    });
    return () => sub.subscription.unsubscribe();
  }, [syncProfileFromSupabase]);

  const isEffectiveOffline = isOfflineSimulated || !isBrowserOnline;

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors in demo mode
    }
  }, [state]);

  const refreshQueueCount = useCallback(async () => {
    const count = await offlineDb.offlineSlips.where('status').equals('queued').count();
    setOfflineQueueCount(count);
  }, []);

  useEffect(() => {
    refreshQueueCount();
    const onOnline = () => setIsBrowserOnline(true);
    const onOffline = () => setIsBrowserOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [refreshQueueCount]);

  const syncOfflineQueue = useCallback(async (): Promise<number> => {
    if (isEffectiveOffline) return 0;
    const queued = await offlineDb.offlineSlips.where('status').equals('queued').toArray();
    if (queued.length === 0) return 0;

    // If Supabase is configured, push to RPC idempotently
    if (isSupabaseConfigured && supabase) {
      for (const item of queued) {
        await supabase.rpc('create_small_slip', {
          p_slip_no: item.slipNo,
          p_client_offline_id: item.clientOfflineId,
          p_branch_id: item.branchId,
          p_customer_id: item.customerId,
          p_product_id: item.productId,
          p_quantity_boxes: item.quantityBoxes,
          p_rate_per_box: item.ratePerBox,
          p_sale_type: item.saleType,
          p_created_by: item.createdBy,
        });
      }
    }

    const syncedIds = new Set(queued.map((q) => q.clientOfflineId));
    for (const item of queued) {
      if (item.id !== undefined) {
        await offlineDb.offlineSlips.update(item.id, { status: 'synced' });
      }
    }

    setState((prev) => ({
      ...prev,
      slips: prev.slips.map((s) =>
        s.clientOfflineId && syncedIds.has(s.clientOfflineId) ? { ...s, synced: true } : s
      ),
      auditLogs: [
        {
          id: `aud-${Date.now()}`,
          tableName: 'small_slips',
          recordId: 'offline-batch',
          action: 'OFFLINE_SYNC',
          details: `Synchronized ${queued.length} offline slip(s) to cloud server`,
          performedBy: prev.users.find((u) => u.id === prev.activeUserId)?.name || 'System',
          branchCode:
            prev.branches.find(
              (b) => b.id === prev.users.find((u) => u.id === prev.activeUserId)?.branchId
            )?.code || 'HO',
          createdAt: new Date().toISOString(),
        },
        ...prev.auditLogs,
      ],
    }));

    await refreshQueueCount();
    return queued.length;
  }, [isEffectiveOffline, refreshQueueCount]);

  // Auto-sync whenever connectivity is restored
  useEffect(() => {
    if (!isEffectiveOffline) {
      syncOfflineQueue();
    }
  }, [isEffectiveOffline, syncOfflineQueue]);

  const activeUser =
    authenticatedUser ||
    state.users.find((u) => u.id === state.activeUserId) ||
    state.users[0];
  const activeBranch =
    state.branches.find((b) => b.id === activeUser.branchId) || state.branches[0];

  const setActiveUserId = (userId: string) => {
    setState((prev) => ({ ...prev, activeUserId: userId }));
  };

  const dispatchStockTransfer: ErpContextValue['dispatchStockTransfer'] = ({
    fromBranchId,
    toBranchId,
    productId,
    quantityBoxes,
    notes,
  }) => {
    if (fromBranchId === toBranchId) {
      return { ok: false, message: 'Source and destination branch must be different.' };
    }
    if (quantityBoxes <= 0) {
      return { ok: false, message: 'Quantity must be greater than 0.' };
    }

    const srcInv = state.inventory.find(
      (i) => i.branchId === fromBranchId && i.productId === productId
    );
    if (!srcInv || srcInv.quantityBoxes < quantityBoxes) {
      return { ok: false, message: 'Insufficient stock in source branch.' };
    }

    const fromBranch = state.branches.find((b) => b.id === fromBranchId)!;
    const toBranch = state.branches.find((b) => b.id === toBranchId)!;
    const product = state.products.find((p) => p.id === productId)!;
    const transferNo = `${fromBranch.code}-TRF-2026-${String(state.transfers.length + 1).padStart(3, '0')}`;
    const id = `trf-${Date.now()}`;
    const now = new Date().toISOString();

    setState((prev) => ({
      ...prev,
      inventory: prev.inventory.map((inv) =>
        inv.branchId === fromBranchId && inv.productId === productId
          ? { ...inv, quantityBoxes: inv.quantityBoxes - quantityBoxes, updatedAt: now }
          : inv
      ),
      transfers: [
        {
          id,
          transferNo,
          fromBranchId,
          toBranchId,
          productId,
          quantityBoxes,
          status: 'dispatched',
          notes,
          dispatchedBy: activeUser.name,
          dispatchedAt: now,
        },
        ...prev.transfers,
      ],
      auditLogs: [
        {
          id: `aud-${Date.now()}`,
          tableName: 'stock_transfers',
          recordId: id,
          action: 'DISPATCH_STOCK',
          details: `Dispatched ${quantityBoxes} boxes of ${product.name} from ${fromBranch.code} to ${toBranch.code}`,
          performedBy: activeUser.name,
          branchCode: fromBranch.code,
          createdAt: now,
        },
        ...prev.auditLogs,
      ],
    }));

    return { ok: true, message: `Dispatched ${transferNo} (${quantityBoxes} boxes) to ${toBranch.name}.` };
  };

  const receiveStockTransfer: ErpContextValue['receiveStockTransfer'] = (transferId) => {
    const trf = state.transfers.find((t) => t.id === transferId);
    if (!trf || trf.status !== 'dispatched') {
      return { ok: false, message: 'Transfer not found or already received.' };
    }

    const toBranch = state.branches.find((b) => b.id === trf.toBranchId)!;
    const product = state.products.find((p) => p.id === trf.productId)!;
    const now = new Date().toISOString();

    setState((prev) => {
      const exists = prev.inventory.some(
        (i) => i.branchId === trf.toBranchId && i.productId === trf.productId
      );
      const nextInventory = exists
        ? prev.inventory.map((i) =>
            i.branchId === trf.toBranchId && i.productId === trf.productId
              ? { ...i, quantityBoxes: i.quantityBoxes + trf.quantityBoxes, updatedAt: now }
              : i
          )
        : [
            ...prev.inventory,
            {
              branchId: trf.toBranchId,
              productId: trf.productId,
              quantityBoxes: trf.quantityBoxes,
              updatedAt: now,
            },
          ];

      return {
        ...prev,
        inventory: nextInventory,
        transfers: prev.transfers.map((t) =>
          t.id === transferId
            ? { ...t, status: 'received', receivedBy: activeUser.name, receivedAt: now }
            : t
        ),
        auditLogs: [
          {
            id: `aud-${Date.now()}`,
            tableName: 'stock_transfers',
            recordId: transferId,
            action: 'RECEIVE_STOCK',
            details: `${toBranch.name} confirmed receipt of ${trf.quantityBoxes} boxes (${product.name})`,
            performedBy: activeUser.name,
            branchCode: toBranch.code,
            createdAt: now,
          },
          ...prev.auditLogs,
        ],
      };
    });

    return {
      ok: true,
      message: `${toBranch.name} inventory updated (+${trf.quantityBoxes} boxes).`,
    };
  };

  const createSmallSlip: ErpContextValue['createSmallSlip'] = async ({
    branchId,
    customerId,
    productId,
    quantityBoxes,
    ratePerBox,
    saleType,
  }) => {
    if (quantityBoxes <= 0) return { ok: false, message: 'Quantity must be greater than 0.' };
    const inv = state.inventory.find((i) => i.branchId === branchId && i.productId === productId);
    if (!inv || inv.quantityBoxes < quantityBoxes) {
      return { ok: false, message: 'Insufficient stock at selected branch.' };
    }

    const branch = state.branches.find((b) => b.id === branchId)!;
    const customer = state.customers.find((c) => c.id === customerId)!;
    const now = new Date().toISOString();
    const seq = String(state.slips.filter((s) => s.branchId === branchId).length + 1).padStart(4, '0');
    const slipNo = isEffectiveOffline
      ? `${branch.code}-OFF-${seq}`
      : `${branch.code}-SL-2026-${seq}`;
    const clientOfflineId = `off-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const id = `slp-${Date.now()}`;
    const totalAmount = quantityBoxes * ratePerBox;

    if (isEffectiveOffline) {
      await offlineDb.offlineSlips.add({
        clientOfflineId,
        slipNo,
        branchId,
        customerId,
        productId,
        quantityBoxes,
        ratePerBox,
        saleType,
        createdBy: activeUser.name,
        createdAt: now,
        status: 'queued',
      });
      await refreshQueueCount();
    }

    setState((prev) => ({
      ...prev,
      inventory: prev.inventory.map((i) =>
        i.branchId === branchId && i.productId === productId
          ? { ...i, quantityBoxes: i.quantityBoxes - quantityBoxes, updatedAt: now }
          : i
      ),
      slips: [
        {
          id,
          slipNo,
          clientOfflineId: isEffectiveOffline ? clientOfflineId : undefined,
          branchId,
          customerId,
          productId,
          quantityBoxes,
          ratePerBox,
          totalAmount,
          saleType,
          status: 'pending',
          synced: !isEffectiveOffline,
          createdBy: activeUser.name,
          createdAt: now,
        },
        ...prev.slips,
      ],
      pendingLedger: [
        {
          id: `pl-${Date.now()}`,
          branchId,
          customerId,
          slipId: id,
          entryType: 'debit',
          amount: totalAmount,
          description: `Small Slip ${slipNo} (${saleType}) - ${customer.name}`,
          createdAt: now,
        },
        ...prev.pendingLedger,
      ],
      auditLogs: [
        {
          id: `aud-${Date.now()}`,
          tableName: 'small_slips',
          recordId: id,
          action: isEffectiveOffline ? 'CREATE_SLIP_OFFLINE' : 'CREATE_SLIP',
          details: `Generated ${slipNo} for ${quantityBoxes} boxes (₹${totalAmount.toLocaleString('en-IN')})`,
          performedBy: activeUser.name,
          branchCode: branch.code,
          createdAt: now,
        },
        ...prev.auditLogs,
      ],
    }));

    return {
      ok: true,
      message: isEffectiveOffline
        ? `Slip ${slipNo} saved offline & queued for sync.`
        : `Slip ${slipNo} created & Pending Slip Ledger updated.`,
    };
  };

  const cancelSmallSlip: ErpContextValue['cancelSmallSlip'] = (slipId, reason) => {
    const slip = state.slips.find((s) => s.id === slipId);
    if (!slip || slip.status !== 'pending') {
      return { ok: false, message: 'Only pending slips can be cancelled.' };
    }
    if (!reason.trim()) {
      return { ok: false, message: 'Cancellation reason is mandatory for audit trail.' };
    }

    const branch = state.branches.find((b) => b.id === slip.branchId)!;
    const now = new Date().toISOString();

    setState((prev) => ({
      ...prev,
      inventory: prev.inventory.map((i) =>
        i.branchId === slip.branchId && i.productId === slip.productId
          ? { ...i, quantityBoxes: i.quantityBoxes + slip.quantityBoxes, updatedAt: now }
          : i
      ),
      slips: prev.slips.map((s) =>
        s.id === slipId ? { ...s, status: 'cancelled', cancelReason: reason } : s
      ),
      pendingLedger: [
        {
          id: `pl-rev-${Date.now()}`,
          branchId: slip.branchId,
          customerId: slip.customerId,
          slipId: slip.id,
          entryType: 'reversal',
          amount: slip.totalAmount,
          description: `Cancelled ${slip.slipNo}: ${reason}`,
          createdAt: now,
        },
        ...prev.pendingLedger,
      ],
      auditLogs: [
        {
          id: `aud-${Date.now()}`,
          tableName: 'small_slips',
          recordId: slipId,
          action: 'CANCEL_SLIP',
          details: `Cancelled ${slip.slipNo} (Reason: ${reason}). Stock restored.`,
          performedBy: activeUser.name,
          branchCode: branch.code,
          createdAt: now,
        },
        ...prev.auditLogs,
      ],
    }));

    return { ok: true, message: `Slip ${slip.slipNo} cancelled (preserved in audit log).` };
  };

  const convertSlipsToFinalBill: ErpContextValue['convertSlipsToFinalBill'] = ({
    slipIds,
    billType,
    paymentMode,
    payAmount = 0,
    referenceNo,
    eWayBillNo,
  }) => {
    const selectedSlips = state.slips.filter(
      (s) => slipIds.includes(s.id) && s.status === 'pending'
    );
    if (selectedSlips.length === 0) {
      return { ok: false, message: 'Select at least one pending slip.' };
    }

    const first = selectedSlips[0];
    const sameCustomer = selectedSlips.every((s) => s.customerId === first.customerId);
    if (!sameCustomer) {
      return { ok: false, message: 'All selected slips must belong to the same customer.' };
    }

    const branch = state.branches.find((b) => b.id === first.branchId)!;
    const customer = state.customers.find((c) => c.id === first.customerId)!;
    const subtotal = selectedSlips.reduce((sum, s) => sum + s.totalAmount, 0);
    const gstAmount = billType === 'tax_invoice' ? Math.round(subtotal * 0.05) : 0;
    const totalAmount = subtotal + gstAmount;
    const appliedPay = Math.min(Math.max(0, payAmount), totalAmount);

    const now = new Date().toISOString();
    const dueDate = new Date(Date.now() + customer.creditDays * 86400000)
      .toISOString()
      .slice(0, 10);
    const billNo = `${branch.code}-${billType === 'tax_invoice' ? 'INV' : 'CB'}-2026-${String(
      state.bills.length + 1
    ).padStart(4, '0')}`;
    const billId = `bill-${Date.now()}`;
    const billStatus =
      appliedPay >= totalAmount ? 'paid' : appliedPay > 0 ? 'partial' : 'unpaid';

    const newPayment: Payment | null =
      appliedPay > 0 && paymentMode
        ? {
            id: `pay-${Date.now()}`,
            paymentNo: `${branch.code}-PAY-2026-${String(state.payments.length + 1).padStart(4, '0')}`,
            branchId: branch.id,
            customerId: customer.id,
            billId,
            paymentMode,
            referenceNo,
            amount: appliedPay,
            receivedBy: activeUser.name,
            receivedAt: now,
          }
        : null;

    setState((prev) => ({
      ...prev,
      slips: prev.slips.map((s) =>
        slipIds.includes(s.id) ? { ...s, status: 'converted' } : s
      ),
      bills: [
        {
          id: billId,
          billNo,
          billType,
          branchId: branch.id,
          customerId: customer.id,
          slipIds,
          subtotal,
          gstAmount,
          totalAmount,
          paidAmount: appliedPay,
          dueDate,
          status: billStatus,
          eWayBillNo: eWayBillNo || undefined,
          createdBy: activeUser.name,
          createdAt: now,
        },
        ...prev.bills,
      ],
      payments: newPayment ? [newPayment, ...prev.payments] : prev.payments,
      pendingLedger: [
        ...selectedSlips.map((s, idx) => ({
          id: `pl-conv-${Date.now()}-${idx}`,
          branchId: s.branchId,
          customerId: s.customerId,
          slipId: s.id,
          entryType: 'reversal' as const,
          amount: s.totalAmount,
          description: `Converted ${s.slipNo} → Final Bill ${billNo}`,
          createdAt: now,
        })),
        ...prev.pendingLedger,
      ],
      finalLedger: [
        ...(newPayment
          ? [
              {
                id: `fl-pay-${Date.now()}`,
                branchId: branch.id,
                customerId: customer.id,
                billId,
                paymentId: newPayment.id,
                entryType: 'credit' as const,
                paymentMode: newPayment.paymentMode,
                amount: newPayment.amount,
                description: `Payment ${newPayment.paymentNo} (${newPayment.paymentMode}) for ${billNo}`,
                createdAt: now,
              },
            ]
          : []),
        {
          id: `fl-bill-${Date.now()}`,
          branchId: branch.id,
          customerId: customer.id,
          billId,
          entryType: 'debit' as const,
          amount: totalAmount,
          description: `${billType === 'tax_invoice' ? 'Tax Invoice' : 'Cash Bill'} ${billNo} (${selectedSlips.length} slip(s))`,
          createdAt: now,
        },
        ...prev.finalLedger,
      ],
      auditLogs: [
        {
          id: `aud-${Date.now()}`,
          tableName: 'final_bills',
          recordId: billId,
          action: 'CONVERT_SLIP_TO_BILL',
          details: `Converted ${selectedSlips.map((s) => s.slipNo).join(', ')} → ${billNo} (₹${totalAmount.toLocaleString('en-IN')})`,
          performedBy: activeUser.name,
          branchCode: branch.code,
          createdAt: now,
        },
        ...prev.auditLogs,
      ],
    }));

    return { ok: true, message: `Generated ${billNo} & posted to Final Ledger.` };
  };

  const recordPayment: ErpContextValue['recordPayment'] = ({
    billId,
    paymentMode,
    amount,
    referenceNo,
  }) => {
    const bill = state.bills.find((b) => b.id === billId);
    if (!bill) return { ok: false, message: 'Bill not found.' };
    const remaining = bill.totalAmount - bill.paidAmount;
    if (amount <= 0 || amount > remaining) {
      return { ok: false, message: `Enter amount between ₹1 and ₹${remaining.toLocaleString('en-IN')}.` };
    }

    const branch = state.branches.find((b) => b.id === bill.branchId)!;
    const now = new Date().toISOString();
    const paymentId = `pay-${Date.now()}`;
    const paymentNo = `${branch.code}-PAY-2026-${String(state.payments.length + 1).padStart(4, '0')}`;
    const newPaid = bill.paidAmount + amount;

    setState((prev) => ({
      ...prev,
      bills: prev.bills.map((b) =>
        b.id === billId
          ? {
              ...b,
              paidAmount: newPaid,
              status: newPaid >= b.totalAmount ? 'paid' : 'partial',
            }
          : b
      ),
      payments: [
        {
          id: paymentId,
          paymentNo,
          branchId: bill.branchId,
          customerId: bill.customerId,
          billId,
          paymentMode,
          referenceNo,
          amount,
          receivedBy: activeUser.name,
          receivedAt: now,
        },
        ...prev.payments,
      ],
      finalLedger: [
        {
          id: `fl-${Date.now()}`,
          branchId: bill.branchId,
          customerId: bill.customerId,
          billId,
          paymentId,
          entryType: 'credit',
          paymentMode,
          amount,
          description: `Payment ${paymentNo} (${paymentMode}${referenceNo ? ` · ${referenceNo}` : ''}) against ${bill.billNo}`,
          createdAt: now,
        },
        ...prev.finalLedger,
      ],
      auditLogs: [
        {
          id: `aud-${Date.now()}`,
          tableName: 'payments',
          recordId: paymentId,
          action: 'RECORD_PAYMENT',
          details: `Received ₹${amount.toLocaleString('en-IN')} via ${paymentMode} for ${bill.billNo}`,
          performedBy: activeUser.name,
          branchCode: branch.code,
          createdAt: now,
        },
        ...prev.auditLogs,
      ],
    }));

    return { ok: true, message: `Recorded ${paymentNo} (₹${amount.toLocaleString('en-IN')}).` };
  };

  const toggleUserPermission: ErpContextValue['toggleUserPermission'] = (userId, key) => {
    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === userId
          ? { ...u, permissions: { ...u.permissions, [key]: !u.permissions[key] } }
          : u
      ),
    }));
  };

  const addHoStockInward: ErpContextValue['addHoStockInward'] = ({
    productId,
    quantityBoxes,
    notes,
  }) => {
    if (quantityBoxes <= 0) return { ok: false, message: 'Quantity must be greater than 0.' };
    const prod = state.products.find((p) => p.id === productId);
    if (!prod) return { ok: false, message: 'Product not found.' };
    const now = new Date().toISOString();

    setState((prev) => {
      const exists = prev.inventory.some(
        (i) => i.branchId === 'br-ho' && i.productId === productId
      );
      const nextInventory = exists
        ? prev.inventory.map((i) =>
            i.branchId === 'br-ho' && i.productId === productId
              ? { ...i, quantityBoxes: i.quantityBoxes + quantityBoxes, updatedAt: now }
              : i
          )
        : [
            ...prev.inventory,
            { branchId: 'br-ho', productId, quantityBoxes, updatedAt: now },
          ];
      return {
        ...prev,
        inventory: nextInventory,
        auditLogs: [
          {
            id: `aud-${Date.now()}`,
            tableName: 'branch_inventory',
            recordId: productId,
            action: 'HO_STOCK_INWARD',
            details: `Added +${quantityBoxes} boxes of ${prod.name} to HO${notes ? ` (${notes})` : ''}`,
            performedBy: activeUser.name,
            branchCode: 'HO',
            createdAt: now,
          },
          ...prev.auditLogs,
        ],
      };
    });

    return { ok: true, message: `Added +${quantityBoxes} boxes of ${prod.name} to Head Office.` };
  };

  const addBranch: ErpContextValue['addBranch'] = async ({ code, name, city, gstin }) => {
    const cleanCode = code.trim().toUpperCase();
    const cleanName = name.trim();
    const cleanCity = city.trim();
    if (!cleanCode || !cleanName || !cleanCity) {
      return { ok: false, message: 'Branch Code, Name, and City are required.' };
    }
    if (state.branches.some((b) => b.code.toUpperCase() === cleanCode)) {
      return { ok: false, message: `Branch code ${cleanCode} already exists.` };
    }

    let id = `br-${cleanCode.toLowerCase()}-${Date.now()}`;
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('branches')
        .insert({
          code: cleanCode,
          name: cleanName,
          city: cleanCity,
          gstin: gstin.trim().toUpperCase() || null,
          is_head_office: false,
        })
        .select('id')
        .single();
      if (error) return { ok: false, message: error.message };
      if (data?.id) id = data.id;
    }

    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      branches: [
        ...prev.branches,
        {
          id,
          code: cleanCode,
          name: cleanName,
          city: cleanCity,
          gstin: gstin.trim().toUpperCase(),
          isHeadOffice: false,
        },
      ],
      auditLogs: [
        {
          id: `aud-${Date.now()}`,
          tableName: 'branches',
          recordId: id,
          action: 'CREATE_BRANCH',
          details: `Added new branch ${cleanCode} — ${cleanName} (${cleanCity})`,
          performedBy: activeUser.name,
          branchCode: activeBranch.code,
          createdAt: now,
        },
        ...prev.auditLogs,
      ],
    }));

    return { ok: true, message: `Branch ${cleanName} (${cleanCode}) added.` };
  };

  const addProduct: ErpContextValue['addProduct'] = (params) => {
    if (!params.sku.trim() || !params.name.trim()) {
      return { ok: false, message: 'SKU and Product Name are required.' };
    }
    const id = `prd-${Date.now()}`;
    setState((prev) => ({
      ...prev,
      products: [...prev.products, { ...params, id }],
      auditLogs: [
        {
          id: `aud-${Date.now()}`,
          tableName: 'products',
          recordId: id,
          action: 'CREATE_PRODUCT',
          details: `Added SKU ${params.sku} — ${params.name}`,
          performedBy: activeUser.name,
          branchCode: activeBranch.code,
          createdAt: new Date().toISOString(),
        },
        ...prev.auditLogs,
      ],
    }));
    return { ok: true, message: `Product ${params.name} added.` };
  };

  const addCustomer: ErpContextValue['addCustomer'] = (params) => {
    if (!params.name.trim()) return { ok: false, message: 'Customer name is required.' };
    const id = `cust-${Date.now()}`;
    setState((prev) => ({
      ...prev,
      customers: [...prev.customers, { ...params, id }],
      auditLogs: [
        {
          id: `aud-${Date.now()}`,
          tableName: 'customers',
          recordId: id,
          action: 'CREATE_CUSTOMER',
          details: `Added customer ${params.name} (${params.creditDays}d credit)`,
          performedBy: activeUser.name,
          branchCode: activeBranch.code,
          createdAt: new Date().toISOString(),
        },
        ...prev.auditLogs,
      ],
    }));
    return { ok: true, message: `Customer ${params.name} added.` };
  };

  const applyOverdueInterest: ErpContextValue['applyOverdueInterest'] = (billId) => {
    const bill = state.bills.find((b) => b.id === billId);
    if (!bill) return { ok: false, message: 'Bill not found.' };
    const cust = state.customers.find((c) => c.id === bill.customerId);
    const outstanding = bill.totalAmount - bill.paidAmount;
    const dueMs = new Date(bill.dueDate).getTime();
    const overdueDays =
      outstanding > 0 && Date.now() > dueMs
        ? Math.floor((Date.now() - dueMs) / 86400000)
        : 0;
    if (overdueDays <= 0) {
      return { ok: false, message: 'This bill has no overdue days.' };
    }
    const rate = cust?.interestRatePa ?? 18;
    const interest = Math.round((outstanding * (rate / 100) * overdueDays) / 365);
    if (interest <= 0) return { ok: false, message: 'Accrued interest is ₹0.' };

    const now = new Date().toISOString();
    const br = state.branches.find((b) => b.id === bill.branchId)!;

    setState((prev) => ({
      ...prev,
      bills: prev.bills.map((b) =>
        b.id === billId ? { ...b, totalAmount: b.totalAmount + interest } : b
      ),
      finalLedger: [
        {
          id: `fl-int-${Date.now()}`,
          branchId: bill.branchId,
          customerId: bill.customerId,
          billId,
          entryType: 'interest_debit',
          amount: interest,
          description: `Overdue interest (${overdueDays}d @ ${rate}% p.a.) on ${bill.billNo}`,
          createdAt: now,
        },
        ...prev.finalLedger,
      ],
      auditLogs: [
        {
          id: `aud-${Date.now()}`,
          tableName: 'final_ledger',
          recordId: billId,
          action: 'POST_OVERDUE_INTEREST',
          details: `Posted ₹${interest.toLocaleString('en-IN')} overdue interest on ${bill.billNo}`,
          performedBy: activeUser.name,
          branchCode: br.code,
          createdAt: now,
        },
        ...prev.auditLogs,
      ],
    }));

    return { ok: true, message: `Posted ₹${interest.toLocaleString('en-IN')} interest to Final Ledger.` };
  };

  const signInWithSupabase: ErpContextValue['signInWithSupabase'] = async (email, password) => {
    if (!isSupabaseConfigured || !supabase) {
      return { ok: false, message: 'Supabase .env not configured. Running in Demo Mode.' };
    }
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return { ok: false, message: error.message };
    return { ok: true, message: `Signed in as ${email}` };
  };

  const signOutSupabase = async () => {
    if (supabase) await supabase.auth.signOut();
  };

  const generateEWayBill: ErpContextValue['generateEWayBill'] = async (billId) => {
    const bill = state.bills.find((b) => b.id === billId);
    if (!bill) return { ok: false, message: 'Bill not found.' };
    if (bill.billType !== 'tax_invoice') {
      return { ok: false, message: 'E-Way Bill is only applicable to GST Tax Invoices.' };
    }

    const branch = state.branches.find((b) => b.id === bill.branchId)!;
    const customer = state.customers.find((c) => c.id === bill.customerId)!;
    let ewbNo = `EWB-${Date.now().toString().slice(-12)}`;

    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.functions.invoke('eway-bill', {
        body: {
          billNo: bill.billNo,
          fromGstin: branch.gstin,
          toGstin: customer.gstin,
          totalValue: bill.totalAmount,
          hsnCode: '08062010',
        },
      });
      if (error) return { ok: false, message: error.message };
      if (data?.eWayBillNo) ewbNo = data.eWayBillNo;
    }

    setState((prev) => ({
      ...prev,
      bills: prev.bills.map((b) => (b.id === billId ? { ...b, eWayBillNo: ewbNo } : b)),
      auditLogs: [
        {
          id: `aud-${Date.now()}`,
          tableName: 'final_bills',
          recordId: billId,
          action: 'GENERATE_EWAY_BILL',
          details: `Generated E-Way Bill ${ewbNo} for ${bill.billNo}`,
          performedBy: activeUser.name,
          branchCode: branch.code,
          createdAt: new Date().toISOString(),
        },
        ...prev.auditLogs,
      ],
    }));

    return { ok: true, message: `Generated E-Way Bill ${ewbNo} for ${bill.billNo}.` };
  };

  const resetDemoData = async () => {
    await offlineDb.offlineSlips.clear();
    await refreshQueueCount();
    const fresh = getDefaultState();
    setState(fresh);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
  };

  return (
    <ErpContext.Provider
      value={{
        ...state,
        activeUser,
        activeBranch,
        isOfflineSimulated,
        isBrowserOnline,
        isEffectiveOffline,
        offlineQueueCount,
        supabaseConnected: isSupabaseConfigured,
        setActiveUserId,
        setOfflineSimulated,
        syncOfflineQueue,
        dispatchStockTransfer,
        receiveStockTransfer,
        createSmallSlip,
        cancelSmallSlip,
        convertSlipsToFinalBill,
        recordPayment,
        toggleUserPermission,
        addHoStockInward,
        addBranch,
        addProduct,
        addCustomer,
        applyOverdueInterest,
        generateEWayBill,
        supabaseUserEmail,
        signInWithSupabase,
        signOutSupabase,
        resetDemoData,
      }}
    >
      {children}
    </ErpContext.Provider>
  );
};

export function useErp() {
  const ctx = useContext(ErpContext);
  if (!ctx) throw new Error('useErp must be used inside ErpProvider');
  return ctx;
}
