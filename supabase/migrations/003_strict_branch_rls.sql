-- ============================================================================
-- Strict Branch-Scoped & Role-Based RLS Policies (Production Hardening)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.is_ho_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'ho_admin' AND is_active = TRUE
  );
$$;

CREATE OR REPLACE FUNCTION public.get_my_branch_id()
RETURNS UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT branch_id FROM public.profiles
  WHERE id = auth.uid() AND is_active = TRUE
  LIMIT 1;
$$;

-- Drop permissive demo SELECT policies before applying branch-scoped ones
DROP POLICY IF EXISTS "Authenticated read inventory" ON public.branch_inventory;
DROP POLICY IF EXISTS "Authenticated read transfers" ON public.stock_transfers;
DROP POLICY IF EXISTS "Authenticated read slips" ON public.small_slips;
DROP POLICY IF EXISTS "Authenticated read bills" ON public.final_bills;
DROP POLICY IF EXISTS "Authenticated read payments" ON public.payments;
DROP POLICY IF EXISTS "Authenticated read pending ledger" ON public.pending_slip_ledger;
DROP POLICY IF EXISTS "Authenticated read final ledger" ON public.final_ledger;
DROP POLICY IF EXISTS "Authenticated read audit logs" ON public.audit_logs;

CREATE POLICY "Branch scoped read inventory" ON public.branch_inventory
  FOR SELECT TO authenticated
  USING (public.is_ho_admin() OR branch_id = public.get_my_branch_id());

CREATE POLICY "Branch scoped read transfers" ON public.stock_transfers
  FOR SELECT TO authenticated
  USING (public.is_ho_admin() OR from_branch_id = public.get_my_branch_id() OR to_branch_id = public.get_my_branch_id());

CREATE POLICY "Branch scoped read slips" ON public.small_slips
  FOR SELECT TO authenticated
  USING (public.is_ho_admin() OR branch_id = public.get_my_branch_id());

CREATE POLICY "Branch scoped read bills" ON public.final_bills
  FOR SELECT TO authenticated
  USING (public.is_ho_admin() OR branch_id = public.get_my_branch_id());

CREATE POLICY "Branch scoped read payments" ON public.payments
  FOR SELECT TO authenticated
  USING (public.is_ho_admin() OR branch_id = public.get_my_branch_id());

CREATE POLICY "Branch scoped read pending ledger" ON public.pending_slip_ledger
  FOR SELECT TO authenticated
  USING (public.is_ho_admin() OR branch_id = public.get_my_branch_id());

CREATE POLICY "Branch scoped read final ledger" ON public.final_ledger
  FOR SELECT TO authenticated
  USING (public.is_ho_admin() OR branch_id = public.get_my_branch_id());

CREATE POLICY "HO or branch read audit logs" ON public.audit_logs
  FOR SELECT TO authenticated
  USING (public.is_ho_admin() OR branch_id = public.get_my_branch_id());

GRANT SELECT, INSERT ON public.branches TO authenticated;

CREATE POLICY "HO admin insert branches" ON public.branches
  FOR INSERT TO authenticated
  WITH CHECK (public.is_ho_admin());
