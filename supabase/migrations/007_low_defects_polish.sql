-- ============================================================================
-- 007: Low-Severity Polish (DEF-15 & DEF-19)
-- Consistent <BRANCH>-PAY-<YYYY>-<SEQ> payment numbering & reference in ledger
-- ============================================================================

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
    v_branch_code TEXT;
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
