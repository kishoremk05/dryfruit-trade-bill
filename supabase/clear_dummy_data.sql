-- Run this in Supabase SQL Editor ONLY if you want to clear all dummy/test transactions,
-- inventory balances, and customers while keeping your branches, products, and user logins.

TRUNCATE TABLE
  public.audit_logs,
  public.bill_slip_links,
  public.final_ledger,
  public.pending_slip_ledger,
  public.payments,
  public.final_bills,
  public.small_slips,
  public.stock_transfers,
  public.ho_purchases,
  public.branch_inventory,
  public.customers
RESTART IDENTITY CASCADE;
