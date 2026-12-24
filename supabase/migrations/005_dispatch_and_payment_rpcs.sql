-- ============================================================================
-- Atomic RPCs for Stock Dispatch, Payment Recording, and Overdue Interest
-- ============================================================================

-- 1. Dispatch Stock Transfer (Deducts source inventory atomically)
CREATE OR REPLACE FUNCTION public.dispatch_stock_transfer(
    p_transfer_no TEXT,
    p_from_branch_id UUID,
    p_to_branch_id UUID,
    p_product_id UUID,
    p_quantity_boxes INTEGER,
    p_notes TEXT,
    p_dispatched_by TEXT
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_transfer_id UUID;
BEGIN
    IF p_from_branch_id = p_to_branch_id THEN
        RAISE EXCEPTION 'Source and destination branch must be different';
    END IF;
    IF p_quantity_boxes <= 0 THEN
        RAISE EXCEPTION 'Quantity must be greater than 0';
    END IF;

    UPDATE public.branch_inventory
    SET quantity_boxes = quantity_boxes - p_quantity_boxes, updated_at = NOW()
    WHERE branch_id = p_from_branch_id
      AND product_id = p_product_id
      AND quantity_boxes >= p_quantity_boxes;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Insufficient stock in source branch';
    END IF;

    INSERT INTO public.stock_transfers (
        transfer_no, from_branch_id, to_branch_id, product_id,
        quantity_boxes, status, notes, dispatched_by
    ) VALUES (
        p_transfer_no, p_from_branch_id, p_to_branch_id, p_product_id,
        p_quantity_boxes, 'dispatched', NULLIF(trim(COALESCE(p_notes, '')), ''), p_dispatched_by
    ) RETURNING id INTO v_transfer_id;

    INSERT INTO public.audit_logs (table_name, record_id, action, details, performed_by, branch_id)
    VALUES (
        'stock_transfers',
        v_transfer_id,
        'DISPATCH_STOCK',
        jsonb_build_object('transfer_no', p_transfer_no, 'quantity_boxes', p_quantity_boxes, 'to_branch_id', p_to_branch_id),
        p_dispatched_by,
        p_from_branch_id
    );

    RETURN v_transfer_id;
END;
$$;

-- 2. Record Payment (Updates Final Bill & posts Credit to Final Ledger)
CREATE OR REPLACE FUNCTION public.record_payment(
    p_payment_no TEXT,
    p_bill_id UUID,
    p_payment_mode TEXT,
    p_reference_no TEXT,
    p_amount NUMERIC,
    p_received_by TEXT
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_bill public.final_bills%ROWTYPE;
    v_payment_id UUID;
    v_new_paid NUMERIC(14, 2);
    v_new_status TEXT;
BEGIN
    SELECT * INTO v_bill FROM public.final_bills WHERE id = p_bill_id FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Final bill not found';
    END IF;

    IF p_amount <= 0 OR p_amount > (v_bill.total_amount - v_bill.paid_amount) THEN
        RAISE EXCEPTION 'Invalid payment amount';
    END IF;

    v_new_paid := v_bill.paid_amount + p_amount;
    v_new_status := CASE WHEN v_new_paid >= v_bill.total_amount THEN 'paid' ELSE 'partial' END;

    UPDATE public.final_bills
    SET paid_amount = v_new_paid, status = v_new_status
    WHERE id = p_bill_id;

    INSERT INTO public.payments (
        payment_no, branch_id, customer_id, bill_id, payment_mode, reference_no, amount, received_by
    ) VALUES (
        p_payment_no, v_bill.branch_id, v_bill.customer_id, p_bill_id, p_payment_mode,
        NULLIF(trim(COALESCE(p_reference_no, '')), ''), p_amount, p_received_by
    ) RETURNING id INTO v_payment_id;

    INSERT INTO public.final_ledger (
        branch_id, customer_id, bill_id, payment_id, entry_type, payment_mode, amount, description
    ) VALUES (
        v_bill.branch_id, v_bill.customer_id, p_bill_id, v_payment_id, 'credit', p_payment_mode, p_amount,
        'Payment ' || p_payment_no || ' (' || p_payment_mode || ') against ' || v_bill.bill_no
    );

    INSERT INTO public.audit_logs (table_name, record_id, action, details, performed_by, branch_id)
    VALUES (
        'payments',
        v_payment_id,
        'RECORD_PAYMENT',
        jsonb_build_object('payment_no', p_payment_no, 'bill_no', v_bill.bill_no, 'amount', p_amount, 'mode', p_payment_mode),
        p_received_by,
        v_bill.branch_id
    );

    RETURN v_payment_id;
END;
$$;

-- 3. Post Overdue Interest (Adds interest_debit to Final Ledger & Bill)
CREATE OR REPLACE FUNCTION public.post_overdue_interest(
    p_bill_id UUID,
    p_interest_amount NUMERIC,
    p_description TEXT,
    p_performed_by TEXT
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_bill public.final_bills%ROWTYPE;
BEGIN
    IF p_interest_amount <= 0 THEN
        RAISE EXCEPTION 'Interest amount must be positive';
    END IF;

    SELECT * INTO v_bill FROM public.final_bills WHERE id = p_bill_id FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Bill not found';
    END IF;

    UPDATE public.final_bills
    SET total_amount = total_amount + p_interest_amount,
        status = CASE WHEN paid_amount > 0 THEN 'partial' ELSE 'unpaid' END
    WHERE id = p_bill_id;

    INSERT INTO public.final_ledger (
        branch_id, customer_id, bill_id, entry_type, amount, description
    ) VALUES (
        v_bill.branch_id, v_bill.customer_id, p_bill_id, 'interest_debit', p_interest_amount, p_description
    );

    INSERT INTO public.audit_logs (table_name, record_id, action, details, performed_by, branch_id)
    VALUES (
        'final_ledger',
        p_bill_id,
        'POST_OVERDUE_INTEREST',
        jsonb_build_object('bill_no', v_bill.bill_no, 'interest', p_interest_amount),
        p_performed_by,
        v_bill.branch_id
    );
END;
$$;

GRANT EXECUTE ON FUNCTION public.dispatch_stock_transfer(TEXT, UUID, UUID, UUID, INTEGER, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.record_payment(TEXT, UUID, TEXT, TEXT, NUMERIC, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.post_overdue_interest(UUID, NUMERIC, TEXT, TEXT) TO authenticated;
