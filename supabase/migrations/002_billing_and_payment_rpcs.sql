-- ============================================================================
-- Phase 3, 4 & 5: Complete Atomic RPCs for Slip Cancellation,
-- Slip-to-Bill Conversion, Payment Recording, and Overdue Interest Posting
-- ============================================================================

-- 1. Cancel Small Slip (Never Hard-Deleted; Restores Stock & Reverses Pending Ledger)
CREATE OR REPLACE FUNCTION public.cancel_small_slip(
    p_slip_id UUID,
    p_reason TEXT,
    p_performed_by TEXT
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_slip public.small_slips%ROWTYPE;
BEGIN
    IF p_reason IS NULL OR trim(p_reason) = '' THEN
        RAISE EXCEPTION 'Cancellation reason is mandatory';
    END IF;

    SELECT * INTO v_slip FROM public.small_slips WHERE id = p_slip_id FOR UPDATE;
    IF NOT FOUND OR v_slip.status <> 'pending' THEN
        RAISE EXCEPTION 'Only pending slips can be cancelled';
    END IF;

    UPDATE public.small_slips
    SET status = 'cancelled', cancel_reason = p_reason
    WHERE id = p_slip_id;

    UPDATE public.branch_inventory
    SET quantity_boxes = quantity_boxes + v_slip.quantity_boxes, updated_at = NOW()
    WHERE branch_id = v_slip.branch_id AND product_id = v_slip.product_id;

    INSERT INTO public.pending_slip_ledger (branch_id, customer_id, slip_id, entry_type, amount, description)
    VALUES (v_slip.branch_id, v_slip.customer_id, v_slip.id, 'reversal', v_slip.total_amount,
            'Cancelled ' || v_slip.slip_no || ': ' || p_reason);

    INSERT INTO public.audit_logs (table_name, record_id, action, details, performed_by, branch_id)
    VALUES ('small_slips', p_slip_id, 'CANCEL_SLIP',
            jsonb_build_object('slip_no', v_slip.slip_no, 'reason', p_reason),
            p_performed_by, v_slip.branch_id);
END;
$$;

-- 2. Convert Pending Small Slips to Final Bill (Cash Bill or GST Tax Invoice)
CREATE OR REPLACE FUNCTION public.convert_slips_to_bill(
    p_slip_ids UUID[],
    p_bill_no TEXT,
    p_bill_type TEXT,
    p_e_way_bill_no TEXT,
    p_payment_mode TEXT,
    p_pay_amount NUMERIC,
    p_reference_no TEXT,
    p_created_by TEXT
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_first public.small_slips%ROWTYPE;
    v_customer public.customers%ROWTYPE;
    v_subtotal NUMERIC(14, 2) := 0;
    v_gst NUMERIC(14, 2) := 0;
    v_total NUMERIC(14, 2) := 0;
    v_applied NUMERIC(14, 2) := 0;
    v_bill_id UUID;
    v_payment_id UUID;
    v_status TEXT;
    v_slip RECORD;
BEGIN
    SELECT * INTO v_first FROM public.small_slips WHERE id = ANY(p_slip_ids) AND status = 'pending' LIMIT 1;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'No pending slips found for conversion';
    END IF;

    SELECT * INTO v_customer FROM public.customers WHERE id = v_first.customer_id;
    SELECT COALESCE(SUM(total_amount), 0) INTO v_subtotal
    FROM public.small_slips WHERE id = ANY(p_slip_ids) AND status = 'pending';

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
        INSERT INTO public.payments (payment_no, branch_id, customer_id, bill_id, payment_mode, reference_no, amount, received_by)
        VALUES ('PAY-' || p_bill_no, v_first.branch_id, v_first.customer_id, v_bill_id, p_payment_mode, p_reference_no, v_applied, p_created_by)
        RETURNING id INTO v_payment_id;

        INSERT INTO public.final_ledger (branch_id, customer_id, bill_id, payment_id, entry_type, payment_mode, amount, description)
        VALUES (v_first.branch_id, v_first.customer_id, v_bill_id, v_payment_id, 'credit', p_payment_mode, v_applied,
                'Initial payment (' || p_payment_mode || ') for ' || p_bill_no);
    END IF;

    INSERT INTO public.audit_logs (table_name, record_id, action, details, performed_by, branch_id)
    VALUES ('final_bills', v_bill_id, 'CONVERT_SLIP_TO_BILL',
            jsonb_build_object('bill_no', p_bill_no, 'total', v_total), p_created_by, v_first.branch_id);

    RETURN v_bill_id;
END;
$$;
