export type BranchCode = string;

export type UserRole = 'ho_admin' | 'branch_manager';

export interface PermissionSet {
  stock_transfer: boolean;
  small_slip: boolean;
  final_bill: boolean;
  payments: boolean;
  reports: boolean;
  admin: boolean;
}

export interface BranchUser {
  id: string;
  name: string;
  email: string;
  branchId: string;
  branchCode: BranchCode;
  role: UserRole;
  permissions: PermissionSet;
  active: boolean;
}

export interface Branch {
  id: string;
  code: BranchCode;
  name: string;
  city: string;
  gstin: string;
  isHeadOffice: boolean;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  grade: string;
  weightPerBoxKg: number;
  hsnCode: string;
  gstRate: number;
  defaultRatePerBox: number;
}

export interface BranchInventory {
  branchId: string;
  productId: string;
  quantityBoxes: number;
  updatedAt: string;
}

export type TransferStatus = 'dispatched' | 'received' | 'cancelled';

export interface StockTransfer {
  id: string;
  transferNo: string;
  fromBranchId: string;
  toBranchId: string;
  productId: string;
  quantityBoxes: number;
  status: TransferStatus;
  notes?: string;
  dispatchedBy: string;
  dispatchedAt: string;
  receivedBy?: string;
  receivedAt?: string;
}

export interface Customer {
  id: string;
  branchId: string;
  name: string;
  phone: string;
  gstin: string;
  city: string;
  creditDays: number;
  interestRatePa: number;
  creditLimit: number;
}

export type SaleType = 'cash' | 'credit';
export type SlipStatus = 'pending' | 'converted' | 'cancelled';

export interface SmallSlip {
  id: string;
  slipNo: string;
  clientOfflineId?: string;
  branchId: string;
  customerId: string;
  productId: string;
  quantityBoxes: number;
  weightPerBoxKg?: number;
  totalWeightKg?: number;
  ratePerBox: number;
  totalAmount: number;
  saleType: SaleType;
  status: SlipStatus;
  cancelReason?: string;
  synced: boolean;
  createdBy: string;
  createdAt: string;
}

export interface HoPurchase {
  id: string;
  purchaseNo: string;
  supplierName: string;
  supplierBillNo?: string;
  branchId: string;
  productId: string;
  quantityBoxes: number;
  weightPerBoxKg: number;
  totalWeightKg: number;
  ratePerBox: number;
  totalAmount: number;
  notes?: string;
  purchasedBy: string;
  purchasedAt: string;
}

export type BillType = 'cash_bill' | 'tax_invoice';
export type BillStatus = 'unpaid' | 'partial' | 'paid' | 'cancelled';

export interface FinalBill {
  id: string;
  billNo: string;
  billType: BillType;
  branchId: string;
  customerId: string;
  slipIds: string[];
  subtotal: number;
  gstAmount: number;
  totalAmount: number;
  paidAmount: number;
  dueDate: string;
  status: BillStatus;
  eWayBillNo?: string;
  createdBy: string;
  createdAt: string;
}

export type PaymentMode = 'cash' | 'bank_transfer' | 'upi' | 'cheque';

export interface Payment {
  id: string;
  paymentNo: string;
  branchId: string;
  customerId: string;
  billId?: string;
  paymentMode: PaymentMode;
  referenceNo?: string;
  amount: number;
  receivedBy: string;
  receivedAt: string;
}

export interface PendingSlipLedgerEntry {
  id: string;
  branchId: string;
  customerId: string;
  slipId: string;
  entryType: 'debit' | 'reversal';
  amount: number;
  description: string;
  createdAt: string;
}

export interface FinalLedgerEntry {
  id: string;
  branchId: string;
  customerId: string;
  billId?: string;
  paymentId?: string;
  entryType: 'debit' | 'credit' | 'interest_debit';
  paymentMode?: PaymentMode;
  amount: number;
  description: string;
  createdAt: string;
}

export interface AuditLog {
  id: string;
  tableName: string;
  recordId: string;
  action: string;
  details: string;
  performedBy: string;
  branchCode: BranchCode;
  createdAt: string;
}
