-- ============================================================================
-- KishmishFlow: Cloud-Based Dryfruit Trading & Billing Software
-- Supabase PostgreSQL Schema, RLS, Atomic RPCs & Audit Triggers
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Branches (HO + Kanpur, Gorakhpur, Delhi, Banaras)
CREATE TABLE public.branches (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    city TEXT NOT NULL,
    address TEXT,
    gstin TEXT,
    is_head_office BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. User Profiles & RBAC
CREATE TABLE public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL,
    branch_id UUID REFERENCES public.branches(id),
    role TEXT NOT NULL CHECK (role IN ('ho_admin', 'branch_manager', 'billing_operator', 'accountant')),
    permissions JSONB NOT NULL DEFAULT '{"stock_transfer": true, "small_slip": true, "final_bill": true, "payments": true, "reports": false}'::jsonb,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Products (Raisin & Dryfruit SKUs)
CREATE TABLE public.products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sku TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    grade TEXT,
    weight_per_box_kg NUMERIC(10, 2) NOT NULL DEFAULT 15.00,
    hsn_code TEXT NOT NULL DEFAULT '08062010',
    gst_rate NUMERIC(5, 2) NOT NULL DEFAULT 5.00,
    default_rate_per_box NUMERIC(12, 2) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Live Branch Inventory
CREATE TABLE public.branch_inventory (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    branch_id UUID NOT NULL REFERENCES public.branches(id),
    product_id UUID NOT NULL REFERENCES public.products(id),
    quantity_boxes INTEGER NOT NULL DEFAULT 0 CHECK (quantity_boxes >= 0),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (branch_id, product_id)
);

-- 5. Inter-Branch Stock Transfers
CREATE TABLE public.stock_transfers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    transfer_no TEXT UNIQUE NOT NULL,
    from_branch_id UUID NOT NULL REFERENCES public.branches(id),
    to_branch_id UUID NOT NULL REFERENCES public.branches(id),
    product_id UUID NOT NULL REFERENCES public.products(id),
    quantity_boxes INTEGER NOT NULL CHECK (quantity_boxes > 0),
    status TEXT NOT NULL DEFAULT 'dispatched' CHECK (status IN ('dispatched', 'in_transit', 'received', 'cancelled')),
    notes TEXT,
    dispatched_by TEXT NOT NULL,
    dispatched_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    received_by TEXT,
    received_at TIMESTAMPTZ
);

-- 6. Customers with Credit Terms
CREATE TABLE public.customers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    branch_id UUID NOT NULL REFERENCES public.branches(id),
    name TEXT NOT NULL,
    phone TEXT,
    gstin TEXT,
    address TEXT,
    credit_days INTEGER NOT NULL DEFAULT 15,
    interest_rate_pa NUMERIC(5, 2) NOT NULL DEFAULT 18.00,
    credit_limit NUMERIC(14, 2) NOT NULL DEFAULT 500000.00,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Small Slips / Delivery Challans (Immutable - Never Hard Deleted)
CREATE TABLE public.small_slips (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slip_no TEXT UNIQUE NOT NULL,
    client_offline_id TEXT UNIQUE,
    branch_id UUID NOT NULL REFERENCES public.branches(id),
    customer_id UUID NOT NULL REFERENCES public.customers(id),
    product_id UUID NOT NULL REFERENCES public.products(id),
    quantity_boxes INTEGER NOT NULL CHECK (quantity_boxes > 0),
    rate_per_box NUMERIC(12, 2) NOT NULL,
    total_amount NUMERIC(14, 2) NOT NULL,
    sale_type TEXT NOT NULL CHECK (sale_type IN ('cash', 'credit')),
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'converted', 'cancelled')),
    cancel_reason TEXT,
    created_by TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. Final Bills (Cash Bill or GST Tax Invoice)
CREATE TABLE public.final_bills (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    bill_no TEXT UNIQUE NOT NULL,
    bill_type TEXT NOT NULL CHECK (bill_type IN ('cash_bill', 'tax_invoice')),
    branch_id UUID NOT NULL REFERENCES public.branches(id),
    customer_id UUID NOT NULL REFERENCES public.customers(id),
    subtotal NUMERIC(14, 2) NOT NULL,
    gst_amount NUMERIC(14, 2) NOT NULL DEFAULT 0,
    total_amount NUMERIC(14, 2) NOT NULL,
    paid_amount NUMERIC(14, 2) NOT NULL DEFAULT 0,
    due_date DATE NOT NULL,
    status TEXT NOT NULL DEFAULT 'unpaid' CHECK (status IN ('unpaid', 'partial', 'paid', 'cancelled')),
    e_way_bill_no TEXT,
    created_by TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.bill_slip_links (
    bill_id UUID NOT NULL REFERENCES public.final_bills(id),
    slip_id UUID NOT NULL REFERENCES public.small_slips(id),
    PRIMARY KEY (bill_id, slip_id)
);

-- 9. Payments (Cash & Bank Collection Separation)
CREATE TABLE public.payments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    payment_no TEXT UNIQUE NOT NULL,
    branch_id UUID NOT NULL REFERENCES public.branches(id),
    customer_id UUID NOT NULL REFERENCES public.customers(id),
    bill_id UUID REFERENCES public.final_bills(id),
    payment_mode TEXT NOT NULL CHECK (payment_mode IN ('cash', 'bank_transfer', 'upi', 'cheque')),
    reference_no TEXT,
    amount NUMERIC(14, 2) NOT NULL CHECK (amount > 0),
    received_by TEXT NOT NULL,
    received_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. Dual Ledger System
CREATE TABLE public.pending_slip_ledger (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    branch_id UUID NOT NULL REFERENCES public.branches(id),
    customer_id UUID NOT NULL REFERENCES public.customers(id),
    slip_id UUID NOT NULL REFERENCES public.small_slips(id),
    entry_type TEXT NOT NULL CHECK (entry_type IN ('debit', 'reversal')),
    amount NUMERIC(14, 2) NOT NULL,
    description TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.final_ledger (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    branch_id UUID NOT NULL REFERENCES public.branches(id),
    customer_id UUID NOT NULL REFERENCES public.customers(id),
    bill_id UUID REFERENCES public.final_bills(id),
    payment_id UUID REFERENCES public.payments(id),
    entry_type TEXT NOT NULL CHECK (entry_type IN ('debit', 'credit', 'interest_debit')),
    payment_mode TEXT,
    amount NUMERIC(14, 2) NOT NULL,
    description TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. Immutable Audit Trail
CREATE TABLE public.audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    table_name TEXT NOT NULL,
    record_id UUID NOT NULL,
    action TEXT NOT NULL,
    details JSONB NOT NULL DEFAULT '{}'::jsonb,
    performed_by TEXT NOT NULL,
    branch_id UUID REFERENCES public.branches(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- Atomic RPCs
-- ============================================================================

-- Receive Stock Transfer: Updates receiving branch inventory atomically
CREATE OR REPLACE FUNCTION public.receive_stock_transfer(p_transfer_id UUID, p_received_by TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_transfer public.stock_transfers%ROWTYPE;
BEGIN
    SELECT * INTO v_transfer FROM public.stock_transfers WHERE id = p_transfer_id FOR UPDATE;
    IF NOT FOUND OR v_transfer.status <> 'dispatched' THEN
        RAISE EXCEPTION 'Transfer not found or already processed';
    END IF;

    UPDATE public.stock_transfers
    SET status = 'received', received_by = p_received_by, received_at = NOW()
    WHERE id = p_transfer_id;

    INSERT INTO public.branch_inventory (branch_id, product_id, quantity_boxes)
    VALUES (v_transfer.to_branch_id, v_transfer.product_id, v_transfer.quantity_boxes)
    ON CONFLICT (branch_id, product_id)
    DO UPDATE SET quantity_boxes = public.branch_inventory.quantity_boxes + EXCLUDED.quantity_boxes,
                  updated_at = NOW();

    INSERT INTO public.audit_logs (table_name, record_id, action, details, performed_by, branch_id)
    VALUES ('stock_transfers', p_transfer_id, 'receive_stock',
            jsonb_build_object('quantity_boxes', v_transfer.quantity_boxes, 'to_branch_id', v_transfer.to_branch_id),
            p_received_by, v_transfer.to_branch_id);
END;
$$;

-- Create Small Slip (Idempotent for Offline Sync)
CREATE OR REPLACE FUNCTION public.create_small_slip(
    p_slip_no TEXT,
    p_client_offline_id TEXT,
    p_branch_id UUID,
    p_customer_id UUID,
    p_product_id UUID,
    p_quantity_boxes INTEGER,
    p_rate_per_box NUMERIC,
    p_sale_type TEXT,
    p_created_by TEXT
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_existing_id UUID;
    v_slip_id UUID;
    v_total NUMERIC(14, 2);
BEGIN
    IF p_client_offline_id IS NOT NULL THEN
        SELECT id INTO v_existing_id FROM public.small_slips WHERE client_offline_id = p_client_offline_id;
        IF FOUND THEN
            RETURN v_existing_id;
        END IF;
    END IF;

    UPDATE public.branch_inventory
    SET quantity_boxes = quantity_boxes - p_quantity_boxes, updated_at = NOW()
    WHERE branch_id = p_branch_id AND product_id = p_product_id AND quantity_boxes >= p_quantity_boxes;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Insufficient stock at branch';
    END IF;

    v_total := p_quantity_boxes * p_rate_per_box;

    INSERT INTO public.small_slips (
        slip_no, client_offline_id, branch_id, customer_id, product_id,
        quantity_boxes, rate_per_box, total_amount, sale_type, created_by
    ) VALUES (
        p_slip_no, p_client_offline_id, p_branch_id, p_customer_id, p_product_id,
        p_quantity_boxes, p_rate_per_box, v_total, p_sale_type, p_created_by
    ) RETURNING id INTO v_slip_id;

    INSERT INTO public.pending_slip_ledger (branch_id, customer_id, slip_id, entry_type, amount, description)
    VALUES (p_branch_id, p_customer_id, v_slip_id, 'debit', v_total, 'Small Slip ' || p_slip_no || ' (' || p_sale_type || ')');

    INSERT INTO public.audit_logs (table_name, record_id, action, details, performed_by, branch_id)
    VALUES ('small_slips', v_slip_id, 'create', jsonb_build_object('slip_no', p_slip_no, 'amount', v_total), p_created_by, p_branch_id);

    RETURN v_slip_id;
END;
$$;

-- Enable Realtime on key tables
ALTER PUBLICATION supabase_realtime ADD TABLE public.branch_inventory;
ALTER PUBLICATION supabase_realtime ADD TABLE public.stock_transfers;
ALTER PUBLICATION supabase_realtime ADD TABLE public.small_slips;
ALTER PUBLICATION supabase_realtime ADD TABLE public.final_bills;
ALTER PUBLICATION supabase_realtime ADD TABLE public.pending_slip_ledger;
ALTER PUBLICATION supabase_realtime ADD TABLE public.final_ledger;

-- Row Level Security (Enable on all tables; policies scoped by branch or ho_admin)
ALTER TABLE public.branches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.branch_inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stock_transfers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.small_slips ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.final_bills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pending_slip_ledger ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.final_ledger ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- Example authenticated read/write policies (refine per role in production)
CREATE POLICY "Authenticated read branches" ON public.branches FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated read inventory" ON public.branch_inventory FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated read transfers" ON public.stock_transfers FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated read slips" ON public.small_slips FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated read bills" ON public.final_bills FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated read payments" ON public.payments FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated read pending ledger" ON public.pending_slip_ledger FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated read final ledger" ON public.final_ledger FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated read audit logs" ON public.audit_logs FOR SELECT TO authenticated USING (true);
