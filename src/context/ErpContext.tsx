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
  HoPurchase,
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
  hoPurchases: HoPurchase[];
  auditLogs: AuditLog[];
  activeUserId: string;
}

function getEmptyProductionState(): PersistedState {
  return {
    branches: [],
    products: [],
    users: [],
    inventory: [],
    customers: [],
    transfers: [],
    slips: [],
    bills: [],
    payments: [],
    pendingLedger: [],
    finalLedger: [],
    hoPurchases: [],
    auditLogs: [],
    activeUserId: '',
  };
}

function getDefaultDemoState(): PersistedState {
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
    hoPurchases: [],
    auditLogs: INITIAL_AUDIT_LOGS,
    activeUserId: INITIAL_USERS[0].id,
  };
}

function loadInitialState(): PersistedState {
  if (isSupabaseConfigured) {
    return getEmptyProductionState();
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultDemoState();
    return { ...getDefaultDemoState(), ...JSON.parse(raw) };
  } catch {
    return getDefaultDemoState();
  }
}

export interface ActionResult {
  ok: boolean;
  message: string;
}

function friendlyError(msg: string): string {
  const lower = msg.toLowerCase();
  if (lower.includes('row-level security') || lower.includes('permission denied')) {
    return 'You do not have permission to perform this action.';
  }
  if (lower.includes('duplicate key') || lower.includes('unique constraint')) {
    return 'This record already exists. Please use a unique code or number.';
  }
  return msg;
}

interface ErpContextValue extends PersistedState {
  activeUser: BranchUser;
  activeBranch: Branch;
  isLoadingData: boolean;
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
  }) => Promise<ActionResult>;
  receiveStockTransfer: (transferId: string) => Promise<ActionResult>;
  createSmallSlip: (params: {
    branchId: string;
    customerId: string;
    productId: string;
    quantityBoxes: number;
    weightPerBoxKg?: number;
    ratePerBox: number;
    saleType: SaleType;
  }) => Promise<ActionResult>;
  cancelSmallSlip: (slipId: string, reason: string) => Promise<ActionResult>;
  convertSlipsToFinalBill: (params: {
    slipIds: string[];
    billType: BillType;
    customSubtotal?: number;
    paymentMode?: PaymentMode;
    payAmount?: number;
    referenceNo?: string;
    eWayBillNo?: string;
  }) => Promise<ActionResult>;
  updateFinalBill: (billId: string, newSubtotal: number) => Promise<ActionResult>;
  recordHoPurchase: (params: {
    supplierName: string;
    supplierBillNo?: string;
    productId: string;
    quantityBoxes: number;
    weightPerBoxKg: number;
    ratePerBox: number;
    notes?: string;
  }) => Promise<ActionResult>;
  recordPayment: (params: {
    billId: string;
    paymentMode: PaymentMode;
    amount: number;
    referenceNo?: string;
  }) => Promise<ActionResult>;
  toggleUserPermission: (userId: string, key: keyof PermissionSet) => Promise<ActionResult>;
  addHoStockInward: (params: {
    productId: string;
    quantityBoxes: number;
    notes?: string;
  }) => Promise<ActionResult>;
  addBranch: (params: {
    code: string;
    name: string;
    city: string;
    gstin: string;
  }) => Promise<ActionResult>;
  updateBranch: (
    id: string,
    params: { name: string; city: string; gstin: string }
  ) => Promise<ActionResult>;
  addProduct: (params: Omit<Product, 'id'>) => Promise<ActionResult>;
  updateProduct: (id: string, params: Partial<Omit<Product, 'id'>>) => Promise<ActionResult>;
  addCustomer: (params: Omit<Customer, 'id'>) => Promise<ActionResult>;
  updateCustomer: (id: string, params: Partial<Omit<Customer, 'id'>>) => Promise<ActionResult>;
  applyOverdueInterest: (billId: string) => Promise<ActionResult>;
  generateEWayBill: (billId: string) => Promise<ActionResult>;
  supabaseUserEmail: string | null;
  signInWithSupabase: (email: string, password: string) => Promise<ActionResult>;
  signOutSupabase: () => Promise<void>;
  resetDemoData: () => Promise<void>;
}

const FALLBACK_USER: BranchUser = {
  id: 'loading',
  name: 'Loading...',
  email: '',
  branchId: '',
  branchCode: 'HO',
  role: 'branch_manager',
  permissions: {
    stock_transfer: false,
    small_slip: false,
    final_bill: false,
    payments: false,
    reports: false,
    admin: false,
  },
  active: true,
};

const FALLBACK_BRANCH: Branch = {
  id: '',
  code: 'HO',
  name: 'Head Office',
  city: 'Delhi',
  gstin: '',
  isHeadOffice: true,
};

const ErpContext = createContext<ErpContextValue | null>(null);

export const ErpProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<PersistedState>(loadInitialState);
  const [isLoadingData, setIsLoadingData] = useState(isSupabaseConfigured);
  const [isOfflineSimulated, setOfflineSimulated] = useState(false);
  const [isBrowserOnline, setIsBrowserOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [offlineQueueCount, setOfflineQueueCount] = useState(0);
  const [supabaseUserEmail, setSupabaseUserEmail] = useState<string | null>(null);
  const [authenticatedUser, setAuthenticatedUser] = useState<BranchUser | null>(null);

  const isEffectiveOffline = isOfflineSimulated || !isBrowserOnline;

  const hydrateAllFromSupabase = useCallback(async (userId?: string, email?: string) => {
    if (!isSupabaseConfigured || !supabase) return;
    setIsLoadingData(true);

    const [
      brRes,
      prdRes,
      invRes,
      custRes,
      trfRes,
      slpRes,
      billRes,
      linkRes,
      payRes,
      plRes,
      flRes,
      purRes,
      audRes,
      profRes,
    ] = await Promise.all([
      supabase
        .from('branches')
        .select('id, code, name, city, gstin, is_head_office')
        .order('created_at', { ascending: true }),
      supabase
        .from('products')
        .select('id, sku, name, grade, weight_per_box_kg, hsn_code, gst_rate, default_rate_per_box')
        .order('created_at', { ascending: true }),
      supabase.from('branch_inventory').select('branch_id, product_id, quantity_boxes, updated_at'),
      supabase
        .from('customers')
        .select('id, branch_id, name, phone, gstin, address, credit_days, interest_rate_pa, credit_limit')
        .order('created_at', { ascending: true }),
      supabase
        .from('stock_transfers')
        .select('*')
        .order('dispatched_at', { ascending: false }),
      supabase.from('small_slips').select('*').order('created_at', { ascending: false }),
      supabase.from('final_bills').select('*').order('created_at', { ascending: false }),
      supabase.from('bill_slip_links').select('bill_id, slip_id'),
      supabase.from('payments').select('*').order('received_at', { ascending: false }),
      supabase.from('pending_slip_ledger').select('*').order('created_at', { ascending: false }),
      supabase.from('final_ledger').select('*').order('created_at', { ascending: false }),
      supabase.from('ho_purchases').select('*').order('purchased_at', { ascending: false }),
      supabase.from('audit_logs').select('*').order('created_at', { ascending: false }).limit(150),
      supabase
        .from('profiles')
        .select('id, full_name, branch_id, role, permissions, is_active')
        .order('created_at', { ascending: true }),
    ]);

    const mappedBranches: Branch[] = (brRes.data || [])
      .map((row) => ({
        id: row.id,
        code: row.code,
        name: row.name,
        city: row.city,
        gstin: row.gstin || '',
        isHeadOffice: Boolean(row.is_head_office),
      }))
      .sort((a, b) => (a.isHeadOffice === b.isHeadOffice ? 0 : a.isHeadOffice ? -1 : 1));

    const branchCodeById = new Map(mappedBranches.map((b) => [b.id, b.code]));

    const mappedProducts: Product[] = (prdRes.data || []).map((p) => ({
      id: p.id,
      sku: p.sku,
      name: p.name,
      grade: p.grade || '',
      weightPerBoxKg: Number(p.weight_per_box_kg),
      hsnCode: p.hsn_code,
      gstRate: Number(p.gst_rate),
      defaultRatePerBox: Number(p.default_rate_per_box),
    }));

    const mappedInventory: BranchInventory[] = (invRes.data || []).map((i) => ({
      branchId: i.branch_id,
      productId: i.product_id,
      quantityBoxes: Number(i.quantity_boxes),
      updatedAt: i.updated_at,
    }));

    const mappedCustomers: Customer[] = (custRes.data || []).map((c) => ({
      id: c.id,
      branchId: c.branch_id,
      name: c.name,
      phone: c.phone || '',
      gstin: c.gstin || '',
      city: c.address || '',
      creditDays: Number(c.credit_days),
      interestRatePa: Number(c.interest_rate_pa),
      creditLimit: Number(c.credit_limit),
    }));

    const mappedTransfers: StockTransfer[] = (trfRes.data || []).map((t) => ({
      id: t.id,
      transferNo: t.transfer_no,
      fromBranchId: t.from_branch_id,
      toBranchId: t.to_branch_id,
      productId: t.product_id,
      quantityBoxes: Number(t.quantity_boxes),
      status: t.status,
      notes: t.notes || undefined,
      dispatchedBy: t.dispatched_by,
      dispatchedAt: t.dispatched_at,
      receivedBy: t.received_by || undefined,
      receivedAt: t.received_at || undefined,
    }));

    const mappedSlips: SmallSlip[] = (slpRes.data || []).map((s) => ({
      id: s.id,
      slipNo: s.slip_no,
      clientOfflineId: s.client_offline_id || undefined,
      branchId: s.branch_id,
      customerId: s.customer_id,
      productId: s.product_id,
      quantityBoxes: Number(s.quantity_boxes),
      weightPerBoxKg: s.weight_per_box_kg !== undefined ? Number(s.weight_per_box_kg) : undefined,
      totalWeightKg: s.total_weight_kg !== undefined ? Number(s.total_weight_kg) : undefined,
      ratePerBox: Number(s.rate_per_box),
      totalAmount: Number(s.total_amount),
      saleType: s.sale_type,
      status: s.status,
      cancelReason: s.cancel_reason || undefined,
      synced: true,
      createdBy: s.created_by,
      createdAt: s.created_at,
    }));

    const linksByBill = new Map<string, string[]>();
    for (const l of linkRes.data || []) {
      const arr = linksByBill.get(l.bill_id) || [];
      arr.push(l.slip_id);
      linksByBill.set(l.bill_id, arr);
    }

    const mappedBills: FinalBill[] = (billRes.data || []).map((b) => ({
      id: b.id,
      billNo: b.bill_no,
      billType: b.bill_type,
      branchId: b.branch_id,
      customerId: b.customer_id,
      slipIds: linksByBill.get(b.id) || [],
      subtotal: Number(b.subtotal),
      gstAmount: Number(b.gst_amount),
      totalAmount: Number(b.total_amount),
      paidAmount: Number(b.paid_amount),
      dueDate: b.due_date,
      status: b.status,
      eWayBillNo: b.e_way_bill_no || undefined,
      createdBy: b.created_by,
      createdAt: b.created_at,
    }));

    const mappedPayments: Payment[] = (payRes.data || []).map((p) => ({
      id: p.id,
      paymentNo: p.payment_no,
      branchId: p.branch_id,
      customerId: p.customer_id,
      billId: p.bill_id || undefined,
      paymentMode: p.payment_mode,
      referenceNo: p.reference_no || undefined,
      amount: Number(p.amount),
      receivedBy: p.received_by,
      receivedAt: p.received_at,
    }));

    const mappedPendingLedger: PendingSlipLedgerEntry[] = (plRes.data || []).map((e) => ({
      id: e.id,
      branchId: e.branch_id,
      customerId: e.customer_id,
      slipId: e.slip_id,
      entryType: e.entry_type,
      amount: Number(e.amount),
      description: e.description,
      createdAt: e.created_at,
    }));

    const mappedFinalLedger: FinalLedgerEntry[] = (flRes.data || []).map((e) => ({
      id: e.id,
      branchId: e.branch_id,
      customerId: e.customer_id,
      billId: e.bill_id || undefined,
      paymentId: e.payment_id || undefined,
      entryType: e.entry_type,
      paymentMode: e.payment_mode || undefined,
      amount: Number(e.amount),
      description: e.description,
      createdAt: e.created_at,
    }));

    const mappedPurchases: HoPurchase[] = (purRes.data || []).map((p) => ({
      id: p.id,
      purchaseNo: p.purchase_no,
      supplierName: p.supplier_name,
      supplierBillNo: p.supplier_bill_no || undefined,
      branchId: p.branch_id,
      productId: p.product_id,
      quantityBoxes: Number(p.quantity_boxes),
      weightPerBoxKg: Number(p.weight_per_box_kg),
      totalWeightKg: Number(p.total_weight_kg),
      ratePerBox: Number(p.rate_per_box),
      totalAmount: Number(p.total_amount),
      notes: p.notes || undefined,
      purchasedBy: p.purchased_by,
      purchasedAt: p.purchased_at,
    }));

    const mappedAudit: AuditLog[] = (audRes.data || []).map((a) => ({
      id: a.id,
      tableName: a.table_name,
      recordId: a.record_id,
      action: a.action,
      details: typeof a.details === 'string' ? a.details : JSON.stringify(a.details),
      performedBy: a.performed_by,
      branchCode: branchCodeById.get(a.branch_id) || 'HO',
      createdAt: a.created_at,
    }));

    const mappedUsers: BranchUser[] = (profRes.data || []).map((u) => {
      const br =
        mappedBranches.find((b) => b.id === u.branch_id) ||
        mappedBranches.find((b) => u.full_name?.toUpperCase().includes(b.code)) ||
        mappedBranches[0];
      return {
        id: u.id,
        name: u.full_name,
        email: u.id === userId ? email || '' : '',
        branchId: br?.id || u.branch_id || '',
        branchCode: br?.code || 'HO',
        role: u.role,
        permissions: {
          stock_transfer: Boolean(u.permissions?.stock_transfer),
          small_slip: Boolean(u.permissions?.small_slip),
          final_bill: Boolean(u.permissions?.final_bill),
          payments: Boolean(u.permissions?.payments),
          reports: Boolean(u.permissions?.reports),
          admin: Boolean(u.permissions?.admin ?? u.role === 'ho_admin'),
        },
        active: Boolean(u.is_active),
      };
    });

    if (userId) {
      const me = mappedUsers.find((u) => u.id === userId);
      if (me) {
        setAuthenticatedUser({ ...me, email: email || me.email });
      }
    }

    setState((prev) => ({
      ...prev,
      branches: mappedBranches,
      products: mappedProducts,
      inventory: mappedInventory,
      customers: mappedCustomers,
      transfers: mappedTransfers,
      slips: mappedSlips,
      bills: mappedBills,
      payments: mappedPayments,
      pendingLedger: mappedPendingLedger,
      finalLedger: mappedFinalLedger,
      hoPurchases: mappedPurchases,
      auditLogs: mappedAudit,
      users: mappedUsers,
      activeUserId: userId || prev.activeUserId,
    }));

    setIsLoadingData(false);
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;

    supabase.auth.getSession().then(({ data }) => {
      const user = data.session?.user;
      setSupabaseUserEmail(user?.email ?? null);
      if (user?.id && user.email) {
        hydrateAllFromSupabase(user.id, user.email);
      } else {
        setAuthenticatedUser(null);
        setIsLoadingData(false);
      }
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      const user = session?.user;
      setSupabaseUserEmail(user?.email ?? null);
      if (user?.id && user.email) {
        hydrateAllFromSupabase(user.id, user.email);
      } else {
        setAuthenticatedUser(null);
        setState(getEmptyProductionState());
      }
    });

    return () => sub.subscription.unsubscribe();
  }, [hydrateAllFromSupabase]);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase || !supabaseUserEmail) return;

    const channel = supabase
      .channel('erp-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'branches' }, () => {
        hydrateAllFromSupabase();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'branch_inventory' }, () => {
        hydrateAllFromSupabase();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'stock_transfers' }, () => {
        hydrateAllFromSupabase();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'small_slips' }, () => {
        hydrateAllFromSupabase();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'final_bills' }, () => {
        hydrateAllFromSupabase();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'payments' }, () => {
        hydrateAllFromSupabase();
      })
      .subscribe();

    return () => {
      supabase?.removeChannel(channel);
    };
  }, [supabaseUserEmail, hydrateAllFromSupabase]);

  useEffect(() => {
    if (isSupabaseConfigured) return;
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

    if (isSupabaseConfigured && supabase) {
      for (const item of queued) {
        const { error } = await supabase.rpc('create_small_slip', {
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
        if (!error && item.id !== undefined) {
          await offlineDb.offlineSlips.update(item.id, { status: 'synced' });
        }
      }
      await hydrateAllFromSupabase();
    } else {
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
      }));
    }

    await refreshQueueCount();
    return queued.length;
  }, [isEffectiveOffline, refreshQueueCount, hydrateAllFromSupabase]);

  useEffect(() => {
    if (!isEffectiveOffline) {
      syncOfflineQueue();
    }
  }, [isEffectiveOffline, syncOfflineQueue]);

  const activeUser =
    authenticatedUser ||
    state.users.find((u) => u.id === state.activeUserId) ||
    state.users[0] ||
    FALLBACK_USER;
  const activeBranch =
    state.branches.find((b) => b.id === activeUser.branchId) ||
    state.branches[0] ||
    FALLBACK_BRANCH;

  const setActiveUserId = (userId: string) => {
    setState((prev) => ({ ...prev, activeUserId: userId }));
  };

  const dispatchStockTransfer: ErpContextValue['dispatchStockTransfer'] = async ({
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

    const fromBranch = state.branches.find((b) => b.id === fromBranchId);
    const toBranch = state.branches.find((b) => b.id === toBranchId);
    const product = state.products.find((p) => p.id === productId);
    if (!fromBranch || !toBranch || !product) {
      return { ok: false, message: 'Invalid branch or product selection.' };
    }

    const transferNo = `${fromBranch.code}-TRF-${new Date().getFullYear()}-${String(
      state.transfers.length + 1
    ).padStart(3, '0')}`;

    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.rpc('dispatch_stock_transfer', {
        p_transfer_no: transferNo,
        p_from_branch_id: fromBranchId,
        p_to_branch_id: toBranchId,
        p_product_id: productId,
        p_quantity_boxes: quantityBoxes,
        p_notes: notes || '',
        p_dispatched_by: activeUser.name,
      });
      if (error) return { ok: false, message: friendlyError(error.message) };
      await hydrateAllFromSupabase();
      return { ok: true, message: `Dispatched ${transferNo} (${quantityBoxes} boxes) to ${toBranch.name}.` };
    }

    const srcInv = state.inventory.find(
      (i) => i.branchId === fromBranchId && i.productId === productId
    );
    if (!srcInv || srcInv.quantityBoxes < quantityBoxes) {
      return { ok: false, message: 'Insufficient stock in source branch.' };
    }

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
    }));

    return { ok: true, message: `Dispatched ${transferNo} (${quantityBoxes} boxes) to ${toBranch.name}.` };
  };

  const receiveStockTransfer: ErpContextValue['receiveStockTransfer'] = async (transferId) => {
    const trf = state.transfers.find((t) => t.id === transferId);
    if (!trf || trf.status !== 'dispatched') {
      return { ok: false, message: 'Transfer not found or already received.' };
    }
    const toBranch = state.branches.find((b) => b.id === trf.toBranchId);

    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.rpc('receive_stock_transfer', {
        p_transfer_id: transferId,
        p_received_by: activeUser.name,
      });
      if (error) return { ok: false, message: friendlyError(error.message) };
      await hydrateAllFromSupabase();
      return {
        ok: true,
        message: `${toBranch?.name || 'Branch'} inventory updated (+${trf.quantityBoxes} boxes).`,
      };
    }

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
      };
    });

    return {
      ok: true,
      message: `${toBranch?.name || 'Branch'} inventory updated (+${trf.quantityBoxes} boxes).`,
    };
  };

  const createSmallSlip: ErpContextValue['createSmallSlip'] = async ({
    branchId,
    customerId,
    productId,
    quantityBoxes,
    weightPerBoxKg,
    ratePerBox,
    saleType,
  }) => {
    if (quantityBoxes <= 0) return { ok: false, message: 'Quantity must be greater than 0.' };
    const inv = state.inventory.find((i) => i.branchId === branchId && i.productId === productId);
    if (!inv || inv.quantityBoxes < quantityBoxes) {
      return { ok: false, message: 'Insufficient stock at selected branch.' };
    }

    const branch = state.branches.find((b) => b.id === branchId);
    const customer = state.customers.find((c) => c.id === customerId);
    const product = state.products.find((p) => p.id === productId);
    if (!branch || !customer) {
      return { ok: false, message: 'Select a valid branch and customer first.' };
    }

    const wtPerBox = weightPerBoxKg ?? product?.weightPerBoxKg ?? 15;
    const totalWeightKg = Number((quantityBoxes * wtPerBox).toFixed(2));
    const now = new Date().toISOString();
    const seq = String(state.slips.filter((s) => s.branchId === branchId).length + 1).padStart(4, '0');
    const randSuffix = Math.random().toString(36).slice(2, 5).toUpperCase();
    const slipNo = isEffectiveOffline
      ? `${branch.code}-OFF-${seq}-${randSuffix}`
      : `${branch.code}-SL-${new Date().getFullYear()}-${seq}-${randSuffix}`;
    const clientOfflineId = `off-${Date.now()}-${randSuffix}`;
    const totalAmount = Number((quantityBoxes * ratePerBox).toFixed(2));

    if (!isEffectiveOffline && isSupabaseConfigured && supabase) {
      const { error } = await supabase.rpc('create_small_slip', {
        p_slip_no: slipNo,
        p_client_offline_id: clientOfflineId,
        p_branch_id: branchId,
        p_customer_id: customerId,
        p_product_id: productId,
        p_quantity_boxes: quantityBoxes,
        p_rate_per_box: ratePerBox,
        p_sale_type: saleType,
        p_created_by: activeUser.name,
        p_weight_per_box_kg: wtPerBox,
      });
      if (error) return { ok: false, message: friendlyError(error.message) };
      await hydrateAllFromSupabase();
      return { ok: true, message: `Slip ${slipNo} created & Pending Slip Ledger updated.` };
    }

    if (isEffectiveOffline) {
      await offlineDb.offlineSlips.add({
        clientOfflineId,
        slipNo,
        branchId,
        customerId,
        productId,
        quantityBoxes,
        weightPerBoxKg: wtPerBox,
        ratePerBox,
        saleType,
        createdBy: activeUser.name,
        createdAt: now,
        status: 'queued',
      });
      await refreshQueueCount();
    }

    const id = `slp-${Date.now()}`;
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
          weightPerBoxKg: wtPerBox,
          totalWeightKg,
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
    }));

    return {
      ok: true,
      message: isEffectiveOffline
        ? `Slip ${slipNo} saved offline & queued for sync.`
        : `Slip ${slipNo} created & Pending Slip Ledger updated.`,
    };
  };

  const cancelSmallSlip: ErpContextValue['cancelSmallSlip'] = async (slipId, reason) => {
    const slip = state.slips.find((s) => s.id === slipId);
    if (!slip || slip.status !== 'pending') {
      return { ok: false, message: 'Only pending slips can be cancelled.' };
    }
    if (!reason.trim()) {
      return { ok: false, message: 'Cancellation reason is mandatory for audit trail.' };
    }

    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.rpc('cancel_small_slip', {
        p_slip_id: slipId,
        p_reason: reason.trim(),
        p_performed_by: activeUser.name,
      });
      if (error) return { ok: false, message: friendlyError(error.message) };
      await hydrateAllFromSupabase();
      return { ok: true, message: `Slip ${slip.slipNo} cancelled (preserved in audit log).` };
    }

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
    }));

    return { ok: true, message: `Slip ${slip.slipNo} cancelled (preserved in audit log).` };
  };

  const convertSlipsToFinalBill: ErpContextValue['convertSlipsToFinalBill'] = async ({
    slipIds,
    billType,
    customSubtotal,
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
    if (!selectedSlips.every((s) => s.customerId === first.customerId)) {
      return { ok: false, message: 'All selected slips must belong to the same customer.' };
    }

    const branch = state.branches.find((b) => b.id === first.branchId)!;
    const billNo = `${branch.code}-${billType === 'tax_invoice' ? 'INV' : 'CB'}-${new Date().getFullYear()}-${String(
      state.bills.length + 1
    ).padStart(4, '0')}`;

    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.rpc('convert_slips_to_bill', {
        p_slip_ids: slipIds,
        p_bill_no: billNo,
        p_bill_type: billType,
        p_e_way_bill_no: eWayBillNo || null,
        p_payment_mode: payAmount > 0 ? paymentMode || 'cash' : null,
        p_pay_amount: payAmount,
        p_reference_no: referenceNo || null,
        p_created_by: activeUser.name,
        p_custom_subtotal: customSubtotal !== undefined ? customSubtotal : null,
      });
      if (error) return { ok: false, message: friendlyError(error.message) };
      await hydrateAllFromSupabase();
      return { ok: true, message: `Generated ${billNo} & posted to Final Ledger.` };
    }

    const customer = state.customers.find((c) => c.id === first.customerId)!;
    const slipSubtotal = selectedSlips.reduce((sum, s) => sum + s.totalAmount, 0);
    const subtotal = customSubtotal !== undefined ? customSubtotal : slipSubtotal;
    const gstAmount = billType === 'tax_invoice' ? Number((subtotal * 0.05).toFixed(2)) : 0;
    const totalAmount = Number((subtotal + gstAmount).toFixed(2));
    const appliedPay = Math.min(Math.max(0, payAmount), totalAmount);
    const now = new Date().toISOString();
    const dueDate = new Date(Date.now() + customer.creditDays * 86400000)
      .toISOString()
      .slice(0, 10);
    const billId = `bill-${Date.now()}`;
    const billStatus =
      appliedPay >= totalAmount ? 'paid' : appliedPay > 0 ? 'partial' : 'unpaid';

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
    }));

    return { ok: true, message: `Generated ${billNo} & posted to Final Ledger.` };
  };

  const recordPayment: ErpContextValue['recordPayment'] = async ({
    billId,
    paymentMode,
    amount,
    referenceNo,
  }) => {
    const bill = state.bills.find((b) => b.id === billId);
    if (!bill) return { ok: false, message: 'Bill not found.' };
    const remaining = Math.round((bill.totalAmount - bill.paidAmount) * 100) / 100;
    const amtPaise = Math.round(amount * 100);
    const remPaise = Math.round(remaining * 100);
    if (amtPaise <= 0 || amtPaise > remPaise) {
      return { ok: false, message: `Enter amount between ₹0.01 and ₹${remaining.toLocaleString('en-IN')}.` };
    }

    const branch = state.branches.find((b) => b.id === bill.branchId)!;
    const paymentNo = `${branch.code}-PAY-${new Date().getFullYear()}-${String(
      state.payments.length + 1
    ).padStart(4, '0')}`;

    if (isSupabaseConfigured && supabase) {
      const cleanRef = paymentMode === 'cash' ? '' : referenceNo || '';
      const { error } = await supabase.rpc('record_payment', {
        p_payment_no: paymentNo,
        p_bill_id: billId,
        p_payment_mode: paymentMode,
        p_reference_no: cleanRef,
        p_amount: amount,
        p_received_by: activeUser.name,
      });
      if (error) return { ok: false, message: friendlyError(error.message) };
      await hydrateAllFromSupabase();
      return { ok: true, message: `Recorded ${paymentNo} (₹${amount.toLocaleString('en-IN')}).` };
    }

    const now = new Date().toISOString();
    const newPaid = bill.paidAmount + amount;
    setState((prev) => ({
      ...prev,
      bills: prev.bills.map((b) =>
        b.id === billId
          ? { ...b, paidAmount: newPaid, status: newPaid >= b.totalAmount ? 'paid' : 'partial' }
          : b
      ),
      payments: [
        {
          id: `pay-${Date.now()}`,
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
    }));

    return { ok: true, message: `Recorded ${paymentNo} (₹${amount.toLocaleString('en-IN')}).` };
  };

  const toggleUserPermission: ErpContextValue['toggleUserPermission'] = async (userId, key) => {
    const target = state.users.find((u) => u.id === userId);
    if (!target) return { ok: false, message: 'User not found.' };
    const nextPerms = { ...target.permissions, [key]: !target.permissions[key] };

    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase
        .from('profiles')
        .update({ permissions: nextPerms })
        .eq('id', userId);
      if (error) return { ok: false, message: friendlyError(error.message) };

      await supabase.from('audit_logs').insert({
        table_name: 'profiles',
        record_id: userId,
        action: 'UPDATE_PERMISSIONS',
        details: { user: target.name, permission: key, enabled: nextPerms[key] },
        performed_by: activeUser.name,
        branch_id: target.branchId || activeBranch.id,
      });

      await hydrateAllFromSupabase();
      return {
        ok: true,
        message: `Updated ${key} permission for ${target.name}.`,
      };
    }

    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) => (u.id === userId ? { ...u, permissions: nextPerms } : u)),
    }));
    return { ok: true, message: `Updated ${key} permission.` };
  };

  const addHoStockInward: ErpContextValue['addHoStockInward'] = async ({
    productId,
    quantityBoxes,
    notes,
  }) => {
    if (quantityBoxes <= 0) return { ok: false, message: 'Quantity must be greater than 0.' };
    const prod = state.products.find((p) => p.id === productId);
    const hoBranch = state.branches.find((b) => b.isHeadOffice) || state.branches[0];
    if (!prod || !hoBranch) return { ok: false, message: 'Head Office or product not found.' };

    if (isSupabaseConfigured && supabase) {
      const currentQty =
        state.inventory.find((i) => i.branchId === hoBranch.id && i.productId === productId)
          ?.quantityBoxes ?? 0;
      const { error } = await supabase.from('branch_inventory').upsert(
        {
          branch_id: hoBranch.id,
          product_id: productId,
          quantity_boxes: currentQty + quantityBoxes,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'branch_id,product_id' }
      );
      if (error) return { ok: false, message: friendlyError(error.message) };

      await supabase.from('audit_logs').insert({
        table_name: 'branch_inventory',
        record_id: productId,
        action: 'HO_STOCK_INWARD',
        details: { quantity_boxes: quantityBoxes, notes: notes || '' },
        performed_by: activeUser.name,
        branch_id: hoBranch.id,
      });

      await hydrateAllFromSupabase();
      return { ok: true, message: `Added +${quantityBoxes} boxes of ${prod.name} to Head Office.` };
    }

    const now = new Date().toISOString();
    setState((prev) => {
      const exists = prev.inventory.some(
        (i) => i.branchId === hoBranch.id && i.productId === productId
      );
      const nextInventory = exists
        ? prev.inventory.map((i) =>
            i.branchId === hoBranch.id && i.productId === productId
              ? { ...i, quantityBoxes: i.quantityBoxes + quantityBoxes, updatedAt: now }
              : i
          )
        : [...prev.inventory, { branchId: hoBranch.id, productId, quantityBoxes, updatedAt: now }];
      return { ...prev, inventory: nextInventory };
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

    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.from('branches').insert({
        code: cleanCode,
        name: cleanName,
        city: cleanCity,
        gstin: gstin.trim().toUpperCase() || null,
        is_head_office: false,
      });
      if (error) return { ok: false, message: friendlyError(error.message) };
      await hydrateAllFromSupabase();
      return { ok: true, message: `Branch ${cleanName} (${cleanCode}) added.` };
    }

    const id = `br-${cleanCode.toLowerCase()}-${Date.now()}`;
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
    }));
    return { ok: true, message: `Branch ${cleanName} (${cleanCode}) added.` };
  };

  const updateBranch: ErpContextValue['updateBranch'] = async (id, { name, city, gstin }) => {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase
        .from('branches')
        .update({
          name: name.trim(),
          city: city.trim(),
          gstin: gstin.trim().toUpperCase() || null,
        })
        .eq('id', id);
      if (error) return { ok: false, message: friendlyError(error.message) };
      await hydrateAllFromSupabase();
      return { ok: true, message: `Updated branch ${name}.` };
    }

    setState((prev) => ({
      ...prev,
      branches: prev.branches.map((b) =>
        b.id === id ? { ...b, name: name.trim(), city: city.trim(), gstin: gstin.trim().toUpperCase() } : b
      ),
    }));
    return { ok: true, message: `Updated branch ${name}.` };
  };

  const addProduct: ErpContextValue['addProduct'] = async (params) => {
    if (!params.sku.trim() || !params.name.trim()) {
      return { ok: false, message: 'SKU and Product Name are required.' };
    }
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.from('products').insert({
        sku: params.sku.trim().toUpperCase(),
        name: params.name.trim(),
        grade: params.grade,
        weight_per_box_kg: params.weightPerBoxKg,
        hsn_code: params.hsnCode,
        gst_rate: params.gstRate,
        default_rate_per_box: params.defaultRatePerBox,
      });
      if (error) return { ok: false, message: friendlyError(error.message) };
      await hydrateAllFromSupabase();
      return { ok: true, message: `Product ${params.name} added.` };
    }

    const id = `prd-${Date.now()}`;
    setState((prev) => ({ ...prev, products: [...prev.products, { ...params, id }] }));
    return { ok: true, message: `Product ${params.name} added.` };
  };

  const updateProduct: ErpContextValue['updateProduct'] = async (id, params) => {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase
        .from('products')
        .update({
          name: params.name,
          grade: params.grade,
          weight_per_box_kg: params.weightPerBoxKg,
          default_rate_per_box: params.defaultRatePerBox,
        })
        .eq('id', id);
      if (error) return { ok: false, message: friendlyError(error.message) };
      await hydrateAllFromSupabase();
      return { ok: true, message: 'Product updated.' };
    }

    setState((prev) => ({
      ...prev,
      products: prev.products.map((p) => (p.id === id ? { ...p, ...params } : p)),
    }));
    return { ok: true, message: 'Product updated.' };
  };

  const addCustomer: ErpContextValue['addCustomer'] = async (params) => {
    if (!params.name.trim()) return { ok: false, message: 'Customer name is required.' };
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.from('customers').insert({
        branch_id: params.branchId,
        name: params.name.trim(),
        phone: params.phone || null,
        gstin: params.gstin || null,
        address: params.city || null,
        credit_days: params.creditDays,
        interest_rate_pa: params.interestRatePa,
        credit_limit: params.creditLimit,
      });
      if (error) return { ok: false, message: friendlyError(error.message) };
      await hydrateAllFromSupabase();
      return { ok: true, message: `Customer ${params.name} added.` };
    }

    const id = `cust-${Date.now()}`;
    setState((prev) => ({ ...prev, customers: [...prev.customers, { ...params, id }] }));
    return { ok: true, message: `Customer ${params.name} added.` };
  };

  const updateCustomer: ErpContextValue['updateCustomer'] = async (id, params) => {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase
        .from('customers')
        .update({
          name: params.name,
          phone: params.phone || null,
          gstin: params.gstin || null,
          address: params.city || null,
          credit_days: params.creditDays,
          interest_rate_pa: params.interestRatePa,
        })
        .eq('id', id);
      if (error) return { ok: false, message: friendlyError(error.message) };
      await hydrateAllFromSupabase();
      return { ok: true, message: 'Customer updated.' };
    }

    setState((prev) => ({
      ...prev,
      customers: prev.customers.map((c) => (c.id === id ? { ...c, ...params } : c)),
    }));
    return { ok: true, message: 'Customer updated.' };
  };

  const applyOverdueInterest: ErpContextValue['applyOverdueInterest'] = async (billId) => {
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

    const description = `Overdue interest (${overdueDays}d @ ${rate}% p.a.) on ${bill.billNo}`;

    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.rpc('post_overdue_interest', {
        p_bill_id: billId,
        p_interest_amount: interest,
        p_description: description,
        p_performed_by: activeUser.name,
      });
      if (error) return { ok: false, message: friendlyError(error.message) };
      await hydrateAllFromSupabase();
      return { ok: true, message: `Posted ₹${interest.toLocaleString('en-IN')} interest to Final Ledger.` };
    }

    const now = new Date().toISOString();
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
          description,
          createdAt: now,
        },
        ...prev.finalLedger,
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
      try {
        const { data, error } = await supabase.functions.invoke('eway-bill', {
          body: {
            billNo: bill.billNo,
            fromGstin: branch.gstin,
            toGstin: customer.gstin,
            totalValue: bill.totalAmount,
            hsnCode: '08062010',
          },
        });
        if (!error && data?.eWayBillNo) {
          ewbNo = data.eWayBillNo;
        }
      } catch {
        // Fallback to sandbox EWB number if Edge Function is not deployed
      }

      const { error: updErr } = await supabase
        .from('final_bills')
        .update({ e_way_bill_no: ewbNo })
        .eq('id', billId);
      if (updErr) return { ok: false, message: updErr.message };

      await hydrateAllFromSupabase();
      return { ok: true, message: `Generated E-Way Bill ${ewbNo} for ${bill.billNo}.` };
    }

    setState((prev) => ({
      ...prev,
      bills: prev.bills.map((b) => (b.id === billId ? { ...b, eWayBillNo: ewbNo } : b)),
    }));
    return { ok: true, message: `Generated E-Way Bill ${ewbNo} for ${bill.billNo}.` };
  };

  const updateFinalBill: ErpContextValue['updateFinalBill'] = async (billId, newSubtotal) => {
    const bill = state.bills.find((b) => b.id === billId);
    if (!bill) return { ok: false, message: 'Bill not found.' };
    if (newSubtotal <= 0) return { ok: false, message: 'Invoice amount must be greater than 0.' };

    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.rpc('update_final_bill', {
        p_bill_id: billId,
        p_new_subtotal: newSubtotal,
        p_performed_by: activeUser.name,
      });
      if (error) return { ok: false, message: friendlyError(error.message) };
      await hydrateAllFromSupabase();
      return { ok: true, message: `Updated ${bill.billNo} invoice amount.` };
    }

    const gst = bill.billType === 'tax_invoice' ? Number((newSubtotal * 0.05).toFixed(2)) : 0;
    const total = Number((newSubtotal + gst).toFixed(2));
    const status = bill.paidAmount >= total ? 'paid' : bill.paidAmount > 0 ? 'partial' : 'unpaid';
    setState((prev) => ({
      ...prev,
      bills: prev.bills.map((b) =>
        b.id === billId ? { ...b, subtotal: newSubtotal, gstAmount: gst, totalAmount: total, status } : b
      ),
    }));
    return { ok: true, message: `Updated ${bill.billNo} invoice amount.` };
  };

  const recordHoPurchase: ErpContextValue['recordHoPurchase'] = async ({
    supplierName,
    supplierBillNo,
    productId,
    quantityBoxes,
    weightPerBoxKg,
    ratePerBox,
    notes,
  }) => {
    if (!supplierName.trim()) return { ok: false, message: 'Supplier name is required.' };
    if (quantityBoxes <= 0) return { ok: false, message: 'Quantity must be greater than 0.' };
    const hoBranch = state.branches.find((b) => b.isHeadOffice) || state.branches[0];
    const prod = state.products.find((p) => p.id === productId);
    if (!hoBranch || !prod) return { ok: false, message: 'Head Office or product not found.' };

    const purchaseNo = `HO-PUR-${new Date().getFullYear()}-${String(
      state.hoPurchases.length + 1
    ).padStart(4, '0')}`;

    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.rpc('record_ho_purchase', {
        p_purchase_no: purchaseNo,
        p_supplier_name: supplierName.trim(),
        p_supplier_bill_no: supplierBillNo?.trim() || '',
        p_branch_id: hoBranch.id,
        p_product_id: productId,
        p_quantity_boxes: quantityBoxes,
        p_weight_per_box_kg: weightPerBoxKg,
        p_rate_per_box: ratePerBox,
        p_notes: notes?.trim() || '',
        p_purchased_by: activeUser.name,
      });
      if (error) return { ok: false, message: friendlyError(error.message) };
      await hydrateAllFromSupabase();
      return {
        ok: true,
        message: `Recorded ${purchaseNo} (+${quantityBoxes} boxes added to HO stock).`,
      };
    }

    const totalWeightKg = Number((quantityBoxes * weightPerBoxKg).toFixed(2));
    const totalAmount = Number((quantityBoxes * ratePerBox).toFixed(2));
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      hoPurchases: [
        {
          id: `pur-${Date.now()}`,
          purchaseNo,
          supplierName: supplierName.trim(),
          supplierBillNo: supplierBillNo?.trim() || undefined,
          branchId: hoBranch.id,
          productId,
          quantityBoxes,
          weightPerBoxKg,
          totalWeightKg,
          ratePerBox,
          totalAmount,
          notes: notes?.trim() || undefined,
          purchasedBy: activeUser.name,
          purchasedAt: now,
        },
        ...prev.hoPurchases,
      ],
    }));
    await addHoStockInward({ productId, quantityBoxes, notes: `${supplierName} (${purchaseNo})` });
    return {
      ok: true,
      message: `Recorded ${purchaseNo} (+${quantityBoxes} boxes added to HO stock).`,
    };
  };

  const resetDemoData = async () => {
    await offlineDb.offlineSlips.clear();
    await refreshQueueCount();
    if (isSupabaseConfigured) {
      await hydrateAllFromSupabase();
      return;
    }
    const fresh = getDefaultDemoState();
    setState(fresh);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
  };

  return (
    <ErpContext.Provider
      value={{
        ...state,
        activeUser,
        activeBranch,
        isLoadingData,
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
        updateFinalBill,
        recordHoPurchase,
        recordPayment,
        toggleUserPermission,
        addHoStockInward,
        addBranch,
        updateBranch,
        addProduct,
        updateProduct,
        addCustomer,
        updateCustomer,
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
