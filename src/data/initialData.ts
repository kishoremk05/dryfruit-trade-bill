import type {
  AuditLog,
  Branch,
  BranchInventory,
  BranchUser,
  Customer,
  FinalBill,
  FinalLedgerEntry,
  Payment,
  PendingSlipLedgerEntry,
  Product,
  SmallSlip,
  StockTransfer,
} from '../types/erp';

export const INITIAL_BRANCHES: Branch[] = [
  { id: 'br-ho', code: 'HO', name: 'Head Office (Central Hub)', city: 'Delhi', gstin: '07AABCU9603R1ZM', isHeadOffice: true },
  { id: 'br-knp', code: 'KNP', name: 'Kanpur Branch', city: 'Kanpur', gstin: '09AABCU9603R1Z1', isHeadOffice: false },
  { id: 'br-gkp', code: 'GKP', name: 'Gorakhpur Branch', city: 'Gorakhpur', gstin: '09AABCU9603R1Z2', isHeadOffice: false },
  { id: 'br-del', code: 'DEL', name: 'Delhi Khari Baoli Branch', city: 'Delhi', gstin: '07AABCU9603R1Z3', isHeadOffice: false },
  { id: 'br-bns', code: 'BNS', name: 'Banaras Branch', city: 'Varanasi', gstin: '09AABCU9603R1Z4', isHeadOffice: false },
];

export const INITIAL_PRODUCTS: Product[] = [
  { id: 'prd-grn', sku: 'KSM-GRN-A', name: 'Green Kishmish (Sangli A-Grade)', grade: 'A+', weightPerBoxKg: 15, hsnCode: '08062010', gstRate: 5, defaultRatePerBox: 4200 },
  { id: 'prd-gld', sku: 'KSM-GLD-A', name: 'Golden Raisin (Premium)', grade: 'A', weightPerBoxKg: 15, hsnCode: '08062010', gstRate: 5, defaultRatePerBox: 4650 },
  { id: 'prd-blk', sku: 'KSM-BLK-S', name: 'Black Seedless Raisin', grade: 'S', weightPerBoxKg: 10, hsnCode: '08062010', gstRate: 5, defaultRatePerBox: 3100 },
  { id: 'prd-mun', sku: 'MUN-AFG-1', name: 'Afghani Munakka (Big)', grade: 'Premium', weightPerBoxKg: 10, hsnCode: '08062090', gstRate: 5, defaultRatePerBox: 5400 },
];

export const INITIAL_USERS: BranchUser[] = [
  {
    id: 'usr-ho',
    name: 'Yogesh Mahajan (HO Admin)',
    email: 'ho@kishmishflow.in',
    branchId: 'br-ho',
    branchCode: 'HO',
    role: 'ho_admin',
    permissions: { stock_transfer: true, small_slip: true, final_bill: true, payments: true, reports: true, admin: true },
    active: true,
  },
  {
    id: 'usr-gkp',
    name: 'Ramesh Verma (Gorakhpur Mgr)',
    email: 'gkp@kishmishflow.in',
    branchId: 'br-gkp',
    branchCode: 'GKP',
    role: 'branch_manager',
    permissions: { stock_transfer: true, small_slip: true, final_bill: true, payments: true, reports: false, admin: false },
    active: true,
  },
  {
    id: 'usr-knp',
    name: 'Suresh Tiwari (Kanpur Operator)',
    email: 'knp@kishmishflow.in',
    branchId: 'br-knp',
    branchCode: 'KNP',
    role: 'billing_operator',
    permissions: { stock_transfer: false, small_slip: true, final_bill: true, payments: true, reports: false, admin: false },
    active: true,
  },
  {
    id: 'usr-del',
    name: 'Amit Gupta (Delhi Mgr)',
    email: 'del@kishmishflow.in',
    branchId: 'br-del',
    branchCode: 'DEL',
    role: 'branch_manager',
    permissions: { stock_transfer: true, small_slip: true, final_bill: true, payments: true, reports: false, admin: false },
    active: true,
  },
  {
    id: 'usr-bns',
    name: 'Vikash Pandey (Banaras Accountant)',
    email: 'bns@kishmishflow.in',
    branchId: 'br-bns',
    branchCode: 'BNS',
    role: 'accountant',
    permissions: { stock_transfer: false, small_slip: false, final_bill: true, payments: true, reports: true, admin: false },
    active: true,
  },
];

const nowIso = new Date().toISOString();
const daysAgoIso = (days: number) => new Date(Date.now() - days * 86400000).toISOString();
const daysAgoDate = (days: number) => new Date(Date.now() - days * 86400000).toISOString().slice(0, 10);

export const INITIAL_INVENTORY: BranchInventory[] = [
  // Head Office has large central stock
  { branchId: 'br-ho', productId: 'prd-grn', quantityBoxes: 8500, updatedAt: nowIso },
  { branchId: 'br-ho', productId: 'prd-gld', quantityBoxes: 4200, updatedAt: nowIso },
  { branchId: 'br-ho', productId: 'prd-blk', quantityBoxes: 3100, updatedAt: nowIso },
  { branchId: 'br-ho', productId: 'prd-mun', quantityBoxes: 1800, updatedAt: nowIso },
  // Kanpur
  { branchId: 'br-knp', productId: 'prd-grn', quantityBoxes: 1240, updatedAt: nowIso },
  { branchId: 'br-knp', productId: 'prd-gld', quantityBoxes: 680, updatedAt: nowIso },
  // Gorakhpur (ready for the 2,000 box HO->GKP demo!)
  { branchId: 'br-gkp', productId: 'prd-grn', quantityBoxes: 0, updatedAt: nowIso },
  { branchId: 'br-gkp', productId: 'prd-gld', quantityBoxes: 450, updatedAt: nowIso },
  // Delhi
  { branchId: 'br-del', productId: 'prd-grn', quantityBoxes: 1950, updatedAt: nowIso },
  { branchId: 'br-del', productId: 'prd-mun', quantityBoxes: 520, updatedAt: nowIso },
  // Banaras
  { branchId: 'br-bns', productId: 'prd-grn', quantityBoxes: 890, updatedAt: nowIso },
  { branchId: 'br-bns', productId: 'prd-blk', quantityBoxes: 340, updatedAt: nowIso },
];

export const INITIAL_CUSTOMERS: Customer[] = [
  { id: 'cust-1', branchId: 'br-gkp', name: 'Shree Ganesh Dryfruit Traders', phone: '9839011223', gstin: '09AAACS1234F1Z5', city: 'Gorakhpur', creditDays: 15, interestRatePa: 18, creditLimit: 1000000 },
  { id: 'cust-2', branchId: 'br-gkp', name: 'Purvanchal Kirana & Mewa Mart', phone: '9415022334', gstin: '09AABCP5678G1Z9', city: 'Gorakhpur', creditDays: 30, interestRatePa: 18, creditLimit: 1500000 },
  { id: 'cust-3', branchId: 'br-knp', name: 'Kanhaiya Lal & Sons', phone: '9838033445', gstin: '09AAACK9012H1Z2', city: 'Kanpur', creditDays: 15, interestRatePa: 21, creditLimit: 800000 },
  { id: 'cust-4', branchId: 'br-del', name: 'Khari Baoli Spice & Raisin Co.', phone: '9811044556', gstin: '07AAACK3456J1Z7', city: 'Delhi', creditDays: 21, interestRatePa: 18, creditLimit: 2500000 },
  { id: 'cust-5', branchId: 'br-bns', name: 'Kashi Vishwanath Mewa Bhandar', phone: '9415255667', gstin: '09AAACK7890K1Z1', city: 'Varanasi', creditDays: 10, interestRatePa: 18, creditLimit: 600000 },
];

export const INITIAL_TRANSFERS: StockTransfer[] = [
  {
    id: 'trf-demo-1',
    transferNo: 'HO-TRF-2026-001',
    fromBranchId: 'br-ho',
    toBranchId: 'br-gkp',
    productId: 'prd-grn',
    quantityBoxes: 2000,
    status: 'dispatched',
    notes: 'Demo Dispatch: 2,000 Boxes Green Kishmish to Gorakhpur (Click Confirm Receipt!)',
    dispatchedBy: 'Yogesh Mahajan (HO Admin)',
    dispatchedAt: daysAgoIso(0),
  },
];

export const INITIAL_SLIPS: SmallSlip[] = [
  {
    id: 'slp-1',
    slipNo: 'KNP-SL-2026-0001',
    branchId: 'br-knp',
    customerId: 'cust-3',
    productId: 'prd-grn',
    quantityBoxes: 25,
    ratePerBox: 4200,
    totalAmount: 105000,
    saleType: 'credit',
    status: 'pending',
    synced: true,
    createdBy: 'Suresh Tiwari (Kanpur Operator)',
    createdAt: daysAgoIso(1),
  },
  {
    id: 'slp-2',
    slipNo: 'DEL-SL-2026-0001',
    branchId: 'br-del',
    customerId: 'cust-4',
    productId: 'prd-mun',
    quantityBoxes: 40,
    ratePerBox: 5400,
    totalAmount: 216000,
    saleType: 'credit',
    status: 'converted',
    synced: true,
    createdBy: 'Amit Gupta (Delhi Mgr)',
    createdAt: daysAgoIso(25),
  },
];

export const INITIAL_BILLS: FinalBill[] = [
  {
    id: 'bill-1',
    billNo: 'DEL-INV-2026-0001',
    billType: 'tax_invoice',
    branchId: 'br-del',
    customerId: 'cust-4',
    slipIds: ['slp-2'],
    subtotal: 216000,
    gstAmount: 10800,
    totalAmount: 226800,
    paidAmount: 100000,
    dueDate: daysAgoDate(4), // 4 days overdue for credit management demo!
    status: 'partial',
    eWayBillNo: 'EWB-141098223411',
    createdBy: 'Amit Gupta (Delhi Mgr)',
    createdAt: daysAgoIso(25),
  },
];

export const INITIAL_PAYMENTS: Payment[] = [
  {
    id: 'pay-1',
    paymentNo: 'DEL-PAY-2026-0001',
    branchId: 'br-del',
    customerId: 'cust-4',
    billId: 'bill-1',
    paymentMode: 'bank_transfer',
    referenceNo: 'NEFT-HDFC-998812',
    amount: 100000,
    receivedBy: 'Amit Gupta (Delhi Mgr)',
    receivedAt: daysAgoIso(10),
  },
];

export const INITIAL_PENDING_LEDGER: PendingSlipLedgerEntry[] = [
  {
    id: 'pl-1',
    branchId: 'br-knp',
    customerId: 'cust-3',
    slipId: 'slp-1',
    entryType: 'debit',
    amount: 105000,
    description: 'Small Slip KNP-SL-2026-0001 (credit)',
    createdAt: daysAgoIso(1),
  },
  {
    id: 'pl-2',
    branchId: 'br-del',
    customerId: 'cust-4',
    slipId: 'slp-2',
    entryType: 'debit',
    amount: 216000,
    description: 'Small Slip DEL-SL-2026-0001 (credit)',
    createdAt: daysAgoIso(25),
  },
  {
    id: 'pl-3',
    branchId: 'br-del',
    customerId: 'cust-4',
    slipId: 'slp-2',
    entryType: 'reversal',
    amount: 216000,
    description: 'Converted to Final Bill DEL-INV-2026-0001',
    createdAt: daysAgoIso(25),
  },
];

export const INITIAL_FINAL_LEDGER: FinalLedgerEntry[] = [
  {
    id: 'fl-1',
    branchId: 'br-del',
    customerId: 'cust-4',
    billId: 'bill-1',
    entryType: 'debit',
    amount: 226800,
    description: 'Tax Invoice DEL-INV-2026-0001 (incl. 5% GST)',
    createdAt: daysAgoIso(25),
  },
  {
    id: 'fl-2',
    branchId: 'br-del',
    customerId: 'cust-4',
    billId: 'bill-1',
    paymentId: 'pay-1',
    entryType: 'credit',
    paymentMode: 'bank_transfer',
    amount: 100000,
    description: 'Bank Transfer NEFT-HDFC-998812 against DEL-INV-2026-0001',
    createdAt: daysAgoIso(10),
  },
];

export const INITIAL_AUDIT_LOGS: AuditLog[] = [
  {
    id: 'aud-1',
    tableName: 'stock_transfers',
    recordId: 'trf-demo-1',
    action: 'DISPATCH_STOCK',
    details: 'Dispatched 2,000 boxes of Green Kishmish (Sangli A-Grade) from HO to Gorakhpur',
    performedBy: 'Yogesh Mahajan (HO Admin)',
    branchCode: 'HO',
    createdAt: daysAgoIso(0),
  },
];
