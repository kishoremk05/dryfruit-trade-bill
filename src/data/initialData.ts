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

export const INITIAL_BRANCHES: Branch[] = [];
export const INITIAL_PRODUCTS: Product[] = [];
export const INITIAL_USERS: BranchUser[] = [];
export const INITIAL_INVENTORY: BranchInventory[] = [];
export const INITIAL_CUSTOMERS: Customer[] = [];
export const INITIAL_TRANSFERS: StockTransfer[] = [];
export const INITIAL_SLIPS: SmallSlip[] = [];
export const INITIAL_BILLS: FinalBill[] = [];
export const INITIAL_PAYMENTS: Payment[] = [];
export const INITIAL_PENDING_LEDGER: PendingSlipLedgerEntry[] = [];
export const INITIAL_FINAL_LEDGER: FinalLedgerEntry[] = [];
export const INITIAL_AUDIT_LOGS: AuditLog[] = [];
