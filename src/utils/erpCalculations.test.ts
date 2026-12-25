import { describe, expect, it } from 'vitest';
import {
  calculateBillTotals,
  calculateFinalLedgerNet,
  calculateOverdueDaysAndInterest,
  calculatePendingLedgerNet,
  formatInr,
  splitCgstSgst,
} from './erpCalculations';

describe('KishmishFlow ERP Core Calculations', () => {
  it('calculates 5% GST for tax invoices and 0% for cash bills', () => {
    expect(calculateBillTotals(100000, 'tax_invoice')).toEqual({
      subtotal: 100000,
      gstAmount: 5000,
      totalAmount: 105000,
    });
    expect(calculateBillTotals(100000, 'cash_bill')).toEqual({
      subtotal: 100000,
      gstAmount: 0,
      totalAmount: 100000,
    });
  });

  it('calculates overdue days and interest accurately', () => {
    const dueDate = '2026-12-01';
    const tenDaysLaterMs = new Date('2026-12-11').getTime();
    const res = calculateOverdueDaysAndInterest({
      outstanding: 100000,
      dueDate,
      interestRatePa: 18,
      referenceDateMs: tenDaysLaterMs,
    });
    expect(res.overdueDays).toBe(10);
    expect(res.interest).toBe(Math.round((100000 * 0.18 * 10) / 365));
  });

  it('zeroes out Pending Slip Ledger when slip is converted', () => {
    const net = calculatePendingLedgerNet([
      {
        id: '1',
        branchId: 'br-gkp',
        customerId: 'cust-1',
        slipId: 'slp-1',
        entryType: 'debit',
        amount: 42000,
        description: 'Slip created',
        createdAt: '2026-12-20',
      },
      {
        id: '2',
        branchId: 'br-gkp',
        customerId: 'cust-1',
        slipId: 'slp-1',
        entryType: 'reversal',
        amount: 42000,
        description: 'Converted to Final Bill',
        createdAt: '2026-12-21',
      },
    ]);
    expect(net).toBe(0);
  });

  it('tracks Final Ledger net receivable after partial payment', () => {
    const net = calculateFinalLedgerNet([
      {
        id: '1',
        branchId: 'br-del',
        customerId: 'cust-4',
        billId: 'bill-1',
        entryType: 'debit',
        amount: 226800,
        description: 'Invoice',
        createdAt: '2026-12-01',
      },
      {
        id: '2',
        branchId: 'br-del',
        customerId: 'cust-4',
        billId: 'bill-1',
        paymentId: 'pay-1',
        entryType: 'credit',
        paymentMode: 'bank_transfer',
        amount: 100000,
        description: 'NEFT',
        createdAt: '2026-12-10',
      },
    ]);
    expect(net).toBe(126800);
  });

  it('splits CGST and SGST so their sum always equals total GST', () => {
    const hoSplit = splitCgstSgst(3175);
    expect(hoSplit.cgst + hoSplit.sgst).toBe(3175);

    const gkpSplit = splitCgstSgst(697.5);
    expect(Number((gkpSplit.cgst + gkpSplit.sgst).toFixed(2))).toBe(697.5);

    expect(formatInr(14647.5)).toBe('₹14,647.50');
    expect(formatInr(66675)).toBe('₹66,675');
  });
});
