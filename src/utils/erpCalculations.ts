import type { BillType, FinalLedgerEntry, PendingSlipLedgerEntry } from '../types/erp';

export function calculateBillTotals(subtotal: number, billType: BillType) {
  const gstAmount = billType === 'tax_invoice' ? Number((subtotal * 0.05).toFixed(2)) : 0;
  const totalAmount = Number((subtotal + gstAmount).toFixed(2));
  return { subtotal, gstAmount, totalAmount };
}

export function splitCgstSgst(gstAmount: number) {
  const totalPaise = Math.round(gstAmount * 100);
  const cgstPaise = Math.floor(totalPaise / 2);
  const sgstPaise = totalPaise - cgstPaise;
  return {
    cgst: cgstPaise / 100,
    sgst: sgstPaise / 100,
  };
}

export function formatInr(amount: number): string {
  const hasDecimals = Math.round(amount * 100) % 100 !== 0;
  return `₹${amount.toLocaleString('en-IN', {
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: 2,
  })}`;
}

export function calculateOverdueDaysAndInterest(params: {
  outstanding: number;
  dueDate: string;
  interestRatePa: number;
  referenceDateMs?: number;
}) {
  const { outstanding, dueDate, interestRatePa, referenceDateMs = Date.now() } = params;
  const dueMs = new Date(dueDate).getTime();
  const overdueDays =
    outstanding > 0 && referenceDateMs > dueMs
      ? Math.floor((referenceDateMs - dueMs) / 86400000)
      : 0;
  const interest =
    overdueDays > 0
      ? Math.round((outstanding * (interestRatePa / 100) * overdueDays) / 365)
      : 0;
  return { overdueDays, interest };
}

export function calculatePendingLedgerNet(entries: PendingSlipLedgerEntry[]): number {
  return entries.reduce(
    (sum, e) => sum + (e.entryType === 'debit' ? e.amount : -e.amount),
    0
  );
}

export function calculateFinalLedgerNet(entries: FinalLedgerEntry[]): number {
  return entries.reduce(
    (sum, e) => sum + (e.entryType === 'credit' ? -e.amount : e.amount),
    0
  );
}
