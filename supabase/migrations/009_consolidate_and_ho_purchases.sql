-- ============================================================================
-- 009: Consolidate Branch Manager (2 Roles), HO Purchases & Stock Inventory,
-- Variable Box Weight Pricing, and Editable Final Bill Amount
-- ============================================================================

-- 1. Consolidate Roles: Keep only 'ho_admin' and 'branch_manager'
DELETE FROM public.profiles WHERE role IN ('billing_operator', 'accountant');
DELETE FROM auth.users WHERE email LIKE 'billing.%@kishmishflow.in' OR email LIKE 'accounts.%@kishmishflow.in';

ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_role_check;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_role_check CHECK (role IN ('ho_admin', 'branch_manager'));

UPDATE public.profiles
SET permissions = '{"stock_transfer":true,"small_slip":true,"final_bill":true,"payments":true,"reports":false,"admin":false}'::jsonb
WHERE role = 'branch_manager';

-- 2. Variable Box Weight columns on small_slips
ALTER TABLE public.small_slips
  ADD COLUMN IF NOT EXISTS weight_per_box_kg NUMERIC(10, 2) NOT NULL DEFAULT 15.00,
  ADD COLUMN IF NOT EXISTS total_weight_kg NUMERIC(12, 2) NOT NULL DEFAULT 0;

UPDATE public.small_slips s
SET weight_per_box_kg = COALESCE(p.weight_per_box_kg, 15.00),
    total_weight_kg = s.quantity_boxes * COALESCE(p.weight_per_box_kg, 15.00)
FROM public.products p
WHERE s.product_id = p.id AND s.total_weight_kg = 0;

-- 3. HO Purchases & Supplier Stock Tracking Table
CREATE TABLE IF NOT EXISTS public.ho_purchases (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    purchase_no TEXT UNIQUE NOT NULL,
    supplier_name TEXT NOT NULL,
    supplier_bill_no TEXT,
    branch_id UUID NOT NULL REFERENCES public.branches(id),
    product_id UUID NOT NULL REFERENCES public.products(id),
    quantity_boxes INTEGER NOT NULL CHECK (quantity_boxes > 0),
    weight_per_box_kg NUMERIC(10, 2) NOT NULL DEFAULT 15.00,
    total_weight_kg NUMERIC(12, 2) NOT NULL DEFAULT 0,
    rate_per_box NUMERIC(12, 2) NOT NULL,
    total_amount NUMERIC(14, 2) NOT NULL,
    notes TEXT,
    purchased_by TEXT NOT NULL,
    purchased_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.ho_purchases ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT ON public.ho_purchases TO authenticated;

DROP POLICY IF EXISTS "HO admin manage ho_purchases" ON public.ho_purchases;
CREATE POLICY "HO admin manage ho_purchases" ON public.ho_purchases
  FOR ALL TO authenticated
  USING (public.is_ho_admin())
  WITH CHECK (public.is_ho_admin());

-- 4. RPC: Record HO Purchase (Inserts ho_purchases + increments HO inventory + audit)
CREATE OR REPLACE FUNCTION public.record_ho_purchase(
    p_purchase_no TEXT,
    p_supplier_name TEXT,
    p_supplier_bill_no TEXT,
    p_branch_id UUID,
    p_product_id UUID,
    p_quantity_boxes INTEGER,
    p_weight_per_box_kg NUMERIC,
    p_rate_per_box NUMERIC,
    p_notes TEXT,
    p_purchased_by TEXT
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_purchase_id UUID;
    v_total_wt NUMERIC(12, 2);
    v_total_amt NUMERIC(14, 2);
BEGIN
    IF p_quantity_boxes <= 0 THEN
        RAISE EXCEPTION 'Quantity must be greater than 0';
    END IF;

    v_total_wt := ROUND(p_quantity_boxes * COALESCE(p_weight_per_box_kg, 15.00), 2);
    v_total_amt := ROUND(p_quantity_boxes * p_rate_per_box, 2);

    INSERT INTO public.ho_purchases (
        purchase_no, supplier_name, supplier_bill_no, branch_id, product_id,
        quantity_boxes, weight_per_box_kg, total_weight_kg, rate_per_box,
        total_amount, notes, purchased_by
    ) VALUES (
        p_purchase_no, p_supplier_name, NULLIF(trim(COALESCE(p_supplier_bill_no, '')), ''),
        p_branch_id, p_product_id, p_quantity_boxes, COALESCE(p_weight_per_box_kg, 15.00),
        v_total_wt, p_rate_per_box, v_total_amt, NULLIF(trim(COALESCE(p_notes, '')), ''), p_purchased_by
    ) RETURNING id INTO v_purchase_id;

    INSERT INTO public.branch_inventory (branch_id, product_id, quantity_boxes)
    VALUES (p_branch_id, p_product_id, p_quantity_boxes)
    ON CONFLICT (branch_id, product_id)
    DO UPDATE SET quantity_boxes = public.branch_inventory.quantity_boxes + EXCLUDED.quantity_boxes,
                  updated_at = NOW();

    INSERT INTO public.audit_logs (table_name, record_id, action, details, performed_by, branch_id)
    VALUES (
        'ho_purchases',
        v_purchase_id,
        'HO_PURCHASE',
        jsonb_build_object('purchase_no', p_purchase_no, 'supplier', p_supplier_name, 'boxes', p_quantity_boxes, 'total_kg', v_total_wt, 'amount', v_total_amt),
        p_purchased_by,
        p_branch_id
    );

    RETURN v_purchase_id;
END;
$$;

-- 5. Update create_small_slip to store weight_per_box_kg & total_weight_kg
CREATE OR REPLACE FUNCTION public.create_small_slip(
    p_slip_no TEXT,
    p_client_offline_id TEXT,
    p_branch_id UUID,
    p_customer_id UUID,
    p_product_id UUID,
    p_quantity_boxes INTEGER,
    p_rate_per_box NUMERIC,
    p_sale_type TEXT,
    p_created_by TEXT,
    p_weight_per_box_kg NUMERIC DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_existing_id UUID;
    v_slip_id UUID;
    v_wt NUMERIC(10, 2);
    v_total_wt NUMERIC(12, 2);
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

    IF p_weight_per_box_kg IS NOT NULL THEN
        v_wt := p_weight_per_box_kg;
    ELSE
        SELECT COALESCE(weight_per_box_kg, 15.00) INTO v_wt FROM public.products WHERE id = p_product_id;
    END IF;

    v_total_wt := ROUND(p_quantity_boxes * COALESCE(v_wt, 15.00), 2);
    v_total := ROUND(p_quantity_boxes * p_rate_per_box, 2);

    INSERT INTO public.small_slips (
        slip_no, client_offline_id, branch_id, customer_id, product_id,
        quantity_boxes, weight_per_box_kg, total_weight_kg, rate_per_box,
        total_amount, sale_type, created_by
    ) VALUES (
        p_slip_no, p_client_offline_id, p_branch_id, p_customer_id, p_product_id,
        p_quantity_boxes, COALESCE(v_wt, 15.00), v_total_wt, p_rate_per_box,
        v_total, p_sale_type, p_created_by
    ) RETURNING id INTO v_slip_id;

    INSERT INTO public.pending_slip_ledger (branch_id, customer_id, slip_id, entry_type, amount, description)
    VALUES (p_branch_id, p_customer_id, v_slip_id, 'debit', v_total, 'Small Slip ' || p_slip_no || ' (' || p_sale_type || ')');

    INSERT INTO public.audit_logs (table_name, record_id, action, details, performed_by, branch_id)
    VALUES ('small_slips', v_slip_id, 'create', jsonb_build_object('slip_no', p_slip_no, 'amount', v_total, 'total_kg', v_total_wt), p_created_by, p_branch_id);

    RETURN v_slip_id;
END;
$$;

-- 6. Update convert_slips_to_bill to accept optional p_custom_subtotal
CREATE OR REPLACE FUNCTION public.convert_slips_to_bill(
    p_slip_ids UUID[],
    p_bill_no TEXT,
    p_bill_type TEXT,
    p_e_way_bill_no TEXT,
    p_payment_mode TEXT,
    p_pay_amount NUMERIC,
    p_reference_no TEXT,
    p_created_by TEXT,
    p_custom_subtotal NUMERIC DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_first public.small_slips%ROWTYPE;
    v_customer public.customers%ROWTYPE;
    v_branch_code TEXT;
    v_slip_subtotal NUMERIC(14, 2) := 0;
    v_subtotal NUMERIC(14, 2) := 0;
    v_gst NUMERIC(14, 2) := 0;
    v_total NUMERIC(14, 2) := 0;
    v_applied NUMERIC(14, 2) := 0;
    v_bill_id UUID;
    v_payment_id UUID;
    v_pay_seq INTEGER;
    v_payment_no TEXT;
    v_ref_clean TEXT;
    v_status TEXT;
    v_slip RECORD;
BEGIN
    SELECT * INTO v_first FROM public.small_slips WHERE id = ANY(p_slip_ids) AND status = 'pending' LIMIT 1;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'No pending slips found for conversion';
    END IF;

    SELECT code INTO v_branch_code FROM public.branches WHERE id = v_first.branch_id;
    SELECT * INTO v_customer FROM public.customers WHERE id = v_first.customer_id;
    SELECT COALESCE(SUM(total_amount), 0) INTO v_slip_subtotal
    FROM public.small_slips WHERE id = ANY(p_slip_ids) AND status = 'pending';

    v_subtotal := COALESCE(p_custom_subtotal, v_slip_subtotal);

    IF p_bill_type = 'tax_invoice' THEN
        v_gst := ROUND(v_subtotal * 0.05, 2);
    END IF;
    v_total := v_subtotal + v_gst;
    v_applied := LEAST(GREATEST(COALESCE(p_pay_amount, 0), 0), v_total);

    v_status := CASE
        WHEN v_applied >= v_total THEN 'paid'
        WHEN v_applied > 0 THEN 'partial'
        ELSE 'unpaid'
    END;

    INSERT INTO public.final_bills (
        bill_no, bill_type, branch_id, customer_id, subtotal, gst_amount,
        total_amount, paid_amount, due_date, status, e_way_bill_no, created_by
    ) VALUES (
        p_bill_no, p_bill_type, v_first.branch_id, v_first.customer_id, v_subtotal, v_gst,
        v_total, v_applied, (CURRENT_DATE + v_customer.credit_days), v_status, p_e_way_bill_no, p_created_by
    ) RETURNING id INTO v_bill_id;

    FOR v_slip IN SELECT * FROM public.small_slips WHERE id = ANY(p_slip_ids) AND status = 'pending' LOOP
        UPDATE public.small_slips SET status = 'converted' WHERE id = v_slip.id;
        INSERT INTO public.bill_slip_links (bill_id, slip_id) VALUES (v_bill_id, v_slip.id);
        INSERT INTO public.pending_slip_ledger (branch_id, customer_id, slip_id, entry_type, amount, description)
        VALUES (v_slip.branch_id, v_slip.customer_id, v_slip.id, 'reversal', v_slip.total_amount,
                'Converted ' || v_slip.slip_no || ' to ' || p_bill_no);
    END LOOP;

    INSERT INTO public.final_ledger (branch_id, customer_id, bill_id, entry_type, amount, description)
    VALUES (v_first.branch_id, v_first.customer_id, v_bill_id, 'debit', v_total,
            p_bill_type || ' ' || p_bill_no);

    IF v_applied > 0 AND p_payment_mode IS NOT NULL THEN
        SELECT COUNT(*) + 1 INTO v_pay_seq FROM public.payments;
        v_payment_no := COALESCE(v_branch_code, 'HO') || '-PAY-' || EXTRACT(YEAR FROM CURRENT_DATE)::TEXT || '-' || LPAD(v_pay_seq::TEXT, 4, '0');
        v_ref_clean := CASE WHEN p_payment_mode = 'cash' THEN NULL ELSE NULLIF(trim(COALESCE(p_reference_no, '')), '') END;

        INSERT INTO public.payments (payment_no, branch_id, customer_id, bill_id, payment_mode, reference_no, amount, received_by)
        VALUES (v_payment_no, v_first.branch_id, v_first.customer_id, v_bill_id, p_payment_mode, v_ref_clean, v_applied, p_created_by)
        RETURNING id INTO v_payment_id;

        INSERT INTO public.final_ledger (branch_id, customer_id, bill_id, payment_id, entry_type, payment_mode, amount, description)
        VALUES (
            v_first.branch_id, v_first.customer_id, v_bill_id, v_payment_id, 'credit', p_payment_mode, v_applied,
            'Payment ' || v_payment_no || ' (' || p_payment_mode ||
            CASE WHEN v_ref_clean IS NOT NULL THEN ' · ' || v_ref_clean ELSE '' END ||
            ') against ' || p_bill_no
        );
    END IF;

    INSERT INTO public.audit_logs (table_name, record_id, action, details, performed_by, branch_id)
    VALUES ('final_bills', v_bill_id, 'CONVERT_SLIP_TO_BILL',
            jsonb_build_object('bill_no', p_bill_no, 'total', v_total), p_created_by, v_first.branch_id);

    RETURN v_bill_id;
END;
$$;

-- 7. RPC: Update Final Bill Subtotal (Adjusts GST, Total, Status & Final Ledger Debit)
CREATE OR REPLACE FUNCTION public.update_final_bill(
    p_bill_id UUID,
    p_new_subtotal NUMERIC,
    p_performed_by TEXT
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_bill public.final_bills%ROWTYPE;
    v_gst NUMERIC(14, 2) := 0;
    v_total NUMERIC(14, 2) := 0;
    v_status TEXT;
BEGIN
    IF p_new_subtotal <= 0 THEN
        RAISE EXCEPTION 'Invoice amount must be greater than 0';
    END IF;

    SELECT * INTO v_bill FROM public.final_bills WHERE id = p_bill_id FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Final bill not found';
    END IF;

    IF v_bill.bill_type = 'tax_invoice' THEN
        v_gst := ROUND(p_new_subtotal * 0.05, 2);
    END IF;
    v_total := p_new_subtotal + v_gst;

    v_status := CASE
        WHEN v_bill.paid_amount >= v_total THEN 'paid'
        WHEN v_bill.paid_amount > 0 THEN 'partial'
        ELSE 'unpaid'
    END;

    UPDATE public.final_bills
    SET subtotal = p_new_subtotal,
        gst_amount = v_gst,
        total_amount = v_total,
        status = v_status
    WHERE id = p_bill_id;

    UPDATE public.final_ledger
    SET amount = v_total
    WHERE bill_id = p_bill_id AND entry_type = 'debit';
END;
$$;

GRANT EXECUTE ON FUNCTION public.record_ho_purchase(TEXT, TEXT, TEXT, UUID, UUID, INTEGER, NUMERIC, NUMERIC, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_small_slip(TEXT, TEXT, UUID, UUID, UUID, INTEGER, NUMERIC, TEXT, TEXT, NUMERIC) TO authenticated;
GRANT EXECUTE ON FUNCTION public.convert_slips_to_bill(UUID[], TEXT, TEXT, TEXT, TEXT, NUMERIC, TEXT, TEXT, NUMERIC) TO authenticated;
GRANT EXECUTE ON FUNCTION public.update_final_bill(UUID, NUMERIC, TEXT) TO authenticated;
